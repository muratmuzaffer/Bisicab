import { NextResponse } from 'next/server';
import { requestPasswordHelp } from '@/lib/driver-auth-server';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { phone?: string; driverName?: string };
    const result = await requestPasswordHelp(body.phone ?? '', body.driverName);
    return NextResponse.json({
      ok: true,
      phone: result.phone,
      driverName: result.driverName,
      message:
        'Kayıt talebiniz alındı. Yönetici adınızı ve numaranızı gördü; hesabınızı açıp parolanızı iletecek.',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Talep gönderilemedi';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
