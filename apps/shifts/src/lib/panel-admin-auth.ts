import { cookies } from 'next/headers';
import { readDriverSession } from '@/lib/driver-session';
import { isPanelOnlyUser } from '@/lib/user-restrictions';

export const PANEL_ADMIN_COOKIE = 'panel-admin';

/** .env yoksa kullanılan varsayılan panel biniş admin şifresi */
export const DEFAULT_PANEL_ADMIN_PASSWORD = 'izulaş2026';

/** Panel biniş admin şifresi */
export const PANEL_ADMIN_PASSWORD =
  process.env.PANEL_ADMIN_PASSWORD?.trim() || DEFAULT_PANEL_ADMIN_PASSWORD;

export function isPanelAdminPassword(input: string | null | undefined): boolean {
  const password = input?.trim() ?? '';
  if (!password) return false;
  if (password === PANEL_ADMIN_PASSWORD) return true;

  // Yerelde .env.local'daki şifre unutulsa da panele girilebilsin
  return (
    process.env.NODE_ENV !== 'production' && password === DEFAULT_PANEL_ADMIN_PASSWORD
  );
}

export function isPanelAdminAuthed(): boolean {
  if (cookies().get(PANEL_ADMIN_COOKIE)?.value === '1') return true;
  // Şef (Can Ateşgüneş): sürücü oturumu yeterli, ayrı şifre yok
  const session = readDriverSession();
  if (session && isPanelOnlyUser(session.driverName)) return true;
  return false;
}
