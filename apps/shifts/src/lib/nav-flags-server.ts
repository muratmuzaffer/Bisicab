import { createClient } from '@supabase/supabase-js';
import {
  readLocalNavFlags,
  sanitizeNavFlagsInput,
  writeLocalNavFlags,
} from './local-nav-flags-store';
import { defaultNavFlags, mergeNavFlags, type NavFlags } from './nav-flags';
import { APP_NAV_ITEMS } from '@/components/app-nav';

const TABLE = 'app_nav_flags';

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

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  return error?.code === '42P01' || /relation .* does not exist/i.test(error?.message ?? '');
}

export async function getNavFlags(): Promise<NavFlags> {
  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) return defaultNavFlags();
    return readLocalNavFlags();
  }

  try {
    const supabase = getServiceClient();
    const { data, error } = await supabase.from(TABLE).select('href, enabled');
    if (error) {
      if (isMissingTableError(error) && canUseLocalFallback()) {
        return readLocalNavFlags();
      }
      if (isMissingTableError(error)) return defaultNavFlags();
      throw new Error(error.message);
    }
    const partial: Partial<NavFlags> = {};
    for (const row of data ?? []) {
      if (typeof row.href !== 'string' || !row.href) continue;
      // Supabase/pg bazen boolean dışında değer döndürebilir
      const raw = row.enabled as unknown;
      const enabled =
        raw === true || raw === 1 || raw === 'true' || raw === 't' || raw === '1';
      const disabled =
        raw === false || raw === 0 || raw === 'false' || raw === 'f' || raw === '0';
      if (enabled) partial[row.href] = true;
      else if (disabled) partial[row.href] = false;
    }
    return mergeNavFlags(partial);
  } catch (err) {
    if (canUseLocalFallback()) return readLocalNavFlags();
    console.error('[nav-flags] get failed', err);
    return defaultNavFlags();
  }
}

export async function setNavFlags(input: unknown): Promise<NavFlags> {
  const flags = sanitizeNavFlagsInput(input);

  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) {
      throw new Error('Supabase yapılandırılmamış');
    }
    return writeLocalNavFlags(flags);
  }

  try {
    const supabase = getServiceClient();
    const rows = APP_NAV_ITEMS.map((item) => ({
      href: item.href,
      enabled: flags[item.href] !== false,
      updated_at: new Date().toISOString(),
    }));

    const { error } = await supabase.from(TABLE).upsert(rows, { onConflict: 'href' });
    if (error) {
      if (isMissingTableError(error) && canUseLocalFallback()) {
        return writeLocalNavFlags(flags);
      }
      if (isMissingTableError(error)) {
        throw new Error(
          'app_nav_flags tablosu yok. Supabase’de 0033_app_nav_flags.sql migration’ını çalıştırın.'
        );
      }
      throw new Error(error.message);
    }
    // DB’den geri oku — cache/merge sapmalarını yakala
    return getNavFlags();
  } catch (err) {
    if (canUseLocalFallback() && !(err instanceof Error && err.message.includes('migration'))) {
      return writeLocalNavFlags(flags);
    }
    throw err;
  }
}
