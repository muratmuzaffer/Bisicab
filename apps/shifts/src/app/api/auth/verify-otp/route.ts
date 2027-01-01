import { NextResponse } from 'next/server';
import { verifyOtp } from '@/lib/driver-auth-server';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { phone?: string; code?: string };
    const result = await verifyOtp(body.phone ?? '', body.code ?? '');
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Kod doğrulanamadı';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
