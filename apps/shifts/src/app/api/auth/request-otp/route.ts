import { NextResponse } from 'next/server';
import { requestOtp } from '@/lib/driver-auth-server';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { phone?: string };
    const result = await requestOtp(body.phone ?? '');
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Kod gönderilemedi';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
