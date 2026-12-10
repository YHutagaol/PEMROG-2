import fs from 'node:fs';
import path from 'node:path';
import {INITIAL_CLASS_STATE} from './seed-data';
import type {ClassStateData} from './types';

const DATA_DIR = path.join(process.cwd(), '.data');
const STORE_FILE_PATH = path.join(DATA_DIR, 'kelassync-store-v2.json');

declare global {
  var __KELASSYNC_STORE__: ClassStateData | undefined;
  var __KELASSYNC_STORE_MTIME__: number | undefined;
}

function getPhpBackendConfig(): {url: string; apiKey: string} | null {
  const url = (process.env.PHP_API_URL || '').trim();
  if (!url) return null;
  return {
    url,
    apiKey: (process.env.PHP_API_KEY || '').trim(),
  };
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
}

function normalizeClassState(raw: Partial<ClassStateData>): ClassStateData {
  return {
    className: raw.className || INITIAL_CLASS_STATE.className,
    semesterLabel: raw.semesterLabel || INITIAL_CLASS_STATE.semesterLabel,
    universityName: raw.universityName || INITIAL_CLASS_STATE.universityName,
    programStudy: raw.programStudy || INITIAL_CLASS_STATE.programStudy,
    members: Array.isArray(raw.members) ? raw.members : [],
    lecturers: Array.isArray(raw.lecturers) ? raw.lecturers : [],
    schedules: Array.isArray(raw.schedules) ? raw.schedules : [],
    tasks: Array.isArray(raw.tasks) ? raw.tasks : [],
    forumPosts: Array.isArray(raw.forumPosts) ? raw.forumPosts : [],
    broadcasts: Array.isArray(raw.broadcasts) ? raw.broadcasts : [],
    attendanceSessions: Array.isArray(raw.attendanceSessions)
      ? raw.attendanceSessions
      : [],
    savedGroups: Array.isArray(raw.savedGroups) ? raw.savedGroups : [],
    telegramLogs: Array.isArray(raw.telegramLogs) ? raw.telegramLogs : [],
    telegramConfig: raw.telegramConfig || INITIAL_CLASS_STATE.telegramConfig,
    directMessages: Array.isArray(raw.directMessages)
      ? raw.directMessages
      : [],
  };
}

export async function getClassStore(): Promise<ClassStateData> {
  const phpConfig = getPhpBackendConfig();
  if (phpConfig) {
    const res = await fetch(phpConfig.url, {
      method: 'GET',
      headers: {
        'X-API-KEY': phpConfig.apiKey,
      },
      cache: 'no-store',
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(
        `Gagal membaca database PHP/MySQL (${res.status}): ${text}`
      );
    }
    const parsed = (await res.json()) as Partial<ClassStateData>;
    const normalized = normalizeClassState(parsed);
    global.__KELASSYNC_STORE__ = normalized;
    return normalized;
  }

  try {
    if (fs.existsSync(STORE_FILE_PATH)) {
      const mtimeMs = fs.statSync(STORE_FILE_PATH).mtimeMs;
      if (
        global.__KELASSYNC_STORE__ &&
        global.__KELASSYNC_STORE_MTIME__ === mtimeMs
      ) {
        return global.__KELASSYNC_STORE__;
      }
      const raw = fs.readFileSync(STORE_FILE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as ClassStateData;
      if (parsed && Array.isArray(parsed.members) && Array.isArray(parsed.tasks)) {
        const normalized = normalizeClassState(parsed);
        global.__KELASSYNC_STORE__ = normalized;
        global.__KELASSYNC_STORE_MTIME__ = mtimeMs;
        return normalized;
      }
    }
  } catch {
    // Fallback to cached or clean initial state if read fails
  }

  if (global.__KELASSYNC_STORE__) {
    return global.__KELASSYNC_STORE__;
  }

  const initialCopy: ClassStateData = JSON.parse(
    JSON.stringify(INITIAL_CLASS_STATE)
  );
  return saveClassStore(initialCopy);
}

export async function saveClassStore(
  nextState: ClassStateData
): Promise<ClassStateData> {
  global.__KELASSYNC_STORE__ = nextState;

  const phpConfig = getPhpBackendConfig();
  if (phpConfig) {
    const res = await fetch(phpConfig.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-KEY': phpConfig.apiKey,
      },
      body: JSON.stringify(nextState),
      cache: 'no-store',
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(
        `Gagal menyimpan ke database PHP/MySQL (${res.status}): ${text}`
      );
    }
    return nextState;
  }

  try {
    ensureDataDir();
    fs.writeFileSync(
      STORE_FILE_PATH,
      JSON.stringify(nextState, null, 2),
      'utf-8'
    );
    global.__KELASSYNC_STORE_MTIME__ = fs.statSync(STORE_FILE_PATH).mtimeMs;
  } catch {
    // Ignore write errors in restricted environments
  }
  return nextState;
}

export async function resetClassStore(): Promise<ClassStateData> {
  const initialCopy: ClassStateData = JSON.parse(
    JSON.stringify(INITIAL_CLASS_STATE)
  );
  return saveClassStore(initialCopy);
}
