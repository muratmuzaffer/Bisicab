import { createHmac, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';
import type { DriverSessionPayload } from './driver-auth-types';

export const DRIVER_COOKIE_NAME = 'shifts-driver';
/** Varsayılan oturum (Beni hatırla kapalı) */
export const DRIVER_SESSION_DAYS = 7;
/** Beni hatırla açıkken — aynı telefonda tekrar şifre sormasın */
export const DRIVER_REMEMBER_DAYS = 365;
const OTP_TOKEN_TTL_SEC = 15 * 60;

function sessionSecret(): string {
  return (
    process.env.DRIVER_SESSION_SECRET?.trim() ||
    process.env.SHIFTS_ADMIN_PASSWORD?.trim() ||
    'bisicab-driver-dev-secret'
  );
}

function sign(payloadB64: string): string {
  return createHmac('sha256', sessionSecret()).update(payloadB64).digest('base64url');
}

function encodePayload(payload: DriverSessionPayload): string {
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  return `${payloadB64}.${sign(payloadB64)}`;
}

function decodePayload(token: string): DriverSessionPayload | null {
  const [payloadB64, sig] = token.split('.');
  if (!payloadB64 || !sig) return null;
  const expected = sign(payloadB64);
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  } catch {
    return null;
  }
  try {
    const json = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as DriverSessionPayload;
    if (!json.accountId || !json.phone || !json.driverName || !json.exp) return null;
    if (Date.now() / 1000 > json.exp) return null;
    return json;
  } catch {
    return null;
  }
}

export function createSessionToken(
  input: Omit<DriverSessionPayload, 'exp'>,
  days: number = DRIVER_SESSION_DAYS
): string {
  const safeDays = Math.max(1, Math.min(days, DRIVER_REMEMBER_DAYS));
  const exp = Math.floor(Date.now() / 1000) + safeDays * 24 * 60 * 60;
  return encodePayload({ ...input, exp });
}

export function readDriverSession(): DriverSessionPayload | null {
  const raw = cookies().get(DRIVER_COOKIE_NAME)?.value;
  if (!raw) return null;
  return decodePayload(raw);
}

export function setDriverSessionCookie(
  token: string,
  days: number = DRIVER_SESSION_DAYS
): void {
  const safeDays = Math.max(1, Math.min(days, DRIVER_REMEMBER_DAYS));
  cookies().set(DRIVER_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: safeDays * 24 * 60 * 60,
  });
}

export function clearDriverSessionCookie(): void {
  cookies().set(DRIVER_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

/** OTP doğrulandıktan sonra parola set için kısa ömürlü token */
export function createOtpGrantToken(phone: string, purpose: 'register' | 'reset'): string {
  const exp = Math.floor(Date.now() / 1000) + OTP_TOKEN_TTL_SEC;
  const payloadB64 = Buffer.from(JSON.stringify({ phone, purpose, exp }), 'utf8').toString(
    'base64url'
  );
  return `${payloadB64}.${sign(payloadB64)}`;
}

export function readOtpGrantToken(
  token: string
): { phone: string; purpose: 'register' | 'reset' } | null {
  const [payloadB64, sig] = token.split('.');
  if (!payloadB64 || !sig) return null;
  const expected = sign(payloadB64);
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  } catch {
    return null;
  }
  try {
    const json = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      phone?: string;
      purpose?: string;
      exp?: number;
    };
    if (!json.phone || (json.purpose !== 'register' && json.purpose !== 'reset') || !json.exp) {
      return null;
    }
    if (Date.now() / 1000 > json.exp) return null;
    return { phone: json.phone, purpose: json.purpose };
  } catch {
    return null;
  }
}
