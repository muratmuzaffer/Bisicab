import { cookies } from 'next/headers';
import { isValidSignedGrant } from './signed-cookie';

export const PANEL_ADMIN_COOKIE = 'panel-admin';

/** Panel biniş admin şifresi */
export const PANEL_ADMIN_PASSWORD =
  process.env.PANEL_ADMIN_PASSWORD?.trim() || 'izulaş2026';

export function isPanelAdminAuthed(): boolean {
  return isValidSignedGrant(PANEL_ADMIN_COOKIE, cookies().get(PANEL_ADMIN_COOKIE)?.value);
}
