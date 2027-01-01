import { cookies } from 'next/headers';
import { isValidSignedGrant } from './signed-cookie';

export const ADMIN_COOKIE_NAME = 'shifts-admin';

export function isAdminAuthed(): boolean {
  return isValidSignedGrant(ADMIN_COOKIE_NAME, cookies().get(ADMIN_COOKIE_NAME)?.value);
}
