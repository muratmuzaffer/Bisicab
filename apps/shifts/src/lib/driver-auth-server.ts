import { createHash, randomInt } from 'crypto';
import { createClient } from '@supabase/supabase-js';
import bcrypt from 'bcryptjs';
import {
  createLocalDriverAccount,
  createLocalOtp,
  consumeLocalOtp,
  countRecentLocalOtps,
  deleteLocalDriverAccount,
  findLocalDriverById,
  findLocalDriverByPhone,
  latestLocalOtp,
  listLocalDriverAccounts,
  setLocalDriverActive,
  setLocalPasswordRequested,
  updateLocalDriverPassword,
} from './local-driver-auth-store';
import {
  createLocalPasswordRequest,
  listLocalPasswordRequests,
  resolveLocalPasswordRequest,
  resolveLocalPasswordRequestsByPhone,
} from './local-password-request-store';
import { buildOtpSms, sendNetgsmSms } from './netgsm';
import { normalizeTrPhone } from './phone-utils';
import type {
  CreateDriverAccountInput,
  DriverAccount,
  DriverPasswordRequest,
  OtpPurpose,
} from './driver-auth-types';
import {
  createOtpGrantToken,
  createSessionToken,
  DRIVER_REMEMBER_DAYS,
  DRIVER_SESSION_DAYS,
  readOtpGrantToken,
} from './driver-session';

const ACCOUNTS_TABLE = 'shift_driver_accounts';
const OTPS_TABLE = 'shift_driver_otps';
const PASSWORD_REQUESTS_TABLE = 'shift_driver_password_requests';
const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_COOLDOWN_MS = 60 * 1000;
const OTP_DAILY_LIMIT = 10;
const MIN_PASSWORD_LEN = 6;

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
  return (
    error?.code === '42P01' ||
    error?.code === 'PGRST205' ||
    /relation .* does not exist|could not find the table/i.test(error?.message ?? '')
  );
}

function migrationHint(): string {
  return 'Sürücü auth tabloları eksik. Supabase’de 0028_driver_auth.sql, 0029_driver_password_plain.sql ve 0030_driver_password_requests.sql çalıştırın.';
}

function mapPasswordRequest(row: Record<string, unknown>): DriverPasswordRequest {
  return {
    id: row.id as string,
    phone: row.phone as string,
    driverName: (row.driver_name as string | null) ?? null,
    status: row.status === 'resolved' ? 'resolved' : 'open',
    createdAt: row.created_at as string,
    resolvedAt: (row.resolved_at as string | null) ?? null,
  };
}

function mapAccount(row: Record<string, unknown>): DriverAccount {
  return {
    id: row.id as string,
    phone: row.phone as string,
    driverName: row.driver_name as string,
    passwordHash: (row.password_hash as string | null) ?? null,
    passwordPlain: (row.password_plain as string | null) ?? null,
    passwordRequestedAt: (row.password_requested_at as string | null) ?? null,
    isActive: Boolean(row.is_active ?? true),
    passwordSetAt: (row.password_set_at as string | null) ?? null,
    avatarUrl: (row.avatar_url as string | null) ?? null,
    createdAt: row.created_at as string,
    updatedAt: (row.updated_at as string) ?? (row.created_at as string),
  };
}

function hashOtp(code: string): string {
  return createHash('sha256').update(`bisicab-otp:${code}`).digest('hex');
}

function generateOtpCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, '0');
}

export function validatePassword(password: string): string | null {
  if (!password || password.length < MIN_PASSWORD_LEN) {
    return `Parola en az ${MIN_PASSWORD_LEN} karakter olmalı`;
  }
  if (password.length > 72) return 'Parola çok uzun';
  return null;
}

export async function listDriverAccounts(): Promise<DriverAccount[]> {
  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) return [];
    return listLocalDriverAccounts();
  }

  try {
    const supabase = getServiceClient();
    const { data, error } = await supabase
      .from(ACCOUNTS_TABLE)
      .select('*')
      .order('driver_name', { ascending: true });

    if (error) {
      if (isMissingTableError(error) && canUseLocalFallback()) return listLocalDriverAccounts();
      if (isMissingTableError(error)) throw new Error(migrationHint());
      throw new Error(error.message);
    }
    return (data ?? []).map((row) => mapAccount(row as Record<string, unknown>));
  } catch (err) {
    if (canUseLocalFallback()) return listLocalDriverAccounts();
    throw err;
  }
}

export async function findDriverByPhone(phone: string): Promise<DriverAccount | null> {
  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) return null;
    return findLocalDriverByPhone(phone);
  }

  try {
    const supabase = getServiceClient();
    const { data, error } = await supabase
      .from(ACCOUNTS_TABLE)
      .select('*')
      .eq('phone', phone)
      .maybeSingle();

    if (error) {
      if (isMissingTableError(error) && canUseLocalFallback()) {
        return findLocalDriverByPhone(phone);
      }
      if (isMissingTableError(error)) throw new Error(migrationHint());
      throw new Error(error.message);
    }
    return data ? mapAccount(data as Record<string, unknown>) : null;
  } catch (err) {
    if (canUseLocalFallback()) return findLocalDriverByPhone(phone);
    throw err;
  }
}

export function generateDriverPassword(length = 8): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += alphabet[randomInt(0, alphabet.length)]!;
  }
  return out;
}

export async function createDriverAccount(input: CreateDriverAccountInput): Promise<DriverAccount> {
  const phone = normalizeTrPhone(input.phone);
  if (!phone) throw new Error('Geçerli bir cep telefonu girin (05xx…)');
  const driverName = input.driverName.trim();
  if (!driverName) throw new Error('Sürücü adı gerekli');
  const passwordError = validatePassword(input.password);
  if (passwordError) throw new Error(passwordError);

  const passwordHash = await bcrypt.hash(input.password, 10);
  const now = new Date().toISOString();

  const finish = async (account: DriverAccount) => {
    await resolveOpenRequestsForPhone(account.phone);
    return account;
  };

  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) throw new Error('Supabase yapılandırılmamış');
    return finish(
      await createLocalDriverAccount({
        phone,
        driverName,
        passwordHash,
        passwordPlain: input.password,
      })
    );
  }

  try {
    const supabase = getServiceClient();
    const { data, error } = await supabase
      .from(ACCOUNTS_TABLE)
      .insert({
        phone,
        driver_name: driverName,
        password_hash: passwordHash,
        password_plain: input.password,
        password_set_at: now,
        password_requested_at: null,
        is_active: true,
      })
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') throw new Error('Bu telefon zaten kayıtlı');
      if (isMissingTableError(error) && canUseLocalFallback()) {
        return finish(
          await createLocalDriverAccount({
            phone,
            driverName,
            passwordHash,
            passwordPlain: input.password,
          })
        );
      }
      if (isMissingTableError(error)) throw new Error(migrationHint());
      throw new Error(error.message);
    }
    return finish(mapAccount(data as Record<string, unknown>));
  } catch (err) {
    if (canUseLocalFallback() && !(err instanceof Error && err.message.includes('zaten'))) {
      return finish(
        await createLocalDriverAccount({
          phone,
          driverName,
          passwordHash,
          passwordPlain: input.password,
        })
      );
    }
    throw err;
  }
}

export async function adminResetPassword(
  id: string,
  password: string
): Promise<DriverAccount> {
  const passwordError = validatePassword(password);
  if (passwordError) throw new Error(passwordError);

  const account = await getDriverAccountById(id);
  if (!account) throw new Error('Hesap bulunamadı');

  const passwordHash = await bcrypt.hash(password, 10);
  const updated = await savePasswordHash(account.phone, passwordHash, password);
  await resolveOpenRequestsForPhone(updated.phone);
  return updated;
}

export async function requestPasswordHelp(
  rawPhone: string,
  rawDriverName?: string | null
): Promise<{
  phone: string;
  driverName: string | null;
}> {
  const phone = normalizeTrPhone(rawPhone);
  if (!phone) throw new Error('Geçerli bir cep telefonu girin');

  const typedName = rawDriverName?.trim().replace(/\s+/g, ' ') || null;
  if (!typedName) throw new Error('Çizelgedeki tam adınızı yazın');
  const nameParts = typedName.split(' ').filter(Boolean);
  if (nameParts.length < 2) {
    throw new Error('Ad ve soyadınızı birlikte yazın (ör. Murat MUZAFFER)');
  }
  if (typedName.length < 5) throw new Error('Tam adınızı yazın');

  const account = await findDriverByPhone(phone);
  const driverName = typedName || (account?.isActive ? account.driverName : null);

  // Hesap olsun/olmasın talep kaydı oluştur — admin paneline düşer
  await createPasswordRequestRecord(phone, driverName);

  // Varsa hesap bayrağını da güncelle (eski UI uyumu)
  if (account?.isActive) {
    const now = new Date().toISOString();
    try {
      if (!isSupabaseConfigured()) {
        if (canUseLocalFallback()) await setLocalPasswordRequested(account.id, now);
      } else {
        const supabase = getServiceClient();
        await supabase
          .from(ACCOUNTS_TABLE)
          .update({ password_requested_at: now, updated_at: now })
          .eq('id', account.id);
      }
    } catch {
      // Bayrak opsiyonel; asıl kayıt password_requests tablosunda
    }
  }

  return { phone, driverName };
}

async function createPasswordRequestRecord(
  phone: string,
  driverName: string | null
): Promise<DriverPasswordRequest> {
  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) throw new Error('Supabase yapılandırılmamış');
    return createLocalPasswordRequest({ phone, driverName });
  }

  try {
    const supabase = getServiceClient();
    // Aynı telefon için açık talep varsa yenile
    const { data: existing, error: findError } = await supabase
      .from(PASSWORD_REQUESTS_TABLE)
      .select('*')
      .eq('phone', phone)
      .eq('status', 'open')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (findError) {
      if (isMissingTableError(findError) && canUseLocalFallback()) {
        return createLocalPasswordRequest({ phone, driverName });
      }
      if (isMissingTableError(findError)) throw new Error(migrationHint());
      throw new Error(findError.message);
    }

    if (existing) {
      const { data, error } = await supabase
        .from(PASSWORD_REQUESTS_TABLE)
        .update({
          driver_name: driverName ?? existing.driver_name,
          created_at: new Date().toISOString(),
        })
        .eq('id', existing.id)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return mapPasswordRequest(data as Record<string, unknown>);
    }

    const { data, error } = await supabase
      .from(PASSWORD_REQUESTS_TABLE)
      .insert({
        phone,
        driver_name: driverName,
        status: 'open',
      })
      .select('*')
      .single();

    if (error) {
      if (isMissingTableError(error) && canUseLocalFallback()) {
        return createLocalPasswordRequest({ phone, driverName });
      }
      if (isMissingTableError(error)) throw new Error(migrationHint());
      throw new Error(error.message);
    }
    return mapPasswordRequest(data as Record<string, unknown>);
  } catch (err) {
    if (canUseLocalFallback()) return createLocalPasswordRequest({ phone, driverName });
    throw err;
  }
}

export async function listPasswordRequests(
  status: 'open' | 'resolved' | 'all' = 'open'
): Promise<DriverPasswordRequest[]> {
  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) return [];
    return listLocalPasswordRequests(status);
  }

  try {
    const supabase = getServiceClient();
    let query = supabase
      .from(PASSWORD_REQUESTS_TABLE)
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200);
    if (status !== 'all') query = query.eq('status', status);

    const { data, error } = await query;
    if (error) {
      if (isMissingTableError(error) && canUseLocalFallback()) {
        return listLocalPasswordRequests(status);
      }
      if (isMissingTableError(error)) throw new Error(migrationHint());
      throw new Error(error.message);
    }
    return (data ?? []).map((row) => mapPasswordRequest(row as Record<string, unknown>));
  } catch (err) {
    if (canUseLocalFallback()) return listLocalPasswordRequests(status);
    throw err;
  }
}

export async function resolvePasswordRequest(id: string): Promise<DriverPasswordRequest> {
  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) throw new Error('Supabase yapılandırılmamış');
    return resolveLocalPasswordRequest(id);
  }

  try {
    const supabase = getServiceClient();
    const { data, error } = await supabase
      .from(PASSWORD_REQUESTS_TABLE)
      .update({ status: 'resolved', resolved_at: new Date().toISOString() })
      .eq('id', id)
      .select('*')
      .single();
    if (error) {
      if (isMissingTableError(error) && canUseLocalFallback()) {
        return resolveLocalPasswordRequest(id);
      }
      throw new Error(error.message);
    }
    return mapPasswordRequest(data as Record<string, unknown>);
  } catch (err) {
    if (canUseLocalFallback()) return resolveLocalPasswordRequest(id);
    throw err;
  }
}

async function resolveOpenRequestsForPhone(phone: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    if (canUseLocalFallback()) await resolveLocalPasswordRequestsByPhone(phone);
    return;
  }
  try {
    const supabase = getServiceClient();
    await supabase
      .from(PASSWORD_REQUESTS_TABLE)
      .update({ status: 'resolved', resolved_at: new Date().toISOString() })
      .eq('phone', phone)
      .eq('status', 'open');
  } catch {
    if (canUseLocalFallback()) await resolveLocalPasswordRequestsByPhone(phone);
  }
}

export async function clearPasswordRequest(id: string): Promise<DriverAccount> {
  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) throw new Error('Supabase yapılandırılmamış');
    return setLocalPasswordRequested(id, null);
  }

  try {
    const supabase = getServiceClient();
    const { data, error } = await supabase
      .from(ACCOUNTS_TABLE)
      .update({ password_requested_at: null, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('*')
      .single();
    if (error) {
      if (isMissingTableError(error) && canUseLocalFallback()) {
        return setLocalPasswordRequested(id, null);
      }
      throw new Error(error.message);
    }
    const account = mapAccount(data as Record<string, unknown>);
    await resolveOpenRequestsForPhone(account.phone);
    return account;
  } catch (err) {
    if (canUseLocalFallback()) return setLocalPasswordRequested(id, null);
    throw err;
  }
}

export async function setDriverActive(id: string, isActive: boolean): Promise<DriverAccount> {
  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) throw new Error('Supabase yapılandırılmamış');
    return setLocalDriverActive(id, isActive);
  }

  try {
    const supabase = getServiceClient();
    const { data, error } = await supabase
      .from(ACCOUNTS_TABLE)
      .update({ is_active: isActive, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      if (isMissingTableError(error) && canUseLocalFallback()) {
        return setLocalDriverActive(id, isActive);
      }
      throw new Error(error.message);
    }
    return mapAccount(data as Record<string, unknown>);
  } catch (err) {
    if (canUseLocalFallback()) return setLocalDriverActive(id, isActive);
    throw err;
  }
}

export async function removeDriverAccount(id: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) throw new Error('Supabase yapılandırılmamış');
    await deleteLocalDriverAccount(id);
    return;
  }

  try {
    const supabase = getServiceClient();
    const { error } = await supabase.from(ACCOUNTS_TABLE).delete().eq('id', id);
    if (error) {
      if (isMissingTableError(error) && canUseLocalFallback()) {
        await deleteLocalDriverAccount(id);
        return;
      }
      throw new Error(error.message);
    }
  } catch (err) {
    if (canUseLocalFallback()) {
      await deleteLocalDriverAccount(id);
      return;
    }
    throw err;
  }
}

async function assertOtpRateLimit(phone: string): Promise<void> {
  const sinceMinute = new Date(Date.now() - OTP_COOLDOWN_MS).toISOString();
  const sinceDay = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) return;
    const recent = await countRecentLocalOtps(phone, sinceMinute);
    if (recent > 0) throw new Error('Yeni kod için 1 dakika bekleyin');
    const daily = await countRecentLocalOtps(phone, sinceDay);
    if (daily >= OTP_DAILY_LIMIT) throw new Error('Günlük SMS limitine ulaşıldı');
    return;
  }

  try {
    const supabase = getServiceClient();
    const { data: lastRows, error } = await supabase
      .from(OTPS_TABLE)
      .select('created_at')
      .eq('phone', phone)
      .gte('created_at', sinceMinute)
      .limit(1);

    if (error) {
      if (isMissingTableError(error) && canUseLocalFallback()) {
        const recent = await countRecentLocalOtps(phone, sinceMinute);
        if (recent > 0) throw new Error('Yeni kod için 1 dakika bekleyin');
        return;
      }
      if (isMissingTableError(error)) throw new Error(migrationHint());
      throw new Error(error.message);
    }
    if ((lastRows ?? []).length > 0) throw new Error('Yeni kod için 1 dakika bekleyin');

    const { count } = await supabase
      .from(OTPS_TABLE)
      .select('id', { count: 'exact', head: true })
      .eq('phone', phone)
      .gte('created_at', sinceDay);

    if ((count ?? 0) >= OTP_DAILY_LIMIT) throw new Error('Günlük SMS limitine ulaşıldı');
  } catch (err) {
    if (err instanceof Error && /bekleyin|limit|migration/i.test(err.message)) throw err;
    if (canUseLocalFallback()) {
      const recent = await countRecentLocalOtps(phone, sinceMinute);
      if (recent > 0) throw new Error('Yeni kod için 1 dakika bekleyin');
      return;
    }
    throw err;
  }
}

async function storeOtp(phone: string, codeHash: string, purpose: OtpPurpose): Promise<void> {
  const expiresAt = new Date(Date.now() + OTP_TTL_MS).toISOString();

  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) throw new Error('Supabase yapılandırılmamış');
    await createLocalOtp({ phone, codeHash, purpose, expiresAt });
    return;
  }

  try {
    const supabase = getServiceClient();
    const { error } = await supabase.from(OTPS_TABLE).insert({
      phone,
      code_hash: codeHash,
      purpose,
      expires_at: expiresAt,
    });
    if (error) {
      if (isMissingTableError(error) && canUseLocalFallback()) {
        await createLocalOtp({ phone, codeHash, purpose, expiresAt });
        return;
      }
      if (isMissingTableError(error)) throw new Error(migrationHint());
      throw new Error(error.message);
    }
  } catch (err) {
    if (canUseLocalFallback()) {
      await createLocalOtp({ phone, codeHash, purpose, expiresAt });
      return;
    }
    throw err;
  }
}

export async function requestOtp(rawPhone: string): Promise<{
  phone: string;
  maskedPhone: string;
  purpose: OtpPurpose;
  hasPassword: boolean;
}> {
  const phone = normalizeTrPhone(rawPhone);
  if (!phone) throw new Error('Geçerli bir cep telefonu girin');

  const account = await findDriverByPhone(phone);
  if (!account || !account.isActive) {
    throw new Error('Bu numara kayıtlı değil. Yönetici telefonunuzu eklemeli.');
  }

  await assertOtpRateLimit(phone);

  const purpose: OtpPurpose = account.passwordHash ? 'reset' : 'register';
  const code = generateOtpCode();
  await storeOtp(phone, hashOtp(code), purpose);

  // Dev / local: Netgsm yoksa konsola yaz
  const skipSms =
    process.env.NETGSM_SKIP === '1' ||
    (!process.env.NETGSM_USERCODE && canUseLocalFallback());

  if (skipSms) {
    console.info(`[dev-otp] ${phone} => ${code}`);
  } else {
    const result = await sendNetgsmSms(phone, buildOtpSms(code));
    if (!result.ok) {
      throw new Error(`SMS gönderilemedi (Netgsm: ${result.code}). Ayarları kontrol edin.`);
    }
  }

  return {
    phone,
    maskedPhone: `0${phone.slice(2, 5)} *** ** ${phone.slice(10)}`,
    purpose,
    hasPassword: Boolean(account.passwordHash),
  };
}

export async function verifyOtp(
  rawPhone: string,
  code: string
): Promise<{ otpToken: string; purpose: OtpPurpose; driverName: string }> {
  const phone = normalizeTrPhone(rawPhone);
  if (!phone) throw new Error('Geçerli bir cep telefonu girin');
  const trimmed = code.replace(/\s/g, '');
  if (!/^\d{6}$/.test(trimmed)) throw new Error('6 haneli onay kodunu girin');

  const account = await findDriverByPhone(phone);
  if (!account || !account.isActive) throw new Error('Hesap bulunamadı');

  const purpose: OtpPurpose = account.passwordHash ? 'reset' : 'register';
  const codeHash = hashOtp(trimmed);
  const now = Date.now();

  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) throw new Error('Supabase yapılandırılmamış');
    const otp = await latestLocalOtp(phone, purpose);
    if (!otp || otp.codeHash !== codeHash) throw new Error('Onay kodu hatalı');
    if (new Date(otp.expiresAt).getTime() < now) throw new Error('Onay kodunun süresi dolmuş');
    await consumeLocalOtp(otp.id);
    return {
      otpToken: createOtpGrantToken(phone, purpose),
      purpose,
      driverName: account.driverName,
    };
  }

  try {
    const supabase = getServiceClient();
    const { data, error } = await supabase
      .from(OTPS_TABLE)
      .select('*')
      .eq('phone', phone)
      .eq('purpose', purpose)
      .is('consumed_at', null)
      .order('created_at', { ascending: false })
      .limit(5);

    if (error) {
      if (isMissingTableError(error) && canUseLocalFallback()) {
        const otp = await latestLocalOtp(phone, purpose);
        if (!otp || otp.codeHash !== codeHash) throw new Error('Onay kodu hatalı');
        if (new Date(otp.expiresAt).getTime() < now) throw new Error('Onay kodunun süresi dolmuş');
        await consumeLocalOtp(otp.id);
        return {
          otpToken: createOtpGrantToken(phone, purpose),
          purpose,
          driverName: account.driverName,
        };
      }
      throw new Error(error.message);
    }

    const match = (data ?? []).find(
      (row) =>
        row.code_hash === codeHash && new Date(row.expires_at as string).getTime() >= now
    );
    if (!match) {
      const expired = (data ?? []).some((row) => row.code_hash === codeHash);
      throw new Error(expired ? 'Onay kodunun süresi dolmuş' : 'Onay kodu hatalı');
    }

    await supabase
      .from(OTPS_TABLE)
      .update({ consumed_at: new Date().toISOString() })
      .eq('id', match.id);

    return {
      otpToken: createOtpGrantToken(phone, purpose),
      purpose,
      driverName: account.driverName,
    };
  } catch (err) {
    if (err instanceof Error && /kod|süresi|Hesap/i.test(err.message)) throw err;
    if (canUseLocalFallback()) {
      const otp = await latestLocalOtp(phone, purpose);
      if (!otp || otp.codeHash !== codeHash) throw new Error('Onay kodu hatalı');
      if (new Date(otp.expiresAt).getTime() < now) throw new Error('Onay kodunun süresi dolmuş');
      await consumeLocalOtp(otp.id);
      return {
        otpToken: createOtpGrantToken(phone, purpose),
        purpose,
        driverName: account.driverName,
      };
    }
    throw err;
  }
}

async function savePasswordHash(
  phone: string,
  passwordHash: string,
  passwordPlain?: string | null
): Promise<DriverAccount> {
  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) throw new Error('Supabase yapılandırılmamış');
    return updateLocalDriverPassword(phone, passwordHash, passwordPlain);
  }

  try {
    const supabase = getServiceClient();
    const now = new Date().toISOString();
    const patch: Record<string, unknown> = {
      password_hash: passwordHash,
      password_set_at: now,
      password_requested_at: null,
      updated_at: now,
    };
    if (typeof passwordPlain === 'string') {
      patch.password_plain = passwordPlain;
    }
    const { data, error } = await supabase
      .from(ACCOUNTS_TABLE)
      .update(patch)
      .eq('phone', phone)
      .select('*')
      .single();

    if (error) {
      if (isMissingTableError(error) && canUseLocalFallback()) {
        return updateLocalDriverPassword(phone, passwordHash, passwordPlain);
      }
      throw new Error(error.message);
    }
    return mapAccount(data as Record<string, unknown>);
  } catch (err) {
    if (canUseLocalFallback()) return updateLocalDriverPassword(phone, passwordHash, passwordPlain);
    throw err;
  }
}

export async function setPasswordWithOtpToken(
  otpToken: string,
  password: string
): Promise<{ sessionToken: string; driverName: string; phone: string }> {
  const grant = readOtpGrantToken(otpToken);
  if (!grant) throw new Error('Onay oturumu geçersiz veya süresi dolmuş. Kodu yeniden isteyin.');

  const passwordError = validatePassword(password);
  if (passwordError) throw new Error(passwordError);

  const account = await findDriverByPhone(grant.phone);
  if (!account || !account.isActive) throw new Error('Hesap bulunamadı');

  const passwordHash = await bcrypt.hash(password, 10);
  const updated = await savePasswordHash(grant.phone, passwordHash, password);

  const sessionToken = createSessionToken({
    accountId: updated.id,
    phone: updated.phone,
    driverName: updated.driverName,
  });

  return {
    sessionToken,
    driverName: updated.driverName,
    phone: updated.phone,
  };
}

export async function loginWithPassword(
  rawPhone: string,
  password: string,
  options?: { rememberMe?: boolean }
): Promise<{
  sessionToken: string;
  driverName: string;
  phone: string;
  sessionDays: number;
}> {
  const phone = normalizeTrPhone(rawPhone);
  if (!phone) throw new Error('Geçerli bir cep telefonu girin');
  if (!password) throw new Error('Parola gerekli');

  const account = await findDriverByPhone(phone);
  if (!account || !account.isActive) throw new Error('Telefon veya parola hatalı');
  if (!account.passwordHash) {
    throw new Error('Parola henüz tanımlanmamış. Yöneticiye sorun.');
  }

  const ok = await bcrypt.compare(password, account.passwordHash);
  if (!ok) throw new Error('Telefon veya parola hatalı');

  const sessionDays = options?.rememberMe === false ? DRIVER_SESSION_DAYS : DRIVER_REMEMBER_DAYS;

  return {
    sessionToken: createSessionToken(
      {
        accountId: account.id,
        phone: account.phone,
        driverName: account.driverName,
      },
      sessionDays
    ),
    driverName: account.driverName,
    phone: account.phone,
    sessionDays,
  };
}

export async function getDriverAccountById(id: string): Promise<DriverAccount | null> {
  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) return null;
    return findLocalDriverById(id);
  }
  try {
    const supabase = getServiceClient();
    const { data, error } = await supabase
      .from(ACCOUNTS_TABLE)
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) {
      if (isMissingTableError(error) && canUseLocalFallback()) return findLocalDriverById(id);
      throw new Error(error.message);
    }
    return data ? mapAccount(data as Record<string, unknown>) : null;
  } catch {
    if (canUseLocalFallback()) return findLocalDriverById(id);
    return null;
  }
}
