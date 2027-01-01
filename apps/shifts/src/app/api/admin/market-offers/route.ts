import { NextResponse } from 'next/server';
import { isAdminAuthed } from '@/lib/admin-auth';
import { deleteOffer, fetchAdminMarketOffers } from '@/lib/market-server';

export async function GET() {
  if (!isAdminAuthed()) {
    return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 });
  }

  const offers = await fetchAdminMarketOffers(300);
  return NextResponse.json({ offers });
}

export async function DELETE(request: Request) {
  if (!isAdminAuthed()) {
    return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { listingId?: string; offerId?: string };
    if (!body.listingId?.trim() || !body.offerId?.trim()) {
      return NextResponse.json({ error: 'İlan ve teklif gerekli' }, { status: 400 });
    }

    const listing = await deleteOffer(body.listingId, body.offerId);
    return NextResponse.json({ ok: true, listing });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Teklif silinemedi';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
