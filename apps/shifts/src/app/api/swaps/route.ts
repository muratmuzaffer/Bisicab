import { NextResponse } from 'next/server';
import { denyWithoutDriverAccess } from '@/lib/driver-access';
import { createSwap, fetchSwaps } from '@/lib/swap-server';
import { normalizeCreateSwapInput } from '@/lib/swap-utils';
import type { CreateShiftSwapInput } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  const denied = await denyWithoutDriverAccess();
  if (denied) return denied;

  const swaps = await fetchSwaps(200);
  return NextResponse.json(
    { swaps },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(request: Request) {
  const denied = await denyWithoutDriverAccess();
  if (denied) return denied;

  try {
    const body = (await request.json()) as CreateShiftSwapInput;

    if (!body.requesterName?.trim() || !body.partnerName?.trim()) {
      return NextResponse.json({ error: 'İsimler gerekli' }, { status: 400 });
    }
    if (body.requesterName.trim().toLowerCase() === body.partnerName.trim().toLowerCase()) {
      return NextResponse.json({ error: 'Kendinizle değişim yapamazsınız' }, { status: 400 });
    }

    const { requesterShifts, partnerShifts, oneWay, transferMode } = normalizeCreateSwapInput(body);

    if (transferMode === 'take' && partnerShifts.length === 0) {
      return NextResponse.json({ error: 'En az bir alınacak vardiya seçin' }, { status: 400 });
    }
    if (transferMode === 'give' && requesterShifts.length === 0) {
      return NextResponse.json({ error: 'En az bir verilecek vardiya seçin' }, { status: 400 });
    }
    if (transferMode === 'swap') {
      if (partnerShifts.length === 0) {
        return NextResponse.json({ error: 'En az bir alınacak vardiya seçin' }, { status: 400 });
      }
      if (requesterShifts.length === 0) {
        return NextResponse.json(
          { error: 'Vermek istediğiniz vardiyayı seçin veya karşılıksız alın/verin' },
          { status: 400 }
        );
      }
    }

    if (requesterShifts.length > 0) {
      const { fetchSchedule } = await import('@/lib/supabase-server');
      const { shiftDatesForDriver, validateGiveShifts } = await import('@/lib/swap-utils');
      const { namesMatch } = await import('@/lib/utils');
      const now = new Date();
      const schedule = await fetchSchedule(now.getFullYear(), now.getMonth() + 1);
      if (schedule) {
        const partnerDates = shiftDatesForDriver(schedule.entries, body.partnerName.trim());
        const giveEntries = schedule.entries.filter((e) =>
          requesterShifts.some(
            (g) => g.date === e.shiftDate && namesMatch(e.driverName, body.requesterName)
          )
        );
        const takeEntries = schedule.entries.filter((e) =>
          partnerShifts.some(
            (t) => t.date === e.shiftDate && namesMatch(e.driverName, body.partnerName)
          )
        );
        const err = validateGiveShifts(giveEntries, takeEntries, partnerDates);
        if (err) return NextResponse.json({ error: err }, { status: 400 });
      }
    }

    const swap = await createSwap({
      ...body,
      requesterShifts,
      partnerShifts,
      vacatedShifts: body.vacatedShifts,
      oneWay,
      transferMode,
    });
    return NextResponse.json({ swap });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Vardiya değişimi kaydedilemedi';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
