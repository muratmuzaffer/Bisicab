import { NextResponse } from 'next/server';
import { isAdminAuthed } from './admin-auth';
import { getDriverAccountById } from './driver-auth-server';
import { readDriverSession } from './driver-session';

/** Sürücü verisi yalnızca giriş yapmış aktif sürücüye ya da yöneticiye gönderilir. */
export async function hasDriverAccess(): Promise<boolean> {
  if (isAdminAuthed()) return true;
  const session = readDriverSession();
  if (!session) return false;
  const account = await getDriverAccountById(session.accountId);
  return Boolean(account?.isActive);
}

/** API rotaları için: yetki yoksa 401 yanıtı, varsa null. */
export async function denyWithoutDriverAccess(): Promise<NextResponse | null> {
  if (await hasDriverAccess()) return null;
  return NextResponse.json({ error: 'Giriş yapmanız gerekiyor' }, { status: 401 });
}
