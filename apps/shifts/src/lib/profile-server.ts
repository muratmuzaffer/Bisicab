import { createClient } from '@supabase/supabase-js';
import { listDriverAccounts, getDriverAccountById } from './driver-auth-server';
import { setLocalDriverAvatarUrl } from './local-driver-auth-store';
import { foldNameKey } from './utils';

const AVATAR_BUCKET = 'shift-driver-avatars';
const ACCOUNTS_TABLE = 'shift_driver_accounts';
const MAX_BYTES = 2.5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

function canUseLocalFallback(): boolean {
  return !process.env.VERCEL;
}

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

function isMissingColumnError(error: { code?: string; message?: string } | null): boolean {
  return error?.code === 'PGRST204' || /avatar_url|could not find the .* column/i.test(error?.message ?? '');
}

function isMissingBucketError(error: { message?: string } | null): boolean {
  return /bucket|not found|row-level security/i.test(error?.message ?? '');
}

/** foldNameKey → avatarUrl (herkese açık harita) */
export async function fetchAvatarMap(): Promise<Record<string, string>> {
  const accounts = await listDriverAccounts();
  const map: Record<string, string> = {};
  for (const account of accounts) {
    if (!account.avatarUrl) continue;
    map[foldNameKey(account.driverName)] = account.avatarUrl;
  }
  return map;
}

export async function uploadDriverAvatar(
  accountId: string,
  file: { buffer: Buffer; contentType: string; filename: string }
): Promise<{ avatarUrl: string }> {
  if (!ALLOWED_TYPES.has(file.contentType)) {
    throw new Error('Yalnızca JPG, PNG veya WEBP yükleyebilirsiniz');
  }
  if (file.buffer.byteLength > MAX_BYTES) {
    throw new Error('Fotoğraf en fazla 2.5 MB olabilir');
  }

  const account = await getDriverAccountById(accountId);
  if (!account || !account.isActive) throw new Error('Hesap bulunamadı');

  const ext =
    file.contentType === 'image/png' ? 'png' : file.contentType === 'image/webp' ? 'webp' : 'jpg';
  const path = `${accountId}/${Date.now()}.${ext}`;

  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) throw new Error('Supabase yapılandırılmamış');
    // Local: data URL as avatar (dev only)
    const dataUrl = `data:${file.contentType};base64,${file.buffer.toString('base64')}`;
    await setLocalDriverAvatarUrl(accountId, dataUrl);
    return { avatarUrl: dataUrl };
  }

  const supabase = getServiceClient();
  const { error: uploadError } = await supabase.storage
    .from(AVATAR_BUCKET)
    .upload(path, file.buffer, {
      contentType: file.contentType,
      upsert: true,
      cacheControl: '3600',
    });

  if (uploadError) {
    if (isMissingBucketError(uploadError)) {
      throw new Error(
        'Profil fotoğrafı deposu yok. Supabase’de 0035_driver_avatars.sql migration’ını çalıştırın.'
      );
    }
    throw new Error(`Fotoğraf yüklenemedi: ${uploadError.message}`);
  }

  const { data: urlData } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path);
  const avatarUrl = `${urlData.publicUrl}?v=${Date.now()}`;

  const { error: updateError } = await supabase
    .from(ACCOUNTS_TABLE)
    .update({ avatar_url: avatarUrl, updated_at: new Date().toISOString() })
    .eq('id', accountId);

  if (updateError) {
    if (isMissingColumnError(updateError)) {
      throw new Error(
        'avatar_url sütunu yok. Supabase’de 0035_driver_avatars.sql migration’ını çalıştırın.'
      );
    }
    if (canUseLocalFallback()) {
      await setLocalDriverAvatarUrl(accountId, avatarUrl);
      return { avatarUrl };
    }
    throw new Error(updateError.message ?? 'Profil güncellenemedi');
  }

  return { avatarUrl };
}
