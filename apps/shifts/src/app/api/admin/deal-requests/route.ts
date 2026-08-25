import { NextResponse } from 'next/server';
import { isAdminAuthed } from '@/lib/admin-auth';
import {
  fetchAdminDealRequests,
  fetchPublicDeals,
  isDealsTableReady,
  removeDeal,
  removeDealRequest,
  setDealStatus,
} from '@/lib/deal-server';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!isAdminAuthed()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const [requests, deals, tableReady] = await Promise.all([
      fetchAdminDealRequests(),
      fetchPublicDeals(100),
      isDealsTableReady(),
    ]);
    return NextResponse.json(
      {
        requests,
        deals,
        needsMigration: !tableReady,
        migrationHint: tableReady
          ? null
          : 'Supabase SQL Editor’da supabase/migrations/0027_shift_deals.sql dosyasını çalıştırın. Şu an listede görünenler geçici örnek; Kapat/Aç kayıt edilemez.',
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Talepler yüklenemedi';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  if (!isAdminAuthed()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      dealId?: string;
      status?: 'open' | 'closed';
    };
    if (!body.dealId?.trim() || (body.status !== 'open' && body.status !== 'closed')) {
      return NextResponse.json({ error: 'dealId ve status gerekli' }, { status: 400 });
    }
    const deal = await setDealStatus(body.dealId, body.status);
    return NextResponse.json({ deal });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Güncellenemedi';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  if (!isAdminAuthed()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      dealId?: string;
      requestId?: string;
    };

    if (body.requestId?.trim() && body.dealId?.trim()) {
      await removeDealRequest(body.dealId, body.requestId);
      return NextResponse.json({ ok: true });
    }

    if (body.dealId?.trim()) {
      await removeDeal(body.dealId);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'dealId veya requestId gerekli' }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Silinemedi';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
