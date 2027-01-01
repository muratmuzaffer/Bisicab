import { NextResponse } from 'next/server';
import { isAdminAuthed } from '@/lib/admin-auth';
import {
  adminResetPassword,
  clearPasswordRequest,
  createDriverAccount,
  generateDriverPassword,
  listDriverAccounts,
  listPasswordRequests,
  removeDriverAccount,
  resolvePasswordRequest,
  setDriverActive,
  validatePassword,
} from '@/lib/driver-auth-server';
import { formatPhoneDisplay } from '@/lib/phone-utils';

export const dynamic = 'force-dynamic';

function serializeAccount(a: {
  id: string;
  phone: string;
  driverName: string;
  isActive: boolean;
  passwordHash: string | null;
  passwordPlain: string | null;
  passwordRequestedAt: string | null;
  passwordSetAt: string | null;
  createdAt: string;
}) {
  return {
    id: a.id,
    phone: a.phone,
    phoneDisplay: formatPhoneDisplay(a.phone),
    driverName: a.driverName,
    isActive: a.isActive,
    hasPassword: Boolean(a.passwordHash),
    passwordPlain: a.passwordPlain,
    passwordRequestedAt: a.passwordRequestedAt,
    passwordSetAt: a.passwordSetAt,
    createdAt: a.createdAt,
  };
}

function serializeRequest(r: {
  id: string;
  phone: string;
  driverName: string | null;
  status: string;
  createdAt: string;
  resolvedAt: string | null;
}) {
  return {
    id: r.id,
    phone: r.phone,
    phoneDisplay: formatPhoneDisplay(r.phone),
    driverName: r.driverName,
    status: r.status,
    createdAt: r.createdAt,
    resolvedAt: r.resolvedAt,
  };
}

export async function GET() {
  if (!isAdminAuthed()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const [accounts, passwordRequests] = await Promise.all([
      listDriverAccounts(),
      listPasswordRequests('open'),
    ]);
    return NextResponse.json({
      accounts: accounts.map(serializeAccount),
      passwordRequests: passwordRequests.map(serializeRequest),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Liste alınamadı';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!isAdminAuthed()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      phone?: string;
      driverName?: string;
      password?: string;
    };
    const plainPassword = body.password?.trim() || generateDriverPassword();
    const passwordError = validatePassword(plainPassword);
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 });
    }

    const account = await createDriverAccount({
      phone: body.phone ?? '',
      driverName: body.driverName ?? '',
      password: plainPassword,
    });
    return NextResponse.json({
      account: serializeAccount(account),
      plainPassword,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Kayıt başarısız';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  if (!isAdminAuthed()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      id?: string;
      requestId?: string;
      isActive?: boolean;
      password?: string;
      resetPassword?: boolean;
      clearPasswordRequest?: boolean;
      resolvePasswordRequest?: boolean;
      phone?: string;
      driverName?: string;
    };

    if (body.resolvePasswordRequest && body.requestId?.trim()) {
      const req = await resolvePasswordRequest(body.requestId);
      return NextResponse.json({ passwordRequest: serializeRequest(req) });
    }

    // Talepten hesap oluştur + parola belirle
    if (body.requestId?.trim() && body.password?.trim() && body.driverName?.trim()) {
      const plainPassword = body.password.trim();
      const passwordError = validatePassword(plainPassword);
      if (passwordError) {
        return NextResponse.json({ error: passwordError }, { status: 400 });
      }
      const account = await createDriverAccount({
        phone: body.phone ?? '',
        driverName: body.driverName,
        password: plainPassword,
      });
      await resolvePasswordRequest(body.requestId);
      return NextResponse.json({
        account: serializeAccount(account),
        plainPassword,
      });
    }

    if (!body.id?.trim()) {
      return NextResponse.json({ error: 'id gerekli' }, { status: 400 });
    }

    if (body.clearPasswordRequest) {
      const account = await clearPasswordRequest(body.id);
      return NextResponse.json({ account: serializeAccount(account) });
    }

    if (body.resetPassword || typeof body.password === 'string') {
      const plainPassword = body.password?.trim() || generateDriverPassword();
      const passwordError = validatePassword(plainPassword);
      if (passwordError) {
        return NextResponse.json({ error: passwordError }, { status: 400 });
      }
      const account = await adminResetPassword(body.id, plainPassword);
      return NextResponse.json({
        account: serializeAccount(account),
        plainPassword,
      });
    }

    if (typeof body.isActive !== 'boolean') {
      return NextResponse.json({ error: 'id ve isActive veya password gerekli' }, { status: 400 });
    }
    const account = await setDriverActive(body.id, body.isActive);
    return NextResponse.json({
      account: serializeAccount(account),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Güncellenemedi';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  if (!isAdminAuthed()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { id?: string };
    if (!body.id?.trim()) {
      return NextResponse.json({ error: 'id gerekli' }, { status: 400 });
    }
    await removeDriverAccount(body.id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Silinemedi';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
