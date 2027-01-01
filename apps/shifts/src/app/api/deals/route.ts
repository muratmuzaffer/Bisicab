import { NextResponse } from 'next/server';
import { denyWithoutDriverAccess } from '@/lib/driver-access';
import { createDeal, fetchPublicDeals } from '@/lib/deal-server';
import { validateDealInput } from '@/lib/deal-utils';
import type { CreateDealInput } from '@/lib/deal-types';

export const dynamic = 'force-dynamic';

export async function GET() {
  const denied = await denyWithoutDriverAccess();
  if (denied) return denied;

  try {
    const deals = await fetchPublicDeals(100);
    return NextResponse.json(
      { deals },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Fırsatlar yüklenemedi';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const denied = await denyWithoutDriverAccess();
  if (denied) return denied;

  try {
    const body = (await request.json()) as CreateDealInput;
    const validationError = validateDealInput({
      title: body.title ?? '',
      storeName: body.storeName ?? '',
      discountLabel: body.discountLabel ?? '',
      description: body.description ?? null,
      storeUrl: body.storeUrl ?? null,
      createdByName: body.createdByName ?? '',
    });
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    const deal = await createDeal({
      title: body.title,
      storeName: body.storeName,
      discountLabel: body.discountLabel,
      description: body.description ?? null,
      storeUrl: body.storeUrl ?? null,
      createdByName: body.createdByName,
    });

    const { toPublicDeal } = await import('@/lib/deal-utils');
    return NextResponse.json({ deal: toPublicDeal(deal) });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Fırsat kaydedilemedi';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
