import fs from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';
import type { DriverPasswordRequest } from './driver-auth-types';

const FILE = path.join(process.cwd(), 'data', 'driver-password-requests.json');

async function ensureFile() {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  try {
    await fs.access(FILE);
  } catch {
    await fs.writeFile(FILE, '[]', 'utf-8');
  }
}

async function readAll(): Promise<DriverPasswordRequest[]> {
  await ensureFile();
  return JSON.parse(await fs.readFile(FILE, 'utf-8')) as DriverPasswordRequest[];
}

async function writeAll(rows: DriverPasswordRequest[]) {
  await ensureFile();
  await fs.writeFile(FILE, JSON.stringify(rows, null, 2), 'utf-8');
}

export async function listLocalPasswordRequests(
  status: 'open' | 'resolved' | 'all' = 'open'
): Promise<DriverPasswordRequest[]> {
  const rows = await readAll();
  const filtered = status === 'all' ? rows : rows.filter((r) => r.status === status);
  return filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createLocalPasswordRequest(input: {
  phone: string;
  driverName: string | null;
}): Promise<DriverPasswordRequest> {
  const rows = await readAll();
  const existing = rows.find((r) => r.phone === input.phone && r.status === 'open');
  if (existing) {
    existing.driverName = input.driverName ?? existing.driverName;
    existing.createdAt = new Date().toISOString();
    await writeAll(rows);
    return existing;
  }
  const row: DriverPasswordRequest = {
    id: randomUUID(),
    phone: input.phone,
    driverName: input.driverName,
    status: 'open',
    createdAt: new Date().toISOString(),
    resolvedAt: null,
  };
  rows.unshift(row);
  await writeAll(rows.slice(0, 500));
  return row;
}

export async function resolveLocalPasswordRequest(id: string): Promise<DriverPasswordRequest> {
  const rows = await readAll();
  const index = rows.findIndex((r) => r.id === id);
  if (index < 0) throw new Error('Talep bulunamadı');
  rows[index] = {
    ...rows[index]!,
    status: 'resolved',
    resolvedAt: new Date().toISOString(),
  };
  await writeAll(rows);
  return rows[index]!;
}

export async function resolveLocalPasswordRequestsByPhone(phone: string): Promise<void> {
  const rows = await readAll();
  const now = new Date().toISOString();
  let changed = false;
  for (let i = 0; i < rows.length; i += 1) {
    if (rows[i]!.phone === phone && rows[i]!.status === 'open') {
      rows[i] = { ...rows[i]!, status: 'resolved', resolvedAt: now };
      changed = true;
    }
  }
  if (changed) await writeAll(rows);
}
