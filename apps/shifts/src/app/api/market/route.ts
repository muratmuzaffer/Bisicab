import { NextResponse } from 'next/server';
import { denyWithoutDriverAccess } from '@/lib/driver-access';
import { createListing, fetchListings } from '@/lib/market-server';
import { normalizeIban, resolveExpiresAt, validateListingInput } from '@/lib/market-utils';
import type { BoardDurationChoice, CreateListingInput } from '@/lib/market-types';

export async function GET() {
  const denied = await denyWithoutDriverAccess();
  if (denied) return denied;

  const listings = await fetchListings(100);
  return NextResponse.json({ listings });
}

function parseBoardHours(value: unknown): BoardDurationChoice | null {
  if (value === 'shift' || value === null || value === undefined || value === '') return 'shift';
  const n = Number(value);
  if (Number.isFinite(n) && n > 0) return n;
  return 'shift';
}

export async function POST(request: Request) {
  const denied = await denyWithoutDriverAccess();
  if (denied) return denied;

  try {
    const body = (await request.json()) as CreateListingInput;

    const minPrice = Number(body.minPrice);
    const iban = normalizeIban(body.iban);
    const boardHours = parseBoardHours(body.boardHours);
    const expiresAt = resolveExpiresAt({
      shiftDate: body.shiftDate ?? '',
      startTime: body.startTime ?? null,
      boardHours,
      expiresAt: body.expiresAt,
    });

    const validationError = validateListingInput({
      sellerName: body.sellerName ?? '',
      shiftDate: body.shiftDate ?? '',
      startTime: body.startTime ?? null,
      durationHours: body.durationHours === 4 ? 4 : 8,
      minPrice: Number.isFinite(minPrice) ? minPrice : null,
      iban,
      expiresAt,
    });
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    const listing = await createListing({
      sellerName: body.sellerName,
      shiftDate: body.shiftDate,
      slotLabel: body.slotLabel ?? null,
      startTime: body.startTime ?? null,
      endTime: body.endTime ?? null,
      durationHours: body.durationHours === 4 ? 4 : 8,
      minPrice,
      iban,
      note: body.note ?? null,
      boardHours,
      expiresAt,
    });

    return NextResponse.json({ listing });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'İlan kaydedilemedi';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
