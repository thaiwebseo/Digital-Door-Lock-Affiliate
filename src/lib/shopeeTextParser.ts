import type {
  DoorTypeOption,
  LockStyleOption,
  ProductCategory,
  UnlockMethodOption,
} from '@/types/database';

export interface ParsedShopeeSpecs {
  model_name?: string;
  product_category?: ProductCategory;
  lock_style?: LockStyleOption;
  price_min?: number;
  price_with_install?: number | null;
  door_types: DoorTypeOption[];
  min_door_thickness_mm?: number;
  min_stile_width_mm?: number;
  unlock_methods: UnlockMethodOption[];
  battery_type?: string;
  has_shopee_install?: boolean;
  promo_badge?: string;
  pros: string[];
  cons_from_reviews: string[];
  /** Human-readable debug summary of what was matched */
  detected_notes?: string[];
}

const NEGATION_PATTERN =
  /(?:ไม่รองรับ|ไม่สามารถ|ไม่เหมาะ(?:กับ|สำหรับ)?|ห้าม(?:ใช้|ติด|ติดตั้ง)|ไม่กันน้ำ|ไม่แนะนำ|ใช้ไม่ได้|not\s+(?:suitable|compatible|supported|waterproof))/i;

const SPAM_OR_NOISE_LINE =
  /(?:กดติดตาม|โค้ดส่วนลด|คูปอง|ส่งด่วน|ส่งไว|จัดส่งภายใน|ออกใบกำกับภาษี|สอบถามเพิ่มเติม|แชทหาแอดมิน|ทักแชท|ยินดีให้บริการ|ขอบคุณลูกค้า|ราคาโปรโมชั่น|สั่งซื้อได้เลย|รับประกันของแท้\s*100%|ของแท้\s*100%|shopee\s*mall|flash\s*sale|---)/i;

function normalizeSpaces(str: string): string {
  return str.replace(/\u200B/g, '').replace(/[ \t]+/g, ' ').trim();
}

function cleanBulletLine(line: string): string {
  return normalizeSpaces(
    line
      .replace(/^[\s•●▪▫▸►◆◇★☆✓✔✅☑🔹🔸📌✨🔥👉➡️\-–—*]+/, '')
      .replace(/^\d+[.)]\s*/, '')
  );
}

/**
 * ตรวจสอบว่ามี keyword อยู่ในบรรทัดที่ "ไม่ได้ถูกปฏิเสธ" (เช่น ไม่ใช่ "ห้ามใช้กับบานเลื่อน")
 */
function hasPositiveMention(lines: string[], patterns: RegExp[]): boolean {
  for (const line of lines) {
    const lowerLine = line.toLowerCase();
    if (!patterns.some((re) => re.test(lowerLine))) continue;

    let negated = false;
    for (const re of patterns) {
      const m = lowerLine.match(re);
      if (!m || m.index === undefined) continue;
      const before = lowerLine.slice(Math.max(0, m.index - 24), m.index);
      const after = lowerLine.slice(
        m.index + m[0].length,
        Math.min(lowerLine.length, m.index + m[0].length + 14)
      );
      const negatedBefore =
        NEGATION_PATTERN.test(before) && !/[(\[,/]/.test(before.slice(-8));
      const negatedAfter = /^\s*(?:ไม่ได้|ไม่รองรับ|ไม่มีในชุด|ไม่รวมในชุด)/.test(after);
      if (negatedBefore || negatedAfter) {
        negated = true;
      } else {
        negated = false;
        break;
      }
    }
    if (!negated) return true;
  }
  return false;
}

/**
 * แกะสเปกสินค้าอัตโนมัติแบบอ้างอิงข้อมูลจริงในข้อความ (Evidence-Based)
 * รองรับทั้ง Conlock, Yale, Kadonio, Philips, Aqara และข้อความภาษาไทย/อังกฤษทั่วไป
 * ไม่เติมข้อความมโนข้ามแบรนด์ (เช่น ไม่ใส่ "กทม.ฟรีติดตั้ง/On-site 2 ปี" หากข้อความไม่ได้ระบุจริง)
 */
export function parseShopeeDescription(rawText: string): ParsedShopeeSpecs {
  const text = rawText.replace(/\r\n/g, '\n').trim();
  const lower = text.toLowerCase();
  const lines = text
    .split('\n')
    .map((l) => normalizeSpaces(l))
    .filter(Boolean);

  const detectedNotes: string[] = [];

  // 1. แกะชื่อรุ่น (จาก "• รุ่นสินค้า : XXX" หรือบรรทัดชื่อรุ่น)
  let model_name: string | undefined;
  const modelMatch = text.match(/(?:รุ่นสินค้า|ชื่อรุ่น|model(?:\s*name)?)\s*[:：]\s*([^\n]+)/i);
  if (modelMatch?.[1]) {
    const candidate = normalizeSpaces(modelMatch[1]);
    if (candidate.length >= 2 && candidate.length <= 160) {
      model_name = candidate;
    }
  }

  // 2. ตรวจสอบประเภทสินค้า (กลอนประตู vs อุปกรณ์เสริม/ตู้เซฟ/แม่กุญแจ)
  const firstTwoLines = lines.slice(0, 2).join(' ').toLowerCase();
  const titleCheckText = `${(model_name || '').toLowerCase()} ${firstTwoLines}`;

  const accessoryTitleKeywords = [
    'ตู้เซฟ',
    'แม่กุญแจ',
    'padlock',
    'ล็อคกระเป๋า',
    'gateway',
    'เกตเวย์',
    'connect plus',
    'hub2',
    'wi-fi bridge',
    'wifi bridge',
    'bluetooth pack',
    'โมดูลบลูทูธ',
    'คีย์การ์ด',
    'keycard',
    'บัตร ic',
    'อะไหล่บัตร',
    'rfid access card',
    'รีโมทคอนโทรล',
    'door sensor',
    'เซนเซอร์ประตู',
  ];

  const looksLikeAccessoryTitle = accessoryTitleKeywords.some((kw) =>
    titleCheckText.includes(kw)
  );
  const hasDoorLockSignals =
    /(?:ความหนาประตู|ความกว้างหน้าเฟรม|ขอบบังใบ|รองรับประตูประเภท|บานเลื่อน|บานเปิด|บานสวิง|door\s*thickness|stile\s*width|mortise|rim\s*lock|deadbolt|push[\s-]?pull|ติดตั้งแทนลูกบิด)/i.test(
      text
    );
  const explicitlyDoorLockTitle =
    /(?:กลอนประตู|digital\s*door\s*lock|สมาร์ทล็อค|ดิจิตอลล็อค)/i.test(titleCheckText) &&
    !looksLikeAccessoryTitle;

  let product_category: ProductCategory = 'lock';
  if (looksLikeAccessoryTitle && !hasDoorLockSignals && !explicitlyDoorLockTitle) {
    product_category = 'accessory';
  }

  // 3. แกะราคา (เฉพาะจากบรรทัดราคาที่มีสัญลักษณ์ ฿ เท่านั้น และไม่มโน +1000 เอง)
  let price_min: number | undefined;
  let price_with_install: number | null | undefined;
  const priceLine = lines.find((l) => /^ราคา\s*[:：]|฿\s*[\d,]+/.test(l)) || text.slice(0, 600);
  const priceRangeMatch = priceLine.match(/฿\s*([\d,]+)\s*[-–~]\s*฿\s*([\d,]+)/);
  if (priceRangeMatch) {
    const low = Number(priceRangeMatch[1].replace(/,/g, ''));
    const high = Number(priceRangeMatch[2].replace(/,/g, ''));
    if (Number.isFinite(low) && low > 0) price_min = low;
    if (Number.isFinite(high) && high > low) price_with_install = high;
  } else {
    const singlePriceMatch = priceLine.match(/฿\s*([\d,]+)/);
    if (singlePriceMatch) {
      const val = Number(singlePriceMatch[1].replace(/,/g, ''));
      if (Number.isFinite(val) && val > 0) price_min = val;
    }
  }

  // 4. แกะประเภทประตูที่รองรับ (รองรับไทย + อังกฤษ พร้อมตรวจคำปฏิเสธรายบรรทัด)
  const doorTypesSet = new Set<DoorTypeOption>();
  if (product_category === 'lock') {
    if (
      hasPositiveMention(lines, [
        /บานเปิด/,
        /ประตูไม้/,
        /ไม้จริง|ไม้อัด|hdf/,
        /ประตูคอนโด/,
        /wooden\s*door|wood\s*door/,
        /steel\s*door|ประตูเหล็ก/,
        /upvc|ประตู\s*pvc/,
        /อลูมิเนียม\/ไม้/,
      ])
    ) {
      doorTypesSet.add('wooden');
    }

    if (hasPositiveMention(lines, [/บานสวิง/, /swing\s*door/])) {
      doorTypesSet.add('swing');
    }

    const hasDoubleSliding = hasPositiveMention(lines, [
      /บานเลื่อนคู่/,
      /ชนกลาง/,
      /double\s*sliding/,
    ]);
    const hasSingleSliding = hasPositiveMention(lines, [
      /บานเลื่อนเดี่ยว/,
      /ชนริม/,
      /single\s*sliding/,
    ]);

    if (hasDoubleSliding) doorTypesSet.add('sliding_double');
    if (hasSingleSliding) doorTypesSet.add('sliding_single');
    if (
      !hasDoubleSliding &&
      !hasSingleSliding &&
      hasPositiveMention(lines, [/บานเลื่อน/, /ประตูเลื่อน/, /sliding\s*door/])
    ) {
      doorTypesSet.add('sliding');
    }

    if (
      hasPositiveMention(lines, [
        /กระจกบานเปลือย/,
        /กระจกหนีบ/,
        /frameless\s*glass/,
        /ประตูกระจก(?:ไร้กรอบ|เปลือย)/,
      ])
    ) {
      doorTypesSet.add('glass');
    }

    const ipMatch = text.match(/\bIP\s*([56]\d)\b/i);
    const ipNumber = ipMatch ? Number(ipMatch[1]) : null;
    const hasWaterproofClaim =
      (ipNumber !== null && ipNumber >= 54) ||
      hasPositiveMention(lines, [
        /กันน้ำระดับ/,
        /กันน้ำกันฝุ่น|กันน้ํากันฝุ่น/,
        /กันน้ำ(?:ภายนอก|ฝน)/,
        /waterproof|weatherproof/,
      ]);

    if (hasWaterproofClaim && !/ไม่กันน้ำ|ใช้งานในร่มเท่านั้น|indoor\s*only/i.test(text)) {
      doorTypesSet.add('outdoor');
    }
  }

  // 5. แกะความหนาประตู & ความกว้างหน้าเฟรม/ขอบบังใบ (ตรวจสอบช่วงตัวเลขที่สมเหตุสมผล)
  let min_door_thickness_mm: number | undefined;
  let thicknessRangeLabel: string | null = null;
  for (const line of lines) {
    const m = line.match(
      /(?:ความหนา(?:ของ)?(?:บาน)?ประตู|ความหนาประตู|ความหนาของบาน|ประตูหนา|door\s*thickness)[^0-9\n]{0,28}(\d+(?:\.\d+)?)(?:\s*(?:[-–~]|ถึง|to)\s*(\d+(?:\.\d+)?))?\s*(cm|ซม\.?|mm|มม\.?)/i
    );
    if (!m) continue;
    const minVal = parseFloat(m[1]);
    const maxVal = m[2] ? parseFloat(m[2]) : null;
    const unit = m[3].toLowerCase();
    const isCm = unit.includes('c') || unit.includes('ซ');
    const mm = isCm ? Math.round(minVal * 10) : Math.round(minVal);
    if (mm >= 8 && mm <= 120) {
      min_door_thickness_mm = mm;
      const maxMm = maxVal ? (isCm ? Math.round(maxVal * 10) : Math.round(maxVal)) : null;
      thicknessRangeLabel = maxMm && maxMm >= mm ? `${mm}–${maxMm} มม.` : `≥ ${mm} มม.`;
      break;
    }
  }

  let min_stile_width_mm: number | undefined;
  for (const line of lines) {
    const m = line.match(
      /(?:ความกว้างหน้าเฟรม|หน้าเฟรม|ความกว้างขอบประตู|ระยะขอบประตู|ขอบบังใบ|ขอบประตู|stile\s*width|frame\s*width|backset)[^0-9\n]{0,28}(\d+(?:\.\d+)?)(?:\s*(?:[-–~]|ถึง|to)\s*(\d+(?:\.\d+)?))?\s*(cm|ซม\.?|mm|มม\.?)/i
    );
    if (!m) continue;
    const val = parseFloat(m[1]);
    const unit = m[3].toLowerCase();
    const isCm = unit.includes('c') || unit.includes('ซ');
    const mm = isCm ? Math.round(val * 10) : Math.round(val);
    if (mm >= 25 && mm <= 200) {
      min_stile_width_mm = mm;
      break;
    }
  }

  // 6. แกะรูปทรงกลอน (Lock Style) — เฉพาะเมื่อมีหลักฐานชัดเจน
  let lock_style: LockStyleOption | undefined;
  if (product_category === 'lock') {
    if (
      /กระจกบานเปลือย|frameless\s*glass|glass\s*clamp|หนีบกระจก/i.test(text)
    ) {
      lock_style = 'glass_clamp';
    } else if (
      /rim\s*lock|rimlock|ตัวติดเสริม|ติดเสริมแนวตั้ง|ติดตั้งแบบเสริม|deadbolt|ล็อคลิ้นตาย/i.test(
        text
      )
    ) {
      lock_style = 'rim_lock';
    } else if (
      /แทนลูกบิด|ลูกบิดประตู|ล็อคลูกบิด|knob\s*lock/i.test(text)
    ) {
      lock_style = 'knob_replacement';
    } else if (
      (doorTypesSet.has('sliding') ||
        doorTypesSet.has('sliding_double') ||
        doorTypesSet.has('sliding_single')) &&
      (/กรอบแคบ|narrow|มุ้งลวด|slim|บานเลื่อน|sliding/i.test(text) ||
        (min_stile_width_mm !== undefined && min_stile_width_mm <= 65))
    ) {
      lock_style = 'sliding_narrow';
    } else if (
      /push[\s-]?pull|พุช[\s-]?พูล|มือจับยาว|full\s*auto|สแกนใบหน้า|luna\s*pro|luna\s*elite|kyra\s*pro|xercon/i.test(
        text
      )
    ) {
      lock_style = 'push_pull';
    } else if (/ก้านโยก|lever\s*handle|มือจับก้านโยก/i.test(text)) {
      lock_style = 'lever_handle';
    }
  }

  // 7. แกะฟังก์ชันปลดล็อคทั้งหมด (เข้มงวดขึ้นมาก ลด False Positive)
  const unlockSet = new Set<UnlockMethodOption>();

  // 7.1 3D Face — ต้องมีคำว่าใบหน้า/face ไม่ใช่แค่คำว่า "3D" ลอยๆ
  if (
    hasPositiveMention(lines, [
      /สแกนใบหน้า|สแกนหน้า|สแกนลายใบหน้า|จดจำใบหน้า|face\s*(?:id|scan|recognition|unlock)|3d\s*face/,
    ])
  ) {
    unlockSet.add('3d_face');
  }

  // 7.2 Palm Vein
  if (hasPositiveMention(lines, [/สแกนฝ่ามือ|สแกนเส้นเลือดฝ่ามือ|palm\s*(?:vein|scan|recognition)/])) {
    unlockSet.add('palm_vein');
  }

  // 7.3 Fingerprint
  if (
    hasPositiveMention(lines, [
      /สแกนลายนิ้วมือ|ลายนิ้วมือ|สแกนนิ้ว|fingerprint/,
    ])
  ) {
    unlockSet.add('fingerprint');
  }

  // 7.4 Keycard / IC Card / RFID
  if (
    hasPositiveMention(lines, [
      /คีย์การ์ด|key\s*card|keycard|บัตร\s*ic|การ์ด\s*ic|ic\s*การ์ด|ic\s*card|rfid|mifare/,
    ])
  ) {
    unlockSet.add('keycard');
  }

  // 7.5 Passcode / PIN
  if (
    hasPositiveMention(lines, [
      /รหัสผ่าน|กดรหัส|รหัสตัวเลข|pin\s*code|passcode|password|\bpin\b/,
    ])
  ) {
    unlockSet.add('passcode');
  }

  // 7.6 Mechanical Key — ไม่จับคำว่า "ตลับกุญแจ" หรือ "ไม่ต้องพกกุญแจ"
  if (
    hasPositiveMention(lines, [
      /master\s*key|mechanical\s*key|physical\s*key|emergency\s*key|override\s*key/,
      /กุญแจสำรอง|กุญแจฉุกเฉิน|กุญแจกลไก|กุญแจไข|ลูกกุญแจ|ดอกกุญแจ/,
      /(?:\/|,|\+|\s)กุญแจ(?:\s|\/|,|\)|$)/,
    ])
  ) {
    unlockSet.add('mechanical_key');
  }

  // 7.7 NFC / AirTag / Apple Watch / Apple Home Key
  if (hasPositiveMention(lines, [/nfc\s*tag|\bnfc\b|apple\s*home\s*key/])) {
    unlockSet.add('nfc_tag');
  }
  if (hasPositiveMention(lines, [/airtag/])) {
    unlockSet.add('airtag');
  }
  if (hasPositiveMention(lines, [/apple\s*watch|apple\s*home\s*key/])) {
    unlockSet.add('apple_watch');
  }

  // 7.8 Mobile App (TTLock, Tuya, Smart Life, Yale Home, Apple Home, แอปมือถือ)
  if (
    hasPositiveMention(lines, [
      /ttlock|tuya|smart\s*life|yale\s*home|yale\s*access|apple\s*home|aqara\s*home|mi\s*home|easykey/,
      /ผ่านแอ[ปพ]|แอ[ปพ]มือถือ|แอ[ปพ]พลิเคชัน|mobile\s*app|smartphone\s*app|bluetooth\s*app/,
    ])
  ) {
    unlockSet.add('app');
  }

  // 7.9 Wi-Fi Gateway / Bridge
  if (
    hasPositiveMention(lines, [
      /gateway|เกตเวย์|wi[\s-]?fi\s*bridge|yale\s*connect|ปลดล็อคทางไกล.*wi[\s-]?fi/,
    ])
  ) {
    unlockSet.add('wifi_gateway');
  }

  // 7.10 OTP / One-time PIN
  if (
    hasPositiveMention(lines, [
      /\botp\b|one[\s-]?time\s*(?:pin|code|password)|รหัสชั่วคราว|รหัสใช้ครั้งเดียว/,
    ])
  ) {
    unlockSet.add('otp_remote');
  }

  // 7.11 Smart Home Voice Assistants
  if (hasPositiveMention(lines, [/google\s*home|google\s*assistant/])) {
    unlockSet.add('google_home');
  }
  if (hasPositiveMention(lines, [/amazon\s*alexa|\balexa\b/])) {
    unlockSet.add('amazon_alexa');
  }
  if (hasPositiveMention(lines, [/สั่งงานด้วยเสียง|voice\s*(?:control|assistant)|\bsiri\b/])) {
    unlockSet.add('voice_assistant');
  }

  // 8. แกะระบบพลังงาน & พอร์ตไฟฉุกเฉิน (รองรับทั้ง AA, AAA, Lithium mAh, 9V, USB-C, Micro USB)
  let battery_type: string | undefined;
  const emergencyPort = /type[\s-]?c|usb[\s-]?c/i.test(text)
    ? 'USB Type-C'
    : /micro[\s-]?usb/i.test(text)
      ? 'Micro USB'
      : /\b9\s*v\b|ถ่าน\s*9v/i.test(text)
        ? 'ขั้วถ่านฉุกเฉิน 9V'
        : null;

  const explicitBatteryLine = text.match(
    /(?:พลังงาน|แหล่งพลังงาน|แบตเตอรี่|power\s*supply|battery)\s*[:：]\s*([^\n]+)/i
  );
  const lithiumMahMatch = text.match(/(?:แบตเตอรี่ลิเธียม|lithium|li-ion)[^\n]{0,30}?(\d{3,5}\s*mah)/i);
  const aaCountMatch = text.match(
    /(?:ถ่าน(?:อัลคาไลน์)?\s*aa\s*(?:จำนวน\s*)?(\d+)|(\d+)\s*[x×]\s*aa\b|aa\s*(?:alkaline)?\s*(?:x\s*)?(\d+)\s*(?:ก้อน|pcs|batteries)?)/i
  );
  const aaaCountMatch = text.match(
    /(?:ถ่าน(?:อัลคาไลน์)?\s*aaa\s*(?:จำนวน\s*)?(\d+)|(\d+)\s*[x×]\s*aaa\b)/i
  );

  if (lithiumMahMatch) {
    battery_type = `แบตเตอรี่ลิเธียมชาร์จได้ ${lithiumMahMatch[1].replace(/\s+/g, '')}`;
  } else if (aaCountMatch) {
    const count = aaCountMatch[1] || aaCountMatch[2] || aaCountMatch[3];
    battery_type = `ถ่านอัลคาไลน์ AA ${count} ก้อน`;
  } else if (aaaCountMatch) {
    const count = aaaCountMatch[1] || aaaCountMatch[2];
    battery_type = `ถ่านอัลคาไลน์ AAA ${count} ก้อน`;
  } else if (/แบตเตอรี่ลิเธียม|lithium|ชาร์จไฟซ้ำได้|rechargeable/i.test(text)) {
    battery_type = 'แบตเตอรี่ลิเธียม ชาร์จไฟซ้ำได้';
  } else if (explicitBatteryLine?.[1]) {
    const cleaned = normalizeSpaces(explicitBatteryLine[1]).slice(0, 80);
    if (cleaned.length >= 3) battery_type = cleaned;
  }

  if (battery_type && emergencyPort && !battery_type.toLowerCase().includes(emergencyPort.toLowerCase().slice(0, 4))) {
    battery_type = `${battery_type} + ${emergencyPort}`;
  }

  // 9. บริการติดตั้ง (ไม่มโน +1,000 เองถ้าข้อความไม่ได้ระบุราคาติดตั้ง)
  const hasInstallService =
    hasPositiveMention(lines, [
      /บริการติดตั้ง|ติดตั้งฟรี|พร้อมติดตั้ง|ติดตั้ง\s*กทม|on[\s-]?site\s*service|ฟรีค่าติดตั้ง/,
    ]) && !/ไม่รวมติดตั้งเท่านั้น|ไม่มีบริการติดตั้ง/i.test(text);
  const has_shopee_install = hasInstallService ? true : undefined;

  // 10. ป้ายโปรโมชั่น (สร้างเฉพาะจากข้อเท็จจริงที่พบจริงในข้อความ)
  const ipMatch = text.match(/\bIP\s*(\d{2})\b/i);
  const ipRating = ipMatch ? `IP${ipMatch[1]}` : null;
  const promoParts: string[] = [];
  if (unlockSet.has('apple_watch') && /apple\s*home\s*key/i.test(text)) {
    promoParts.push('Apple Home Key');
  }
  if (unlockSet.has('3d_face')) promoParts.push('สแกนใบหน้า 3D');
  if (unlockSet.has('palm_vein')) promoParts.push('สแกนฝ่ามือ');
  if (ipRating && doorTypesSet.has('outdoor')) promoParts.push(`กันน้ำ ${ipRating}`);
  if (/\bvdo\b|video\s*call|ตาแมวดิจิตอล|กล้องตาแมว/i.test(text)) promoParts.push('VDO / ตาแมว');
  if (/ติดตั้ง\s*กทม[^\n]*ฟรี|ฟรีค่าติดตั้ง/i.test(text)) promoParts.push('ติดตั้งฟรี กทม.');
  const promo_badge = promoParts.slice(0, 3).join(' • ') || undefined;

  // 11. แกะจุดเด่น (Pros) จากเนื้อหาจริงในคำอธิบายสินค้า (ไม่มโนประโยคข้ามแบรนด์)
  const prosSet = new Set<string>();
  const consSet = new Set<string>();

  // 11.1 สเปกสำคัญที่ตรวจพบจริง
  if (unlockSet.size >= 3) {
    const labelsMap: Partial<Record<UnlockMethodOption, string>> = {
      '3d_face': 'สแกนใบหน้า 3D',
      palm_vein: 'สแกนฝ่ามือ',
      fingerprint: 'ลายนิ้วมือ',
      keycard: 'คีย์การ์ด/IC',
      passcode: 'รหัสผ่าน',
      app: 'แอปมือถือ',
      apple_watch: 'Apple Home Key/Watch',
      mechanical_key: 'กุญแจสำรอง',
      otp_remote: 'รหัสชั่วคราว OTP',
    };
    const methodNames = Array.from(unlockSet)
      .map((u) => labelsMap[u])
      .filter(Boolean)
      .slice(0, 6);
    if (methodNames.length >= 3) {
      prosSet.add(`รองรับการปลดล็อค ${unlockSet.size} รูปแบบ (${methodNames.join(', ')})`);
    }
  }
  if (ipRating && doorTypesSet.has('outdoor')) {
    prosSet.add(`มาตรฐานกันน้ำกันฝุ่นระดับ ${ipRating}`);
  }
  if (/apple\s*home\s*key/i.test(text)) {
    prosSet.add('รองรับ Apple Home Key แตะปลดล็อคผ่าน iPhone และ Apple Watch ได้ทันที');
  }
  if (/yale\s*home|yale\s*access/i.test(text)) {
    prosSet.add('รองรับการจัดการและดูประวัติเข้า-ออกผ่านแอป Yale Home');
  } else if (/\btuya\b/i.test(text)) {
    prosSet.add('รองรับแอป Tuya Smart สำหรับจัดการผู้ใช้และดูประวัติการปลดล็อค');
  } else if (/ttlock/i.test(text)) {
    prosSet.add('รองรับแอป TTLock สร้างรหัสชั่วคราวและแชร์สิทธิ์เข้า-ออกได้สะดวก');
  }
  if (/สแตนเลส\s*(?:เกรด\s*)?304|stainless\s*(?:steel\s*)?304/i.test(text)) {
    prosSet.add('โครงสร้าง/ตลับล็อคใช้วัสดุสแตนเลสเกรด 304 แข็งแรงทนสนิม');
  }
  if (/ล็อคอัตโนมัติ|auto[\s-]?lock/i.test(text)) {
    prosSet.add('มีระบบล็อคอัตโนมัติ (Auto Lock) ทันทีเมื่อปิดประตู');
  }
  if (/รหัสหลอก|fake\s*pin|anti[\s-]?peep|ป้องกันการแอบดูรหัส/i.test(text)) {
    prosSet.add('มีระบบรหัสผ่านหลอก (Anti-Peep / Fake PIN) ป้องกันการแอบดูรหัส');
  }
  if (/สัญญาณกันขโมย|แจ้งเตือนงัดแงะ|alarm|tamper/i.test(text)) {
    prosSet.add('มีสัญญาณเตือนภัยเมื่อมีการงัดแงะหรือกดรหัสผิดเกินกำหนด');
  }

  // 11.2 ดึง bullet จุดเด่นจริงจากข้อความ Shopee (ถ้ายังได้น้อยกว่า 5 ข้อ)
  for (const rawLine of lines) {
    if (prosSet.size >= 5) break;
    if (SPAM_OR_NOISE_LINE.test(rawLine)) continue;
    if (/^(?:รุ่นสินค้า|ราคา|ข้อมูลจำเพาะ|รายละเอียดสินค้า|แบรนด์|การรับประกัน)\s*[:：]?$/i.test(rawLine)) {
      continue;
    }
    const cleaned = cleanBulletLine(rawLine);
    if (cleaned.length < 18 || cleaned.length > 140) continue;
    // บรรทัดที่เป็นข้อควรระวังให้ส่งไป cons แทน
    if (
      /^(?:หมายเหตุ|ข้อควรระวัง|คำเตือน|เงื่อนไข)|ไม่รองรับ|ไม่เหมาะ|ห้ามใช้|ไม่กันน้ำ|ต้องซื้อเพิ่ม|ไม่มีในชุด|แยกจำหน่าย/i.test(
        cleaned
      )
    ) {
      if (consSet.size < 4) consSet.add(cleaned);
      continue;
    }
    if (
      /(?:รองรับ|ระบบ|ฟังก์ชัน|บันทึก|สแกน|กันน้ำ|แจ้งเตือน|ล็อคอัตโนมัติ|วัสดุ|รับประกัน|แบตเตอรี่)/i.test(
        cleaned
      ) &&
      !/^รุ่นสินค้า\s*[:：]|^ราคา\s*[:：]/i.test(cleaned)
    ) {
      const normalized = cleaned.toLowerCase();
      const alreadyCovered = Array.from(prosSet).some((existing) => {
        const ex = existing.toLowerCase();
        return ex.includes(normalized) || normalized.includes(ex);
      });
      if (!alreadyCovered) {
        prosSet.add(cleaned);
      }
    }
  }

  // 12. แกะข้อควรระวัง / เงื่อนไขหน้างาน (Cons / Notes) จากข้อเท็จจริงในข้อความเท่านั้น
  if (min_door_thickness_mm && min_stile_width_mm) {
    consSet.add(
      `เช็กขนาดประตูก่อนสั่งซื้อ: ความหนาประตู ${thicknessRangeLabel || `≥ ${min_door_thickness_mm} มม.`} และขอบบังใบ/หน้าเฟรม ≥ ${min_stile_width_mm} มม.`
    );
  } else if (min_door_thickness_mm) {
    consSet.add(
      `รองรับความหนาบานประตู ${thicknessRangeLabel || `≥ ${min_door_thickness_mm} มม.`} กรุณาวัดสันบานก่อนสั่งซื้อ`
    );
  } else if (min_stile_width_mm) {
    consSet.add(`หน้าเฟรม/ขอบบังใบประตูต้องกว้างอย่างน้อย ${min_stile_width_mm} มม.`);
  }

  for (const rawLine of lines) {
    if (consSet.size >= 4) break;
    if (SPAM_OR_NOISE_LINE.test(rawLine)) continue;
    const cleaned = cleanBulletLine(rawLine);
    if (cleaned.length < 15 || cleaned.length > 160) continue;
    if (
      /ไม่กันน้ำ|ใช้งานในร่มเท่านั้น|indoor\s*only|ต้องซื้อ(?:อุปกรณ์เสริม|เพิ่ม)|แยกจำหน่าย|ไม่มีในชุด|ไม่รวม(?:ติดตั้ง|ค่าติดตั้ง)|ไม่เหมาะกับ|ไม่สามารถติด/i.test(
        cleaned
      )
    ) {
      consSet.add(cleaned);
    }
  }

  // ตรวจเงื่อนไขรับประกันตามจริงที่เขียนไว้ในข้อความ (ไม่เติมประโยคของ Conlock ใส่แบรนด์อื่น)
  const warrantyMatch = text.match(/รับประกัน(?:สินค้า|ศูนย์ไทย)?\s*(\d+\s*ปี[^\n.,;/]{0,35})/i);
  if (warrantyMatch?.[1] && prosSet.size < 6) {
    prosSet.add(`รับประกัน ${normalizeSpaces(warrantyMatch[1])}`);
  }

  if (min_door_thickness_mm) detectedNotes.push(`หนา ≥${min_door_thickness_mm} มม.`);
  if (min_stile_width_mm) detectedNotes.push(`ขอบ ≥${min_stile_width_mm} มม.`);
  if (lock_style) detectedNotes.push(`ทรง: ${lock_style}`);
  if (battery_type) detectedNotes.push(`ไฟ: ${battery_type}`);

  return {
    model_name,
    product_category,
    lock_style,
    price_min,
    price_with_install,
    door_types: Array.from(doorTypesSet),
    min_door_thickness_mm,
    min_stile_width_mm,
    unlock_methods: Array.from(unlockSet),
    battery_type,
    has_shopee_install,
    promo_badge,
    pros: Array.from(prosSet).slice(0, 6),
    cons_from_reviews: Array.from(consSet).slice(0, 4),
    detected_notes: detectedNotes,
  };
}
