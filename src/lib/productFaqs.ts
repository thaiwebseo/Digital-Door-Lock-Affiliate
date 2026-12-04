import { Article, FaqItem, ProductWithBrand } from '@/types/database';
import {
  DOOR_TYPE_LABELS,
  UNLOCK_METHOD_LABELS,
  getInstallSurcharge,
} from '@/lib/doorLockLabels';

export const PRODUCT_CUSTOM_FAQS_SLUG = 'product-custom-faqs';

/** Maps product_id (or slug fallback) -> custom FaqItem[] */
export type ProductCustomFaqsMap = Record<string, FaqItem[]>;

export function sanitizeFaqItems(raw: unknown): FaqItem[] {
  if (!Array.isArray(raw)) return [];
  const out: FaqItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<FaqItem>;
    const question = String(obj.question || '').trim();
    const answer = String(obj.answer || '').trim();
    if (question && answer) {
      out.push({ question, answer });
    }
  }
  return out;
}

export function articleRowToProductCustomFaqs(row: Article | null): ProductCustomFaqsMap {
  if (!row || row.silo !== 'site_settings') return {};
  try {
    const parsed = JSON.parse(row.content_mdx || '{}') as Record<string, unknown>;
    const out: ProductCustomFaqsMap = {};
    for (const [key, val] of Object.entries(parsed)) {
      const cleaned = sanitizeFaqItems(val);
      if (key && cleaned.length > 0) {
        out[key] = cleaned;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function serializeProductCustomFaqsPayload(map: ProductCustomFaqsMap) {
  const cleaned: ProductCustomFaqsMap = {};
  for (const [key, val] of Object.entries(map)) {
    const items = sanitizeFaqItems(val);
    if (key && items.length > 0) {
      cleaned[key] = items;
    }
  }

  return {
    silo: 'site_settings',
    slug: PRODUCT_CUSTOM_FAQS_SLUG,
    title: 'Per-Product Custom FAQs',
    target_keyword: null,
    excerpt: null,
    content_mdx: JSON.stringify(cleaned),
    featured_product_ids: [],
    faqs: [],
    is_indexable: true,
  };
}

/**
 * สร้างชุดคำถามที่พบบ่อย (FAQ) อัตโนมัติจากสเปกจริงของสินค้านั้นๆ
 * แยกชัดเจนระหว่างอุปกรณ์เสริม (ตู้เซฟ/แม่กุญแจ/คีย์การ์ด/Hub) กับกลอนประตูดิจิตอล
 */
export function buildSmartProductFaqs(product: ProductWithBrand): FaqItem[] {
  const name = product.model_name;
  const brandName = product.brand?.name || 'ร้านทางการ';
  const lower = `${product.model_name} ${product.slug}`.toLowerCase();

  // 1) กรณีเป็นอุปกรณ์เสริม / ตู้เซฟ / แม่กุญแจ
  if (product.product_category === 'accessory') {
    if (lower.includes('ตู้เซฟ') || lower.includes('safe')) {
      const unlockText =
        product.unlock_methods && product.unlock_methods.length > 0
          ? product.unlock_methods.map((u) => UNLOCK_METHOD_LABELS[u] || u).join(', ')
          : 'ลายนิ้วมือ รหัสผ่าน และกุญแจสำรอง';
      return [
        {
          question: `${name} รองรับการเปิดใช้งานกี่วิธี?`,
          answer: `รุ่นนี้รองรับการปลดล็อคด้วย ${unlockText} ช่วยให้ใช้งานได้สะดวกทั้งในบ้านและสำนักงานครับ`,
        },
        {
          question: `หากแบตเตอรี่ของ ${name} หมด จะเปิดตู้เซฟได้อย่างไร?`,
          answer: `ระบบพลังงานใช้ ${product.battery_type || 'ถ่านอัลคาไลน์'} โดยทั่วไปตู้เซฟดิจิตอลจะมีช่องเสียบไฟฉุกเฉินภายนอกหรือกุญแจสำรองสำหรับเปิดกรณีแบตหมด แนะนำให้เก็บกุญแจสำรองไว้นอกตู้เซฟเสมอครับ`,
        },
        {
          question: `สั่งซื้อ ${name} จากร้านทางการมีรับประกันหรือไม่?`,
          answer: `${
            product.brand?.warranty_info || `สินค้าแท้จาก ${brandName} บน Shopee`
          } แนะนำตรวจสอบเงื่อนไขรับประกันล่าสุดในหน้าสินค้าก่อนกดสั่งซื้อครับ`,
        },
      ];
    }

    if (lower.includes('แม่กุญแจ') || lower.includes('padlock')) {
      return [
        {
          question: `${name} ใช้ล็อคกับอะไรได้บ้าง?`,
          answer: `เหมาะสำหรับล็อคกระเป๋าเดินทาง ล็อกเกอร์ ตู้เก็บของ ประตูบานเล็ก หรือหูกุญแจทั่วไป โดยไม่ต้องพกลูกกุญแจครับ`,
        },
        {
          question: `ระบบชาร์จไฟและแบตเตอรี่ของ ${name} เป็นแบบไหน?`,
          answer: `รุ่นนี้ใช้ ${product.battery_type || 'แบตเตอรี่ชาร์จ USB ในตัว'} สามารถเสียบสายชาร์จกับ Power Bank หรือหัวชาร์จทั่วไปได้เมื่อแบตอ่อนครับ`,
        },
        {
          question: `สั่งซื้อ ${name} จาก ${brandName} มีรับประกันไหม?`,
          answer: `สินค้าจัดจำหน่ายโดย ${brandName} บน Shopee (${
            product.brand?.warranty_info || 'มีประกันร้านทางการ'
          }) สามารถตรวจสอบรายละเอียดการรับประกันเพิ่มเติมได้จากลิงก์ร้านค้าครับ`,
        },
      ];
    }

    if (
      lower.includes('gateway') ||
      lower.includes('hub') ||
      lower.includes('bridge') ||
      lower.includes('bluetooth')
    ) {
      return [
        {
          question: `${name} ช่วยเพิ่มความสามารถอะไรให้กลอนประตูดิจิตอล?`,
          answer: `ช่วยเชื่อมต่อกลอนประตูดิจิตอลของ ${brandName} เข้ากับอินเทอร์เน็ต/สมาร์ทโฟน เพื่อสั่งปลดล็อคทางไกล ดูประวัติเข้า-ออก และรับแจ้งเตือนแบบเรียลไทม์ผ่านแอปครับ`,
        },
        {
          question: `ใช้ ${name} กับกลอนประตูได้ทุกรุ่นไหม?`,
          answer: `ใช้ได้เฉพาะกลอนประตูของ ${brandName} รุ่นที่รองรับอุปกรณ์เชื่อมต่อนี้เท่านั้น แนะนำทักแชทแจ้งชื่อรุ่นกลอนกับทางร้านก่อนสั่งซื้อเพื่อความชัวร์ครับ`,
        },
        {
          question: `การติดตั้งและการจ่ายไฟของ ${name} ยุ่งยากไหม?`,
          answer: `ใช้งานง่ายมากครับ ใช้พลังงานแบบ ${
            product.battery_type || 'เสียบปลั๊กไฟบ้านหรือติดตั้งในตัวกลอน'
          } และจับคู่ผ่านแอปในมือถือ โดยควรวางให้อยู่ใกล้ตัวกลอนประตูในระยะสัญญาณที่เสถียรครับ`,
        },
      ];
    }

    // คีย์การ์ด / บัตร IC / รีโมท / เซนเซอร์
    return [
      {
        question: `${name} สามารถใช้ร่วมกับกลอนรุ่นไหนได้บ้าง?`,
        answer: `เป็นอุปกรณ์เสริมแท้สำหรับกลอนประตูดิจิตอลของ ${brandName} แนะนำตรวจสอบชื่อรุ่นที่รองรับบนหน้าสินค้าหรือสอบถามร้านค้าก่อนสั่งซื้อ เพื่อให้ความถี่การ์ด/ระบบตรงกับตัวเครื่องครับ`,
      },
      {
        question: `วิธีลงทะเบียนใช้งาน ${name} ยากไหม?`,
        answer: `สามารถเพิ่มสิทธิ์เข้าตัวกลอนได้เองผ่านเมนูตั้งค่าแอดมินที่หน้าเครื่องหรือผ่านแอปมือถือของ ${brandName} โดยใช้เวลาไม่กี่วินาทีครับ`,
      },
      {
        question: `${name} ต้องเปลี่ยนถ่านหรือชาร์จแบตเตอรี่ไหม?`,
        answer: `ข้อมูลพลังงานของรุ่นนี้คือ: ${
          product.battery_type || 'ไม่ต้องใช้แบตเตอรี่'
        } ใช้งานได้ทันทีเมื่อลงทะเบียนกับตัวกลอนครับ`,
      },
    ];
  }

  // 2) กรณีเป็นกลอนประตูดิจิตอล (product_category === 'lock')
  const faqs: FaqItem[] = [];

  // Q1: ความเข้ากันได้กับบานประตู (อ้างอิง door_types, lock_style, ความหนา, ขอบบังใบจริง)
  const doorLabels = (product.door_types || []).map((dt) => DOOR_TYPE_LABELS[dt] || dt);
  const doorSummary =
    doorLabels.length > 0 ? doorLabels.join(', ') : 'บานประตูมาตรฐานทั่วไป';

  let styleAdvice = '';
  if (product.lock_style === 'glass_clamp') {
    styleAdvice =
      ' รุ่นนี้ใช้ระบบหนีบขอบกระจก (ไม่ต้องเจาะกระจก) เหมาะกับกระจกนิรภัยหนา 10–12 มม.';
  } else if (product.lock_style === 'rim_lock') {
    styleAdvice =
      ' รุ่นนี้เป็นแบบติดเสริม (Rim Lock) จึงสามารถติดตั้งเสริมบนบานเดิมได้โดยไม่ต้องรื้อลูกบิดหรือกลอนเดิมออก';
  } else if (product.lock_style === 'knob_replacement') {
    styleAdvice =
      ' รุ่นนี้ออกแบบมาให้ติดตั้งแทนลูกบิดประตูเดิมได้สะดวก ช่วยลดการดัดแปลงบานประตู';
  } else if (product.lock_style === 'sliding_narrow') {
    styleAdvice =
      ' รุ่นนี้ออกแบบสำหรับเฟรมแคบ/บานเลื่อน ควรเช็กช่องว่างรางมุ้งลวดและจุดรับสลักก่อนติดตั้ง';
  } else {
    styleAdvice =
      ' หากมีลูกบิดหรือตลับกุญแจเดิม ควรวัดขนาดรอยเจาะเดิมและส่งรูปประตูให้ช่างของร้านยืนยันก่อนสั่งซื้อ';
  }

  const dimSpec =
    product.min_stile_width_mm > 0
      ? `ความหนาประตูอย่างน้อย ${product.min_door_thickness_mm} มม. และความกว้างหน้าเฟรม/ขอบบังใบอย่างน้อย ${product.min_stile_width_mm} มม.`
      : `ความหนาประตูอย่างน้อย ${product.min_door_thickness_mm} มม.`;

  faqs.push({
    question: `${name} ติดตั้งกับบานประตูแบบไหนได้บ้าง?`,
    answer: `ตามสเปกรุ่นนี้รองรับ ${doorSummary} โดยต้องมี${dimSpec}${styleAdvice}ครับ`,
  });

  // Q2: ระบบปลดล็อค (อ้างอิง unlock_methods จริงของรุ่นนี้)
  const unlockLabels = (product.unlock_methods || []).map(
    (um) => UNLOCK_METHOD_LABELS[um] || um
  );
  if (unlockLabels.length > 0) {
    const gatewayNote = product.unlock_methods?.includes('wifi_gateway')
      ? ' ทั้งนี้การสั่งปลดล็อคทางไกลผ่าน Wi-Fi อาจต้องใช้ร่วมกับอุปกรณ์ Gateway/Bridge เพิ่มเติมตามเงื่อนไขรุ่นครับ'
      : '';
    faqs.push({
      question: `${name} รองรับวิธีปลดล็อคแบบไหนบ้าง?`,
      answer: `รุ่นนี้รองรับการปลดล็อคทั้งหมด ${unlockLabels.length} รูปแบบ ได้แก่ ${unlockLabels.join(', ')}.${gatewayNote}`,
    });
  }

  // Q3: แบตเตอรี่และกรณีแบตหมดฉุกเฉิน (เช็กจาก battery_type และ mechanical_key จริง)
  const hasMechanicalKey = product.unlock_methods?.includes('mechanical_key');
  const keyText = hasMechanicalKey
    ? ' นอกจากนี้ยังมีกุญแจสำรอง (Master Key) สำหรับไขเปิดฉุกเฉิน แนะนำให้เก็บไว้นอกห้องหรือในรถเสมอครับ'
    : ' แนะนำให้เปลี่ยนถ่านทันทีเมื่อเครื่องส่งสัญญาณเตือนแบตเตอรี่อ่อนครับ';

  faqs.push({
    question: `หากแบตเตอรี่ของ ${name} หมดเกลี้ยง จะเข้าห้องได้อย่างไร?`,
    answer: `รุ่นนี้ใช้ระบบพลังงานแบบ ${
      product.battery_type || 'ถ่านอัลคาไลน์ AA'
    } หากแบตหมดสามารถเสียบกระตุ้นไฟผ่านพอร์ตจ่ายไฟฉุกเฉินภายนอกเพื่อปลดล็อคได้ชั่วคราว${keyText}`,
  });

  // Q4: บริการติดตั้งและการรับประกัน (อ้างอิง has_shopee_install, price_with_install, warranty_info จริง)
  const surcharge = getInstallSurcharge(product.price_min, product.price_with_install);
  let installAnswer = '';
  if (product.has_shopee_install) {
    const priceNote =
      product.price_with_install && surcharge
        ? ` (ราคาเริ่มต้น ฿${product.price_min.toLocaleString()} / ตัวเลือกพร้อมช่างติดตั้ง ฿${product.price_with_install.toLocaleString()})`
        : '';
    installAnswer = `รุ่นนี้มีบริการช่างติดตั้งจากร้านทางการ ${brandName} บน Shopee${priceNote} แนะนำเลือกตัวเลือกพร้อมช่างติดตั้งสำหรับงานเจาะบานประตู เพื่อให้ติดตั้งได้แนบสนิทและรับประกันงานติดตั้งตามเงื่อนไขร้าน (${
      product.brand?.warranty_info || 'รับประกันศูนย์ไทย'
    }) ครับ`;
  } else {
    installAnswer = `รุ่นนี้จำหน่ายเป็นราคาเฉพาะตัวเครื่องเริ่มต้น ฿${product.price_min.toLocaleString()} จาก ${brandName} (${
      product.brand?.warranty_info || 'รับประกันตามเงื่อนไขร้านทางการ'
    }) สามารถติดตั้งเองตามคู่มือหรือเรียกช่างติดตั้งในพื้นที่ใกล้บ้านได้เลยครับ`;
  }

  faqs.push({
    question: `${name} มีบริการช่างติดตั้งและรับประกันศูนย์ไทยไหม?`,
    answer: installAnswer,
  });

  return faqs;
}

export function resolveProductFaqs(
  product: ProductWithBrand,
  customFaqs?: FaqItem[] | null
): { faqs: FaqItem[]; isCustom: boolean } {
  const cleaned = sanitizeFaqItems(customFaqs);
  if (cleaned.length > 0) {
    return { faqs: cleaned, isCustom: true };
  }
  return { faqs: buildSmartProductFaqs(product), isCustom: false };
}
