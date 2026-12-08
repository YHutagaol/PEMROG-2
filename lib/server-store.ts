import fs from 'node:fs';
import path from 'node:path';
import {INITIAL_CLASS_STATE} from './seed-data';
import type {ClassStateData} from './types';

const DATA_DIR = path.join(process.cwd(), '.data');
const STORE_FILE_PATH = path.join(DATA_DIR, 'kelassync-store-v2.json');

declare global {
  var __KELASSYNC_STORE__: ClassStateData | undefined;
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
}

export function getClassStore(): ClassStateData {
  if (global.__KELASSYNC_STORE__) {
    return global.__KELASSYNC_STORE__;
  }

  try {
    if (fs.existsSync(STORE_FILE_PATH)) {
      const raw = fs.readFileSync(STORE_FILE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as ClassStateData;
      if (parsed && Array.isArray(parsed.members) && Array.isArray(parsed.tasks)) {
        if (!Array.isArray(parsed.directMessages)) {
          parsed.directMessages = [];
        }
        global.__KELASSYNC_STORE__ = parsed;
        return parsed;
      }
    }
  } catch {
    // Fallback to clean initial state if read fails
  }

  const initialCopy: ClassStateData = JSON.parse(
    JSON.stringify(INITIAL_CLASS_STATE)
  );
  global.__KELASSYNC_STORE__ = initialCopy;
  saveClassStore(initialCopy);
  return initialCopy;
}

export function saveClassStore(nextState: ClassStateData): ClassStateData {
  global.__KELASSYNC_STORE__ = nextState;
  try {
    ensureDataDir();
    fs.writeFileSync(STORE_FILE_PATH, JSON.stringify(nextState, null, 2), 'utf-8');
  } catch {
    // Ignore write errors in restricted environments
  }
  return nextState;
}

export function resetClassStore(): ClassStateData {
  const initialCopy: ClassStateData = JSON.parse(
    JSON.stringify(INITIAL_CLASS_STATE)
  );
  return saveClassStore(initialCopy);
}
