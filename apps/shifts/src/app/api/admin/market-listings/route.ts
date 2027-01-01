import { NextResponse } from 'next/server';
import { isAdminAuthed } from '@/lib/admin-auth';
import {
  adminDeleteListing,
  adminUpdateListingMinPrice,
  fetchListings,
} from '@/lib/market-server';

export async function GET() {
  if (!isAdminAuthed()) {
    return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 });
  }

  const listings = await fetchListings(200);
  return NextResponse.json({ listings });
}

export async function PATCH(request: Request) {
  if (!isAdminAuthed()) {
    return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { id?: string; minPrice?: number };
    if (!body.id?.trim()) {
      return NextResponse.json({ error: 'İlan id gerekli' }, { status: 400 });
    }
    const minPrice = Number(body.minPrice);
    if (!Number.isFinite(minPrice)) {
      return NextResponse.json({ error: 'Geçerli bir fiyat girin' }, { status: 400 });
    }

    const listing = await adminUpdateListingMinPrice(body.id, minPrice);
    return NextResponse.json({ listing });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Fiyat güncellenemedi';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  if (!isAdminAuthed()) {
    return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { id?: string };
    if (!body.id?.trim()) {
      return NextResponse.json({ error: 'İlan id gerekli' }, { status: 400 });
    }

    await adminDeleteListing(body.id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'İlan kaldırılamadı';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
