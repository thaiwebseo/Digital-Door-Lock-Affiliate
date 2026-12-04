import { Article } from '@/types/database';
import { resolveMediaUrl } from '@/lib/media';

export type AdPlacement =
  | 'home_banner'
  | 'article_top'
  | 'article_mid'
  | 'article_bottom'
  | 'article_sidebar'
  | 'product_bottom';

export const AD_PLACEMENT_OPTIONS: {
  value: AdPlacement;
  label: string;
  description: string;
}[] = [
  {
    value: 'home_banner',
    label: 'หน้าแรก (กลางหน้า)',
    description: 'แสดงระหว่างโซนรุ่นแนะนำกับคู่มือวัดขนาดประตู',
  },
  {
    value: 'article_top',
    label: 'ด้านบนบทความ & คู่มือ',
    description: 'แสดงเหนือเนื้อหาบทความ (/wiki/[slug], /guides/[slug])',
  },
  {
    value: 'article_mid',
    label: 'กลางเนื้อหาบทความ (In-Content)',
    description:
      'แทรกอัตโนมัติกลางเนื้อหาบทความ หรือแสดงตรงจุดที่พิมพ์ [AD] ในเนื้อหา (/wiki/[slug], /guides/[slug], /compare/[slug])',
  },
  {
    value: 'article_bottom',
    label: 'ท้ายบทความ (เรียงคู่ 2 คอลัมน์ PR)',
    description: 'แสดงท้ายบทความใต้ปุ่มติดตาม Google (/wiki/[slug], /guides/[slug], /compare/[slug])',
  },
  {
    value: 'article_sidebar',
    label: 'แถบข้างขวาหน้าบทความ (Desktop)',
    description: 'แสดงด้านข้างคอลัมน์ขวาในหน้าอ่านบทความ (/wiki/[slug])',
  },
  {
    value: 'product_bottom',
    label: 'ท้ายหน้ารายละเอียดสินค้า',
    description: 'แสดงในหน้ารีวิวสเปกสินค้า (/products/[slug])',
  },
];

export interface AdBannerItem {
  id: string;
  slug: string;
  title: string;
  image_url: string;
  link_url: string;
  placements: AdPlacement[];
  badge_text: string;
  sort_order: number;
  is_active: boolean;
  updated_at: string;
}

interface SerializedAdBody {
  image_url: string;
  link_url: string;
  placements: AdPlacement[];
  badge_text: string;
  sort_order: number;
  is_active: boolean;
}

export type GoogleFollowPlacement =
  | 'home'
  | 'wiki_article'
  | 'guide_article'
  | 'compare_article'
  | 'product_detail'
  | 'door_type'
  | 'brand_detail';

export const GOOGLE_FOLLOW_PLACEMENT_OPTIONS: {
  value: GoogleFollowPlacement;
  label: string;
}[] = [
  { value: 'home', label: 'หน้าแรก (/)' },
  { value: 'wiki_article', label: 'หน้าบทความ & คู่มือ (/wiki/[slug])' },
  { value: 'guide_article', label: 'หน้าจัดอันดับ 10 รุ่น (/guides/[slug])' },
  { value: 'compare_article', label: 'หน้าเปรียบเทียบรุ่น (/compare/[slug])' },
  { value: 'product_detail', label: 'หน้ารายละเอียดสินค้า (/products/[slug])' },
  { value: 'door_type', label: 'หน้าประเภทประตู (/door-type/[slug])' },
  { value: 'brand_detail', label: 'หน้าเจาะลึกแบรนด์ (/brands/[slug])' },
];

export type GoogleFollowPosition = 'top' | 'middle' | 'bottom' | 'sidebar';

export const GOOGLE_FOLLOW_POSITION_OPTIONS: {
  value: GoogleFollowPosition;
  label: string;
  description: string;
}[] = [
  {
    value: 'top',
    label: 'ด้านบนเนื้อหา (ใต้หัวข้อหลัก)',
    description: 'แสดงทันทีใต้หัวข้อหลักก่อนเริ่มอ่านเนื้อหา',
  },
  {
    value: 'middle',
    label: 'กลางเนื้อหา (ช่วงกลางหน้า/กลางบทความ)',
    description: 'แทรกช่วงกลางหน้าระหว่างเนื้อหาหลักกับรายการรุ่นแนะนำ',
  },
  {
    value: 'bottom',
    label: 'ท้ายเนื้อหา (ก่อนโซนแนะนำด้านล่าง)',
    description: 'แสดงใต้ FAQ / ท้ายบทความเหนือการ์ด PR ด้านล่าง',
  },
  {
    value: 'sidebar',
    label: 'แถบข้างขวาหน้าบทความ (Sticky Sidebar)',
    description: 'แสดงด้านข้างขวาบน Desktop ในหน้าอ่านบทความ (/wiki/[slug])',
  },
];

export interface GoogleFollowSettings {
  enabled: boolean;
  eyebrow: string;
  headline: string;
  domain: string;
  placements: GoogleFollowPlacement[];
  positions: GoogleFollowPosition[];
}

export const GOOGLE_SETTINGS_SLUG = 'site-google-follow-settings';

export const DEFAULT_GOOGLE_FOLLOW_SETTINGS: GoogleFollowSettings = {
  enabled: true,
  eyebrow: 'ติดตามผ่าน Google',
  headline: 'หาข้อมูลกลอนดิจิตอลแนะนำได้ง่ายขึ้น',
  domain: '',
  placements: ['wiki_article', 'guide_article', 'compare_article', 'product_detail'],
  positions: ['bottom'],
};

const VALID_PLACEMENTS = new Set<AdPlacement>(
  AD_PLACEMENT_OPTIONS.map((o) => o.value)
);

export function articleRowToAdBanner(row: Article): AdBannerItem | null {
  if (!row || row.silo !== 'ad_banner') return null;

  let parsed: Partial<SerializedAdBody> = {};
  try {
    parsed = JSON.parse(row.content_mdx || '{}') as Partial<SerializedAdBody>;
  } catch {
    parsed = {};
  }

  const placements = Array.isArray(parsed.placements)
    ? parsed.placements.filter((p): p is AdPlacement => VALID_PLACEMENTS.has(p as AdPlacement))
    : [];

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    image_url: resolveMediaUrl(parsed.image_url) || '',
    link_url: String(parsed.link_url || '').trim(),
    placements,
    badge_text: parsed.badge_text !== undefined ? String(parsed.badge_text) : 'PR',
    sort_order: typeof parsed.sort_order === 'number' ? parsed.sort_order : 10,
    is_active: parsed.is_active !== false,
    updated_at: row.updated_at,
  };
}

export function serializeAdBannerPayload(input: {
  slug: string;
  title: string;
  image_url: string;
  link_url: string;
  placements: AdPlacement[];
  badge_text?: string;
  sort_order?: number;
  is_active?: boolean;
}) {
  const cleanPlacements = (input.placements || []).filter((p): p is AdPlacement =>
    VALID_PLACEMENTS.has(p)
  );

  const body: SerializedAdBody = {
    image_url: String(input.image_url || '').trim(),
    link_url: String(input.link_url || '').trim(),
    placements: cleanPlacements,
    badge_text: input.badge_text !== undefined ? String(input.badge_text).trim() : 'PR',
    sort_order: Number.isFinite(Number(input.sort_order)) ? Number(input.sort_order) : 10,
    is_active: input.is_active !== false,
  };

  return {
    silo: 'ad_banner',
    slug: input.slug,
    title: input.title.trim(),
    target_keyword: null,
    excerpt: null,
    content_mdx: JSON.stringify(body),
    featured_product_ids: [],
    faqs: [],
    is_indexable: true,
  };
}

export function articleRowToGoogleSettings(row: Article | null): GoogleFollowSettings {
  if (!row || row.silo !== 'site_settings') {
    return DEFAULT_GOOGLE_FOLLOW_SETTINGS;
  }
  try {
    const parsed = JSON.parse(row.content_mdx || '{}') as Partial<GoogleFollowSettings>;
    const validPlacements = new Set<GoogleFollowPlacement>(
      GOOGLE_FOLLOW_PLACEMENT_OPTIONS.map((o) => o.value)
    );
    const validPositions = new Set<GoogleFollowPosition>(
      GOOGLE_FOLLOW_POSITION_OPTIONS.map((o) => o.value)
    );
    return {
      enabled: parsed.enabled !== false,
      eyebrow: parsed.eyebrow?.trim() || DEFAULT_GOOGLE_FOLLOW_SETTINGS.eyebrow,
      headline: parsed.headline?.trim() || DEFAULT_GOOGLE_FOLLOW_SETTINGS.headline,
      domain: String(parsed.domain || '').trim(),
      placements: Array.isArray(parsed.placements)
        ? parsed.placements.filter((p): p is GoogleFollowPlacement =>
            validPlacements.has(p as GoogleFollowPlacement)
          )
        : DEFAULT_GOOGLE_FOLLOW_SETTINGS.placements,
      positions: Array.isArray(parsed.positions)
        ? parsed.positions.filter((pos): pos is GoogleFollowPosition =>
            validPositions.has(pos as GoogleFollowPosition)
          )
        : DEFAULT_GOOGLE_FOLLOW_SETTINGS.positions,
    };
  } catch {
    return DEFAULT_GOOGLE_FOLLOW_SETTINGS;
  }
}

export function serializeGoogleSettingsPayload(input: Partial<GoogleFollowSettings>) {
  const validPlacements = new Set<GoogleFollowPlacement>(
    GOOGLE_FOLLOW_PLACEMENT_OPTIONS.map((o) => o.value)
  );
  const validPositions = new Set<GoogleFollowPosition>(
    GOOGLE_FOLLOW_POSITION_OPTIONS.map((o) => o.value)
  );
  const settings: GoogleFollowSettings = {
    enabled: input.enabled !== false,
    eyebrow: String(input.eyebrow || DEFAULT_GOOGLE_FOLLOW_SETTINGS.eyebrow).trim(),
    headline: String(input.headline || DEFAULT_GOOGLE_FOLLOW_SETTINGS.headline).trim(),
    domain: String(input.domain || '')
      .trim()
      .replace(/^https?:\/\//i, '')
      .replace(/\/+$/, ''),
    placements: Array.isArray(input.placements)
      ? input.placements.filter((p): p is GoogleFollowPlacement =>
          validPlacements.has(p as GoogleFollowPlacement)
        )
      : DEFAULT_GOOGLE_FOLLOW_SETTINGS.placements,
    positions: Array.isArray(input.positions)
      ? input.positions.filter((pos): pos is GoogleFollowPosition =>
          validPositions.has(pos as GoogleFollowPosition)
        )
      : DEFAULT_GOOGLE_FOLLOW_SETTINGS.positions,
  };

  return {
    silo: 'site_settings',
    slug: GOOGLE_SETTINGS_SLUG,
    title: 'Google Preferred Source Settings',
    target_keyword: null,
    excerpt: null,
    content_mdx: JSON.stringify(settings),
    featured_product_ids: [],
    faqs: [],
    is_indexable: true,
  };
}
