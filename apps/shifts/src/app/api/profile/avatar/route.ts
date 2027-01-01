import { NextResponse } from 'next/server';
import { readDriverSession } from '@/lib/driver-session';
import { uploadDriverAvatar } from '@/lib/profile-server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: Request) {
  const session = readDriverSession();
  if (!session) {
    return NextResponse.json({ error: 'Giriş gerekli' }, { status: 401 });
  }

  try {
    const form = await request.formData();
    const file = form.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Fotoğraf dosyası gerekli' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await uploadDriverAvatar(session.accountId, {
      buffer,
      contentType: file.type || 'image/jpeg',
      filename: file.name || 'avatar.jpg',
    });

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Fotoğraf yüklenemedi';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
