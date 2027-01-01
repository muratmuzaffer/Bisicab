import fs from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';
import type {
  CreateDealInput,
  CreateDealRequestInput,
  Deal,
  DealRequest,
} from './deal-types';

const DEALS_FILE = path.join(process.cwd(), 'data', 'deals.json');

export const SEED_DEALS: Deal[] = [
  {
    id: 'a1111111-1111-4111-8111-111111111111',
    title: 'Zara’da sürücü indirimi',
    storeName: 'Zara',
    discountLabel: '%15',
    description:
      'BisiCab sürücüleri için Zara alışverişlerinde %15 indirim. Beğendiğiniz ürünün linkini ve teslimat adresinizi gönderin.',
    storeUrl: 'https://www.zara.com/tr/',
    createdByName: 'BisiCab',
    status: 'open',
    createdAt: '2026-08-01T10:00:00.000Z',
    requests: [],
  },
  {
    id: 'a2222222-2222-4222-8222-222222222222',
    title: 'Seçili ürünlerde uygun fiyat',
    storeName: 'Trendyol',
    discountLabel: 'Uygun fiyat',
    description:
      'Sürücüler için uygun fiyatlı ürün desteği. Ürün linkini ve adresinizi iletin; talep admin’e düşer.',
    storeUrl: 'https://www.trendyol.com/',
    createdByName: 'BisiCab',
    status: 'open',
    createdAt: '2026-08-01T10:05:00.000Z',
    requests: [],
  },
];

async function ensureFile() {
  await fs.mkdir(path.dirname(DEALS_FILE), { recursive: true });
  try {
    await fs.access(DEALS_FILE);
  } catch {
    await fs.writeFile(DEALS_FILE, JSON.stringify(SEED_DEALS, null, 2), 'utf-8');
  }
}

async function readAll(): Promise<Deal[]> {
  await ensureFile();
  const raw = await fs.readFile(DEALS_FILE, 'utf-8');
  const parsed = JSON.parse(raw) as Deal[];
  return parsed.map((deal) => ({
    ...deal,
    requests: deal.requests ?? [],
  }));
}

async function writeAll(deals: Deal[]) {
  await ensureFile();
  await fs.writeFile(DEALS_FILE, JSON.stringify(deals, null, 2), 'utf-8');
}

export async function listLocalDeals(limit = 100): Promise<Deal[]> {
  const deals = await readAll();
  return deals.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
}

export async function findLocalDeal(id: string): Promise<Deal | null> {
  const deals = await readAll();
  return deals.find((deal) => deal.id === id) ?? null;
}

export async function createLocalDeal(input: CreateDealInput): Promise<Deal> {
  const deals = await readAll();
  const deal: Deal = {
    id: randomUUID(),
    title: input.title.trim(),
    storeName: input.storeName.trim(),
    discountLabel: input.discountLabel.trim(),
    description: input.description?.trim() || null,
    storeUrl: input.storeUrl?.trim() || null,
    createdByName: input.createdByName.trim(),
    status: 'open',
    createdAt: new Date().toISOString(),
    requests: [],
  };
  deals.unshift(deal);
  await writeAll(deals);
  return deal;
}

export async function createLocalDealRequest(
  dealId: string,
  input: CreateDealRequestInput
): Promise<Deal> {
  const deals = await readAll();
  const index = deals.findIndex((deal) => deal.id === dealId);
  if (index < 0) throw new Error('Fırsat bulunamadı');

  const deal = deals[index]!;
  if (deal.status !== 'open') throw new Error('Bu fırsat artık talep almıyor');

  const request: DealRequest = {
    id: randomUUID(),
    dealId,
    requesterName: input.requesterName.trim(),
    productUrl: input.productUrl.trim(),
    address: input.address.trim(),
    note: input.note?.trim() || null,
    createdAt: new Date().toISOString(),
  };

  deals[index] = {
    ...deal,
    requests: [...deal.requests, request],
  };
  await writeAll(deals);
  return deals[index]!;
}

export async function updateLocalDealStatus(
  dealId: string,
  status: Deal['status']
): Promise<Deal> {
  const deals = await readAll();
  const index = deals.findIndex((deal) => deal.id === dealId);
  if (index < 0) throw new Error('Fırsat bulunamadı');
  deals[index] = { ...deals[index]!, status };
  await writeAll(deals);
  return deals[index]!;
}

export async function deleteLocalDeal(dealId: string): Promise<void> {
  const deals = await readAll();
  const next = deals.filter((deal) => deal.id !== dealId);
  if (next.length === deals.length) throw new Error('Fırsat bulunamadı');
  await writeAll(next);
}

export async function deleteLocalDealRequest(
  dealId: string,
  requestId: string
): Promise<Deal> {
  const deals = await readAll();
  const index = deals.findIndex((deal) => deal.id === dealId);
  if (index < 0) throw new Error('Fırsat bulunamadı');
  const requests = deals[index]!.requests.filter((request) => request.id !== requestId);
  if (requests.length === deals[index]!.requests.length) {
    throw new Error('Talep bulunamadı');
  }
  deals[index] = { ...deals[index]!, requests };
  await writeAll(deals);
  return deals[index]!;
}
