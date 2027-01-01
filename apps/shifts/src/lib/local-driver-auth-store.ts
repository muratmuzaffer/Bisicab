import fs from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';
import type { DriverAccount, OtpPurpose } from './driver-auth-types';

const ACCOUNTS_FILE = path.join(process.cwd(), 'data', 'driver-accounts.json');
const OTPS_FILE = path.join(process.cwd(), 'data', 'driver-otps.json');

interface LocalOtp {
  id: string;
  phone: string;
  codeHash: string;
  purpose: OtpPurpose;
  expiresAt: string;
  consumedAt: string | null;
  createdAt: string;
}

async function ensureJson(file: string, fallback: unknown) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  try {
    await fs.access(file);
  } catch {
    await fs.writeFile(file, JSON.stringify(fallback, null, 2), 'utf-8');
  }
}

function normalizeAccount(row: DriverAccount): DriverAccount {
  return {
    ...row,
    passwordPlain: row.passwordPlain ?? null,
    passwordRequestedAt: row.passwordRequestedAt ?? null,
    avatarUrl: row.avatarUrl ?? null,
  };
}

async function readAccounts(): Promise<DriverAccount[]> {
  await ensureJson(ACCOUNTS_FILE, []);
  const rows = JSON.parse(await fs.readFile(ACCOUNTS_FILE, 'utf-8')) as DriverAccount[];
  return rows.map(normalizeAccount);
}

async function writeAccounts(accounts: DriverAccount[]) {
  await ensureJson(ACCOUNTS_FILE, []);
  await fs.writeFile(ACCOUNTS_FILE, JSON.stringify(accounts, null, 2), 'utf-8');
}

async function readOtps(): Promise<LocalOtp[]> {
  await ensureJson(OTPS_FILE, []);
  return JSON.parse(await fs.readFile(OTPS_FILE, 'utf-8')) as LocalOtp[];
}

async function writeOtps(otps: LocalOtp[]) {
  await ensureJson(OTPS_FILE, []);
  await fs.writeFile(OTPS_FILE, JSON.stringify(otps, null, 2), 'utf-8');
}

export async function listLocalDriverAccounts(): Promise<DriverAccount[]> {
  const accounts = await readAccounts();
  return accounts.sort((a, b) => a.driverName.localeCompare(b.driverName, 'tr'));
}

export async function findLocalDriverByPhone(phone: string): Promise<DriverAccount | null> {
  const accounts = await readAccounts();
  return accounts.find((a) => a.phone === phone) ?? null;
}

export async function findLocalDriverById(id: string): Promise<DriverAccount | null> {
  const accounts = await readAccounts();
  return accounts.find((a) => a.id === id) ?? null;
}

export async function createLocalDriverAccount(input: {
  phone: string;
  driverName: string;
  passwordHash?: string | null;
  passwordPlain?: string | null;
}): Promise<DriverAccount> {
  const accounts = await readAccounts();
  if (accounts.some((a) => a.phone === input.phone)) {
    throw new Error('Bu telefon zaten kayıtlı');
  }
  const now = new Date().toISOString();
  const passwordHash = input.passwordHash ?? null;
  const account: DriverAccount = {
    id: randomUUID(),
    phone: input.phone,
    driverName: input.driverName.trim(),
    passwordHash,
    passwordPlain: input.passwordPlain ?? null,
    passwordRequestedAt: null,
    isActive: true,
    passwordSetAt: passwordHash ? now : null,
    avatarUrl: null,
    createdAt: now,
    updatedAt: now,
  };
  accounts.push(account);
  await writeAccounts(accounts);
  return account;
}

export async function updateLocalDriverPassword(
  phone: string,
  passwordHash: string,
  passwordPlain?: string | null
): Promise<DriverAccount> {
  const accounts = await readAccounts();
  const index = accounts.findIndex((a) => a.phone === phone);
  if (index < 0) throw new Error('Hesap bulunamadı');
  const now = new Date().toISOString();
  accounts[index] = {
    ...accounts[index]!,
    passwordHash,
    passwordPlain:
      typeof passwordPlain === 'string' ? passwordPlain : accounts[index]!.passwordPlain,
    passwordRequestedAt: null,
    passwordSetAt: now,
    updatedAt: now,
  };
  await writeAccounts(accounts);
  return accounts[index]!;
}

export async function setLocalPasswordRequested(
  id: string,
  requestedAt: string | null
): Promise<DriverAccount> {
  const accounts = await readAccounts();
  const index = accounts.findIndex((a) => a.id === id);
  if (index < 0) throw new Error('Hesap bulunamadı');
  accounts[index] = {
    ...accounts[index]!,
    passwordRequestedAt: requestedAt,
    updatedAt: new Date().toISOString(),
  };
  await writeAccounts(accounts);
  return accounts[index]!;
}

export async function setLocalDriverActive(id: string, isActive: boolean): Promise<DriverAccount> {
  const accounts = await readAccounts();
  const index = accounts.findIndex((a) => a.id === id);
  if (index < 0) throw new Error('Hesap bulunamadı');
  accounts[index] = {
    ...accounts[index]!,
    isActive,
    updatedAt: new Date().toISOString(),
  };
  await writeAccounts(accounts);
  return accounts[index]!;
}

export async function setLocalDriverAvatarUrl(
  id: string,
  avatarUrl: string | null
): Promise<DriverAccount> {
  const accounts = await readAccounts();
  const index = accounts.findIndex((a) => a.id === id);
  if (index < 0) throw new Error('Hesap bulunamadı');
  accounts[index] = {
    ...accounts[index]!,
    avatarUrl,
    updatedAt: new Date().toISOString(),
  };
  await writeAccounts(accounts);
  return accounts[index]!;
}

export async function deleteLocalDriverAccount(id: string): Promise<void> {
  const accounts = await readAccounts();
  const next = accounts.filter((a) => a.id !== id);
  if (next.length === accounts.length) throw new Error('Hesap bulunamadı');
  await writeAccounts(next);
}

export async function createLocalOtp(input: {
  phone: string;
  codeHash: string;
  purpose: OtpPurpose;
  expiresAt: string;
}): Promise<LocalOtp> {
  const otps = await readOtps();
  const row: LocalOtp = {
    id: randomUUID(),
    phone: input.phone,
    codeHash: input.codeHash,
    purpose: input.purpose,
    expiresAt: input.expiresAt,
    consumedAt: null,
    createdAt: new Date().toISOString(),
  };
  otps.unshift(row);
  await writeOtps(otps.slice(0, 500));
  return row;
}

export async function latestLocalOtp(phone: string, purpose: OtpPurpose): Promise<LocalOtp | null> {
  const otps = await readOtps();
  return (
    otps.find((o) => o.phone === phone && o.purpose === purpose && !o.consumedAt) ?? null
  );
}

export async function consumeLocalOtp(id: string): Promise<void> {
  const otps = await readOtps();
  const index = otps.findIndex((o) => o.id === id);
  if (index < 0) return;
  otps[index] = { ...otps[index]!, consumedAt: new Date().toISOString() };
  await writeOtps(otps);
}

export async function countRecentLocalOtps(phone: string, sinceIso: string): Promise<number> {
  const otps = await readOtps();
  return otps.filter((o) => o.phone === phone && o.createdAt >= sinceIso).length;
}
