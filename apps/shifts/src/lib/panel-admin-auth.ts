import { cookies } from 'next/headers';

export const PANEL_ADMIN_COOKIE = 'panel-admin';

/** Panel biniş admin şifresi */
export const PANEL_ADMIN_PASSWORD =
  process.env.PANEL_ADMIN_PASSWORD?.trim() || 'izulaş2026';

export function isPanelAdminAuthed(): boolean {
  return cookies().get(PANEL_ADMIN_COOKIE)?.value === '1';
}
