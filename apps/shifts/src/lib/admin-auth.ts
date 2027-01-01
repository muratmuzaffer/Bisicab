import { cookies } from 'next/headers';
import { isValidSignedGrant } from './signed-cookie';

export const ADMIN_COOKIE_NAME = 'shifts-admin';

/** .env yoksa kullanılan varsayılan yönetim şifresi */
export const DEFAULT_ADMIN_PASSWORD = 'bisicab2026';

export function isAdminAuthed(): boolean {
  return isValidSignedGrant(ADMIN_COOKIE_NAME, cookies().get(ADMIN_COOKIE_NAME)?.value);
}

export function isAdminPassword(input: string | null | undefined): boolean {
  const password = input?.trim() ?? '';
  if (!password) return false;

  const configured = process.env.SHIFTS_ADMIN_PASSWORD?.trim();
  if (configured && password === configured) return true;

  // Yerelde .env.local'daki şifre unutulsa da panele girilebilsin
  if (!configured || process.env.NODE_ENV !== 'production') {
    return password === DEFAULT_ADMIN_PASSWORD;
  }
  return false;
}
