import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  getAdminConfigStatus,
  verifyAdminPassword,
} from '@/lib/adminAuth';

export async function POST(req: NextRequest) {
  const status = getAdminConfigStatus();
  if (!status.isReady) {
    return NextResponse.json(
      { error: `ยังตั้งค่า ENV ไม่ครบ: ${status.missing.join(', ')}` },
      { status: 500 }
    );
  }

  try {
    const body = await req.json();
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!verifyAdminPassword(password)) {
      return NextResponse.json(
        { error: 'รหัสผ่านหลังบ้านไม่ถูกต้อง' },
        { status: 401 }
      );
    }

    const token = createAdminSessionToken();
    if (!token) {
      return NextResponse.json(
        { error: 'ไม่สามารถสร้าง Session Token ได้' },
        { status: 500 }
      );
    }

    const res = NextResponse.json({ ok: true });
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 12,
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: 'รูปแบบข้อมูลที่ส่งมาไม่ถูกต้อง' },
      { status: 400 }
    );
  }
}
