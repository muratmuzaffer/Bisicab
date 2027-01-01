import fs from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';
import type { BoardingEntry, CreateBoardingInput } from './panel-types';
import { PANEL_FARE_TRY } from './panel-stops';
import { buildBoardingMessage, todayIsoDateIstanbul } from './panel-utils';

const FILE = path.join(process.cwd(), 'data', 'boardings.json');

async function ensureFile() {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  try {
    await fs.access(FILE);
  } catch {
    await fs.writeFile(FILE, '[]', 'utf-8');
  }
}

async function readAll(): Promise<BoardingEntry[]> {
  await ensureFile();
  return JSON.parse(await fs.readFile(FILE, 'utf-8')) as BoardingEntry[];
}

async function writeAll(rows: BoardingEntry[]) {
  await ensureFile();
  await fs.writeFile(FILE, JSON.stringify(rows, null, 2), 'utf-8');
}

export async function listLocalBoardings(tripDate?: string): Promise<BoardingEntry[]> {
  const rows = await readAll();
  const filtered = tripDate ? rows.filter((r) => r.tripDate === tripDate) : rows;
  return filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createLocalBoarding(input: CreateBoardingInput): Promise<BoardingEntry> {
  const rows = await readAll();
  const tripDate = input.tripDate?.trim() || todayIsoDateIstanbul();
  const priceTry = input.priceTry ?? PANEL_FARE_TRY;
  const payload = {
    ...input,
    tripDate,
    priceTry,
  };
  const entry: BoardingEntry = {
    id: randomUUID(),
    tripDate,
    personnelName: input.personnelName.trim(),
    boardingStop: input.boardingStop.trim(),
    alightingStop: input.alightingStop.trim(),
    offRoute: input.offRoute?.trim() || null,
    women: Math.max(0, Math.floor(input.women)),
    men: Math.max(0, Math.floor(input.men)),
    children: Math.max(0, Math.floor(input.children)),
    paymentMethod: 'ONAYLANDI',
    priceTry,
    messageText: buildBoardingMessage(payload),
    createdAt: new Date().toISOString(),
  };
  rows.unshift(entry);
  await writeAll(rows.slice(0, 5000));
  return entry;
}

export async function deleteLocalBoardings(ids: string[]): Promise<number> {
  const unique = [...new Set(ids.map((id) => id.trim()).filter(Boolean))];
  if (unique.length === 0) return 0;
  const rows = await readAll();
  const keep = rows.filter((r) => !unique.includes(r.id));
  const removed = rows.length - keep.length;
  if (removed > 0) await writeAll(keep);
  return removed;
}

export async function updateLocalBoarding(
  id: string,
  input: CreateBoardingInput
): Promise<BoardingEntry> {
  const rows = await readAll();
  const idx = rows.findIndex((r) => r.id === id);
  if (idx < 0) throw new Error('Kayıt bulunamadı');
  const existing = rows[idx]!;
  if (existing.personnelName.trim() !== input.personnelName.trim()) {
    throw new Error('Bu kayıt sana ait değil; sadece kendi kaydını güncelleyebilirsin.');
  }

  const tripDate = input.tripDate?.trim() || existing.tripDate;
  const priceTry = input.priceTry ?? PANEL_FARE_TRY;
  const payload = { ...input, tripDate, priceTry };
  const updated: BoardingEntry = {
    ...existing,
    tripDate,
    personnelName: input.personnelName.trim(),
    boardingStop: input.boardingStop.trim(),
    alightingStop: input.alightingStop.trim(),
    offRoute: input.offRoute?.trim() || null,
    women: Math.max(0, Math.floor(input.women)),
    men: Math.max(0, Math.floor(input.men)),
    children: Math.max(0, Math.floor(input.children)),
    priceTry,
    messageText: buildBoardingMessage(payload),
  };
  rows[idx] = updated;
  await writeAll(rows);
  return updated;
}
