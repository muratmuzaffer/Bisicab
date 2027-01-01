import { NextResponse } from 'next/server';
import { denyWithoutDriverAccess } from '@/lib/driver-access';
import { createDealRequest } from '@/lib/deal-server';
import { toPublicDeal, validateDealRequestInput } from '@/lib/deal-utils';
import type { CreateDealRequestInput } from '@/lib/deal-types';

export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const denied = await denyWithoutDriverAccess();
  if (denied) return denied;

  try {
    const body = (await request.json()) as CreateDealRequestInput;
    const validationError = validateDealRequestInput({
      requesterName: body.requesterName ?? '',
      productUrl: body.productUrl ?? '',
      address: body.address ?? '',
      note: body.note ?? null,
    });
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    const deal = await createDealRequest(params.id, {
      requesterName: body.requesterName,
      productUrl: body.productUrl,
      address: body.address,
      note: body.note ?? null,
    });

    return NextResponse.json({ deal: toPublicDeal(deal) });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Talep gönderilemedi';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
