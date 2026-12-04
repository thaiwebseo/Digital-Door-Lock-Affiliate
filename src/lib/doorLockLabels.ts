import { DoorTypeOption, UnlockMethodOption } from '@/types/database';

export const UNLOCK_METHOD_LABELS: Record<UnlockMethodOption, string> = {
  '3d_face': 'สแกนใบหน้า (Face Scan)',
  palm_vein: 'สแกนเส้นเลือดฝ่ามือ',
  fingerprint: 'ลายนิ้วมือ (Fingerprint)',
  keycard: 'คีย์การ์ด (Keycard)',
  passcode: 'รหัสผ่าน (Passcode)',
  otp_remote: 'รหัสชั่วคราว OTP',
  mechanical_key: 'กุญแจ Master Key',
  nfc_tag: 'NFC Tag',
  airtag: 'AirTag',
  app: 'ปลดล็อคผ่านแอปมือถือ',
  wifi_gateway: 'ปลดล็อคทางไกล Wi-Fi (ต้องเพิ่ม Gateway)',
  google_home: 'Google Home',
  amazon_alexa: 'Amazon Alexa',
  voice_assistant: 'สั่งงานด้วยเสียง (Alexa / Google Home)',
  apple_watch: 'Apple Watch',
};

export const DOOR_TYPE_LABELS: Record<DoorTypeOption, string> = {
  wooden: 'บานเปิดทุกประเภท (ไม้ / อะลูมิเนียม / เหล็ก / สแตนเลส / UPVC)',
  sliding: 'ประตูบานเลื่อน / กรอบแคบ',
  sliding_double: 'บานเลื่อนคู่ (ชนกลาง)',
  sliding_single: 'บานเลื่อนเดี่ยว (ชนริม)',
  swing: 'ประตูบานสวิง',
  glass: 'ประตูกระจกบานเปลือย',
  outdoor: 'ภายนอกกันน้ำ/กันละอองฝน',
};

export const DOOR_TYPE_SHORT_LABELS: Record<DoorTypeOption, string> = {
  wooden: 'บานเปิด (ไม้/UPVC/เหล็ก)',
  sliding: 'บานเลื่อน (ทั่วไป)',
  sliding_double: 'บานเลื่อนคู่ (ชนกลาง)',
  sliding_single: 'บานเลื่อนเดี่ยว (ชนริม)',
  swing: 'บานสวิง',
  glass: 'กระจกเปลือย',
  outdoor: 'ภายนอก',
};

/**
 * ตรวจสอบว่าสินค้ารองรับประเภทประตูที่ต้องการหรือไม่
 * โดย 'sliding' จะครอบคลุมทั้ง sliding, sliding_double และ sliding_single
 */
export function productMatchesDoorType(
  productDoorTypes: DoorTypeOption[] | null | undefined,
  target: DoorTypeOption
): boolean {
  if (!productDoorTypes || productDoorTypes.length === 0) return false;
  if (target === 'sliding') {
    return (
      productDoorTypes.includes('sliding') ||
      productDoorTypes.includes('sliding_double') ||
      productDoorTypes.includes('sliding_single')
    );
  }
  return productDoorTypes.includes(target);
}

/**
 * Deterministic Lab Benchmark Score (out of 10) per product slug for display consistency.
 */
export function getLabScore(slug: string): number {
  const scores: Record<string, number> = {
    'philips-ddl702e': 9.6,
    'aqara-d100-zigbee': 9.4,
    'yale-ydm7116a': 9.2,
    'lockin-s30-pro': 9.0,
    'hafele-el9000': 9.1,
    'kaadas-r7-2-sliding': 8.9,
    'yale-ydg313-glass': 8.8,
    'xiaomi-smart-door-lock-e10': 8.7,
  };
  return scores[slug] ?? 8.8;
}

/**
 * คำนวณค่าเดินทาง/ค่าช่างติดตั้งต่างจังหวัดเพิ่มเติมจากราคาเครื่อง (เช่น +1,000 บาท)
 */
export function getInstallSurcharge(
  priceMin: number,
  priceWithInstall: number | null | undefined
): number | null {
  if (!priceWithInstall || priceWithInstall <= 0) return null;
  const diff = priceWithInstall - priceMin;
  return diff > 0 ? diff : 1000;
}
