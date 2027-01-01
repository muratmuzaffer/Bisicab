import fs from 'fs/promises';
import path from 'path';
import { APP_NAV_ITEMS } from '@/components/app-nav';
import { defaultNavFlags, mergeNavFlags, type NavFlags } from './nav-flags';

const FILE = path.join(process.cwd(), 'data', 'nav-flags.json');

async function ensureFile() {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  try {
    await fs.access(FILE);
  } catch {
    await fs.writeFile(FILE, JSON.stringify(defaultNavFlags(), null, 2), 'utf-8');
  }
}

export async function readLocalNavFlags(): Promise<NavFlags> {
  await ensureFile();
  try {
    const raw = JSON.parse(await fs.readFile(FILE, 'utf-8')) as Partial<NavFlags>;
    return mergeNavFlags(raw);
  } catch {
    return defaultNavFlags();
  }
}

export async function writeLocalNavFlags(flags: NavFlags): Promise<NavFlags> {
  const merged = mergeNavFlags(flags);
  await ensureFile();
  await fs.writeFile(FILE, JSON.stringify(merged, null, 2), 'utf-8');
  return merged;
}

export function sanitizeNavFlagsInput(input: unknown): NavFlags {
  const base = defaultNavFlags();
  if (!input || typeof input !== 'object') return base;
  const obj = input as Record<string, unknown>;
  for (const item of APP_NAV_ITEMS) {
    if (typeof obj[item.href] === 'boolean') {
      base[item.href] = obj[item.href] as boolean;
    }
  }
  return base;
}
