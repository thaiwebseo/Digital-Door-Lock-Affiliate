import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

export const ADMIN_COOKIE_NAME = 'doorlock_admin_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 12; // 12 ชั่วโมง

function getAdminSecret(): string | null {
  const secret = process.env.ADMIN_SECRET_PASSWORD?.trim();
  return secret && secret.length >= 4 ? secret : null;
}

function getServiceRoleKey(): string | null {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return key && !key.includes('your-service-role') ? key : null;
}

/**
 * ตรวจสอบว่าระบบหลังบ้านตั้งค่า ENV ครบถ้วนพร้อมใช้งานหรือไม่ (Fail-closed)
 */
export function getAdminConfigStatus(): {
  isReady: boolean;
  missing: string[];
} {
  const missing: string[] = [];

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    missing.push('NEXT_PUBLIC_SUPABASE_URL');
  }
  if (!getServiceRoleKey()) {
    missing.push('SUPABASE_SERVICE_ROLE_KEY');
  }
  if (!getAdminSecret()) {
    missing.push('ADMIN_SECRET_PASSWORD');
  }

  return {
    isReady: missing.length === 0,
    missing,
  };
}

/**
 * ตรวจสอบรหัสผ่านหลังบ้านด้วย timingSafeEqual ป้องกัน Timing Attack
 */
export function verifyAdminPassword(inputPassword: string): boolean {
  const secret = getAdminSecret();
  if (!secret || !inputPassword) return false;

  const hashA = crypto.createHash('sha256').update(inputPassword).digest();
  const hashB = crypto.createHash('sha256').update(secret).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function signPayload(payloadBase64: string, secret: string): string {
  return crypto
    .createHmac('sha256', secret)
    .update(payloadBase64)
    .digest('base64url');
}

/**
 * สร้าง Token ที่เซ็นด้วย HMAC-SHA256 สำหรับเก็บใน HTTP-only Cookie
 */
export function createAdminSessionToken(): string | null {
  const secret = getAdminSecret();
  if (!secret) return null;

  const exp = Date.now() + SESSION_MAX_AGE_SECONDS * 1000;
  const payload = Buffer.from(JSON.stringify({ role: 'admin', exp })).toString(
    'base64url'
  );
  const signature = signPayload(payload, secret);
  return `${payload}.${signature}`;
}

/**
 * ตรวจสอบความถูกต้องและอายุของ Cookie หลังบ้าน (ใช้เฉพาะฝั่ง Server เท่านั้น)
 */
export async function verifyAdminSessionCookie(): Promise<boolean> {
  const secret = getAdminSecret();
  if (!secret) return false;

  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token || !token.includes('.')) return false;

  const [payload, signature] = token.split('.');
  if (!payload || !signature) return false;

  const expectedSig = signPayload(payload, secret);
  const sigBufA = Buffer.from(signature);
  const sigBufB = Buffer.from(expectedSig);

  if (sigBufA.length !== sigBufB.length) return false;
  if (!crypto.timingSafeEqual(sigBufA, sigBufB)) return false;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return parsed?.role === 'admin' && typeof parsed?.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

/**
 * สร้าง Supabase Client สิทธิ์ Admin (Service Role) สำหรับเขียน/แก้ไขข้อมูลในฐานข้อมูล
 * ห้าม Export หรือเรียกใช้ใน Client Component เด็ดขาด
 */
export function getSupabaseAdminClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = getServiceRoleKey();
  if (!url || !serviceKey) return null;

  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
