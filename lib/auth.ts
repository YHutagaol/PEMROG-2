import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {ClassStateData} from './types';

export const SESSION_COOKIE_NAME = 'kelassync_07tplp017_session';

const SECRET_FILE_PATH = path.join(process.cwd(), '.data', 'session-secret.txt');

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  try {
    if (fs.existsSync(SECRET_FILE_PATH)) {
      const existing = fs.readFileSync(SECRET_FILE_PATH, 'utf-8').trim();
      if (existing.length >= 16) return existing;
    }
    const dir = path.dirname(SECRET_FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, {recursive: true});
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(SECRET_FILE_PATH, generated, 'utf-8');
    return generated;
  } catch {
    return 'kelassync-07tplp017-fallback-secret-key';
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash?: string): boolean {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const actualBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export function createSessionToken(memberId: string): string {
  const payload = Buffer.from(
    JSON.stringify({memberId, iat: Date.now()}),
    'utf-8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token?: string | null): string | null {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf-8')
    ) as {memberId?: string};
    return typeof parsed.memberId === 'string' ? parsed.memberId : null;
  } catch {
    return null;
  }
}

export function createTelegramVerifyCode(memberId: string): string {
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(`tg-verify:${memberId}`)
    .digest('hex')
    .slice(0, 10);
  return `verify_${memberId}_${sig}`;
}

export function verifyTelegramVerifyCode(code: string): string | null {
  const trimmed = code.trim();
  if (!trimmed.startsWith('verify_')) return null;
  const rest = trimmed.slice('verify_'.length);
  const lastUnderscore = rest.lastIndexOf('_');
  if (lastUnderscore <= 0) return null;

  const memberId = rest.slice(0, lastUnderscore);
  const sig = rest.slice(lastUnderscore + 1);
  if (!memberId || sig.length !== 10) return null;

  const expected = crypto
    .createHmac('sha256', getSessionSecret())
    .update(`tg-verify:${memberId}`)
    .digest('hex')
    .slice(0, 10);

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expected);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;
  return memberId;
}

export function createPasswordOtpToken(memberId: string, otp: string): string {
  const exp = Date.now() + 5 * 60 * 1000; // 5 menit
  const payload = Buffer.from(
    JSON.stringify({memberId, otp, exp}),
    'utf-8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(`otp:${payload}`)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyPasswordOtpToken(
  token: string,
  otpInput: string
): string | null {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(`otp:${payload}`)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf-8')
    ) as {memberId?: string; otp?: string; exp?: number};
    if (
      !parsed.memberId ||
      !parsed.otp ||
      typeof parsed.exp !== 'number' ||
      Date.now() > parsed.exp
    ) {
      return null;
    }
    const otpBuf = Buffer.from(String(otpInput).trim());
    const storedOtpBuf = Buffer.from(parsed.otp);
    if (otpBuf.length !== storedOtpBuf.length) return null;
    if (!crypto.timingSafeEqual(otpBuf, storedOtpBuf)) return null;
    return parsed.memberId;
  } catch {
    return null;
  }
}

export function createPasswordResetToken(memberId: string): string {
  const exp = Date.now() + 10 * 60 * 1000; // 10 menit
  const payload = Buffer.from(
    JSON.stringify({memberId, exp}),
    'utf-8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(`reset:${payload}`)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyPasswordResetToken(token: string): string | null {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(`reset:${payload}`)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf-8')
    ) as {memberId?: string; exp?: number};
    if (
      !parsed.memberId ||
      typeof parsed.exp !== 'number' ||
      Date.now() > parsed.exp
    ) {
      return null;
    }
    return parsed.memberId;
  } catch {
    return null;
  }
}

export function sanitizeClassState(state: ClassStateData): ClassStateData {
  return {
    ...state,
    members: state.members.map((m) => {
      const safe = {...m};
      delete safe.passwordHash;
      return safe;
    }),
    telegramConfig: {
      ...state.telegramConfig,
      botToken: undefined,
      hasCustomToken: Boolean(
        state.telegramConfig.botToken || process.env.TELEGRAM_BOT_TOKEN
      ),
    },
  };
}
