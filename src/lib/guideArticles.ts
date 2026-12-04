import { Article, FaqItem } from '@/types/database';

export const GUIDE_SILO = 'guide';

export interface SerializedGuideBody {
  subtitle: string;
  cover_image?: string | null;
  intro_heading: string;
  intro_content: string;
  updated_label?: string;
  badge_label?: string;
  product_notes?: Record<string, string>;
}

export interface GuideWithMeta {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  cover_image: string | null;
  excerpt: string;
  intro_heading: string;
  intro_content: string;
  updated_label: string;
  badge_label: string;
  featured_product_ids: string[];
  product_notes: Record<string, string>;
  faqs: FaqItem[];
  target_keyword?: string | null;
  is_indexable?: boolean;
  updated_at: string;
  published_at?: string;
  /** True when loaded from code default rather than a saved DB row */
  is_default_fallback?: boolean;
}

const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

export function formatThaiMonthYear(isoOrDate?: string | Date | null): string {
  const raw = isoOrDate ? new Date(isoOrDate) : new Date();
  const valid = Number.isNaN(raw.getTime()) ? new Date() : raw;
  const bkk = new Date(valid.getTime() + 7 * 60 * 60 * 1000);
  const month = THAI_MONTHS[bkk.getUTCMonth()] || 'มกราคม';
  const year = bkk.getUTCFullYear();
  return `${month} ${year}`;
}

export const DEFAULT_CONDO_GUIDE: GuideWithMeta = {
  id: 'default-best-digital-door-locks-condo',
  slug: 'best-digital-door-locks-condo',
  title: '10 กลอนประตูดิจิตอลสำหรับคอนโดและบ้านยอดนิยม (อัปเดตล่าสุด)',
  subtitle: 'คัดเลือกรุ่นยอดนิยมบน Shopee Mall ประกันศูนย์ไทย ไม่กระทบโครงสร้างบานประตูคอนโด',
  cover_image: null,
  excerpt:
    'เปรียบเทียบกลอนประตูคอนโดและบ้านรุ่นยอดนิยม ทั้งแบบสแกนใบหน้า 3D, สแกนนิ้วมือ และรุ่นงบประหยัด พร้อมเช็กลิสต์ที่ต้องคุยนิติบุคคลก่อนติดตั้ง',
  intro_heading: 'บทนำ: ทำไมการเลือกกลอนประตูจึงห้ามดูแค่ฟังก์ชันสวยงาม?',
  intro_content: `ปัญหาอันดับหนึ่งที่ผู้ซื้อกลอนประตูดิจิทัลออนไลน์มักพบคือ "สั่งซื้อมาแล้วแต่ใส่กับประตูไม่ได้" เนื่องจากระยะบังใบแคบเกินไป ความหนาประตูไม่ถึงเกณฑ์ หรือตลับกุญแจเดิมในบานประตูมีขนาดใหญ่กว่ากลอนใหม่

ในคู่มือนี้ เราจึงรวบรวมและสรุปเฉพาะรุ่นยอดนิยมบน Shopee Mall ที่มีศูนย์บริการในไทย มีบริการช่างติดตั้ง และผ่านเกณฑ์สเปกโครงสร้างประตู พร้อมระบุความหนาประตูขั้นต่ำและข้อควรเช็กก่อนสั่งซื้อไว้อย่างโปร่งใส`,
  updated_label: '',
  badge_label: 'จัดอันดับ 10 รุ่นหลัก',
  featured_product_ids: [],
  product_notes: {},
  faqs: [
    {
      question: 'ประตูห้องคอนโดควรเลือก Digital Door Lock แบบไหนไม่ให้นิติบุคคลตำหนิ?',
      answer:
        'ควรเลือกรุ่นที่ใช้ตลับกุญแจ Mortise มาตรฐานที่สามารถครอบรูเจาะเก่าได้สนิท และตัวเครื่องภายนอกเป็นสีดำด้านหรือสีเข้มสุภาพตามระเบียบนิติ และหากเป็นประตูทนไฟ (Fire Door) ควรใช้ช่างติดตั้งมืออาชีพเพื่อไม่ให้กระทบโครงสร้างกันไฟภายในบานครับ',
    },
    {
      question: 'หากซื้อเฉพาะตัวเครื่องจาก Shopee แล้วจะหาช่างติดตั้งจากที่ไหน?',
      answer:
        'หากเลือกสินค้าที่มีป้าย "มีช่างติดตั้ง Shopee" ร้านค้าทางการจะมีบริการนัดหมายช่างติดตั้งถึงบ้าน แต่หากซื้อเฉพาะตัวเครื่อง สามารถติดต่อช่างติดตั้งดิจิตอลดอร์ล็อกในพื้นที่ โดยค่าบริการเจาะติดตั้งประตูไม้ทั่วไปจะอยู่ที่ประมาณ 1,500 – 2,500 บาทครับ',
    },
    {
      question: 'ถ่านหมดเกลี้ยงตอนอยู่ข้างนอกห้อง จะทำอย่างไร?',
      answer:
        'กลอนประตูดิจิตอลทุกตัวในคู่มือนี้ มีพอร์ตกระตุ้นไฟฉุกเฉิน (Type-C หรือขั้วถ่าน 9V) อยู่ด้านใต้เครื่องฝั่งนอกห้อง สามารถนำ Power Bank มาเสียบจ่ายไฟชั่วคราวแล้วสแกนนิ้วหรือกดรหัสเปิดประตูได้ทันที นอกจากนี้ยังมีกุญแจกลไกสำรอง (Mechanical Key) ที่ควรพกติดไว้ในกระเป๋าทำงานหรือเก็บไว้ในรถเสมอ',
    },
    {
      question: 'ระหว่างรุ่นสแกนใบหน้า 3D กับรุ่นสแกนลายนิ้วมือ แบบไหนคุ้มค่ากว่า?',
      answer:
        'หากเป็นบ้านเดี่ยวหรือคอนโดที่มักถือของเต็มสองมือ รุ่นสแกนใบหน้า 3D (เช่นรุ่นกลุ่ม Push-Pull ของ Conlock, Yale หรือ Kadonio) จะสะดวกที่สุดเพราะเดินเข้าใกล้ประตูก็ปลดล็อกให้เอง แต่หากเน้นงบประหยัดและแบตเตอรี่ใช้งานได้นาน รุ่นสแกนนิ้วมือและคีย์การ์ดที่ใช้ถ่านอัลคาไลน์ AA จะคุ้มค่าและดูแลง่ายกว่าครับ',
    },
  ],
  target_keyword: 'กลอนประตูดิจิตอล คอนโด ยอดนิยม',
  is_indexable: true,
  updated_at: '2026-12-04T00:00:00Z',
  published_at: '2026-01-15T00:00:00Z',
  is_default_fallback: true,
};

export const DEFAULT_GUIDES: GuideWithMeta[] = [DEFAULT_CONDO_GUIDE];

export function articleRowToGuide(row: Article): GuideWithMeta | null {
  if (!row || row.silo !== GUIDE_SILO) return null;

  let parsedBody: Partial<SerializedGuideBody> = {};
  try {
    parsedBody = JSON.parse(row.content_mdx || '{}') as Partial<SerializedGuideBody>;
  } catch {
    parsedBody = {
      intro_content: row.content_mdx || '',
    };
  }

  const featuredIds = Array.isArray(row.featured_product_ids)
    ? row.featured_product_ids.map((id) => String(id || '').trim()).filter(Boolean)
    : [];

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: parsedBody.subtitle?.trim() || '',
    cover_image: parsedBody.cover_image?.trim() || null,
    excerpt: row.excerpt || '',
    intro_heading:
      parsedBody.intro_heading?.trim() ||
      'บทนำ: ทำไมการเลือกกลอนประตูจึงห้ามดูแค่ฟังก์ชันสวยงาม?',
    intro_content: parsedBody.intro_content?.trim() || '',
    updated_label: parsedBody.updated_label?.trim() || '',
    badge_label: parsedBody.badge_label?.trim() || 'จัดอันดับ 10 รุ่นหลัก',
    featured_product_ids: featuredIds,
    product_notes:
      parsedBody.product_notes && typeof parsedBody.product_notes === 'object'
        ? parsedBody.product_notes
        : {},
    faqs: Array.isArray(row.faqs) ? (row.faqs as FaqItem[]) : [],
    target_keyword: row.target_keyword,
    is_indexable: row.is_indexable,
    updated_at: row.updated_at,
    published_at: row.created_at,
    is_default_fallback: false,
  };
}

export function serializeGuideArticlePayload(input: {
  slug: string;
  title: string;
  subtitle?: string;
  cover_image?: string | null;
  excerpt: string;
  intro_heading: string;
  intro_content: string;
  updated_label?: string;
  badge_label?: string;
  target_keyword?: string | null;
  featured_product_ids?: string[];
  product_notes?: Record<string, string>;
  faqs: FaqItem[];
  is_indexable?: boolean;
}) {
  const uniqueProductIds: string[] = [];
  const seenIds = new Set<string>();
  for (const rawId of input.featured_product_ids || []) {
    const cleanId = String(rawId || '').trim();
    if (cleanId && !seenIds.has(cleanId)) {
      seenIds.add(cleanId);
      uniqueProductIds.push(cleanId);
    }
  }

  const cleanProductNotes: Record<string, string> = {};
  if (input.product_notes && typeof input.product_notes === 'object') {
    for (const id of uniqueProductIds) {
      const note = String(input.product_notes[id] || '').trim();
      if (note) {
        cleanProductNotes[id] = note;
      }
    }
  }

  const cleanCover = input.cover_image?.trim() || '';
  const bodyJson: SerializedGuideBody = {
    subtitle: (input.subtitle || '').trim(),
    ...(cleanCover ? { cover_image: cleanCover } : {}),
    intro_heading: (input.intro_heading || '').trim(),
    intro_content: (input.intro_content || '').trim(),
    ...(input.updated_label?.trim() ? { updated_label: input.updated_label.trim() } : {}),
    ...(input.badge_label?.trim() ? { badge_label: input.badge_label.trim() } : {}),
    ...(Object.keys(cleanProductNotes).length > 0 ? { product_notes: cleanProductNotes } : {}),
  };

  return {
    silo: GUIDE_SILO,
    slug: input.slug,
    title: input.title.trim(),
    target_keyword: input.target_keyword?.trim() || null,
    excerpt: input.excerpt.trim() || null,
    content_mdx: JSON.stringify(bodyJson),
    featured_product_ids: uniqueProductIds,
    faqs: input.faqs.filter((f) => f.question.trim() && f.answer.trim()),
    is_indexable: input.is_indexable !== false,
  };
}

export function mergeGuideArticles(
  dbList: GuideWithMeta[],
  defaults: GuideWithMeta[] = DEFAULT_GUIDES
): GuideWithMeta[] {
  const bySlug = new Map<string, GuideWithMeta>();
  for (const item of dbList) {
    bySlug.set(item.slug, item);
  }
  for (const def of defaults) {
    if (!bySlug.has(def.slug)) {
      bySlug.set(def.slug, def);
    }
  }
  return Array.from(bySlug.values());
}
