/**
 * ตัวช่วยจัดการ URL รูปภาพสินค้าสำหรับสถาปัตยกรรม Hybrid (Vercel + thaimediacdn.com)
 * - หากในฐานข้อมูล Supabase เก็บแบบ Relative Path เช่น "conlock/cl-x20.webp"
 *   ระบบจะประกอบ URL ให้ชี้ไปที่ https://thaimediacdn.com/doorlock/conlock/cl-x20.webp อัตโนมัติ
 * - หากเก็บเป็น Full URL (เช่น https://...) จะส่งคืนค่านั้นทันที
 */
const DEFAULT_MEDIA_BASE_URL = 'https://thaimediacdn.com/doorlock';

export function resolveMediaUrl(pathOrUrl: string | null | undefined): string | null {
  if (!pathOrUrl) return null;

  const trimmed = pathOrUrl.trim();
  if (!trimmed) return null;

  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/')
  ) {
    return trimmed;
  }

  const baseUrl = (
    process.env.NEXT_PUBLIC_MEDIA_BASE_URL || DEFAULT_MEDIA_BASE_URL
  ).replace(/\/+$/, '');

  const cleanPath = trimmed.replace(/^\/+/, '');
  return `${baseUrl}/${cleanPath}`;
}
