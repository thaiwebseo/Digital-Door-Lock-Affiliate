import { Article, ProductWithBrand } from '@/types/database';

export const HOME_TOP_PICKS_SLUG = 'home-top-picks';

export interface HomeTopPickSlot {
  /** Product ID or slug; empty string means auto-select from top-sold locks */
  product_id: string;
  award: string;
  highlight: string;
}

export interface HomeTopPicksSettings {
  slots: [HomeTopPickSlot, HomeTopPickSlot, HomeTopPickSlot];
  updated_at?: string;
}

export const DEFAULT_AWARD_META: ReadonlyArray<{
  award: string;
  fallbackHighlight: string;
}> = [
  {
    award: "EDITOR'S CHOICE",
    fallbackHighlight: 'รุ่นแนะนำอันดับ 1 ประสิทธิภาพและความปลอดภัยสูงสุด',
  },
  {
    award: 'SMART HOME PICK',
    fallbackHighlight: 'ปลดล็อคผ่านแอปและส่งรหัส OTP สะดวกสำหรับคอนโดและครอบครัว',
  },
  {
    award: 'BEST VALUE',
    fallbackHighlight: 'คุ้มค่ายอดนิยม ยอดขายสูง ดูแลและติดตั้งง่าย',
  },
];

export const DEFAULT_HOME_TOP_PICKS: HomeTopPicksSettings = {
  slots: [
    { product_id: '', award: DEFAULT_AWARD_META[0].award, highlight: '' },
    { product_id: '', award: DEFAULT_AWARD_META[1].award, highlight: '' },
    { product_id: '', award: DEFAULT_AWARD_META[2].award, highlight: '' },
  ],
};

function normalizeSlots(raw: unknown): [HomeTopPickSlot, HomeTopPickSlot, HomeTopPickSlot] {
  const arr = Array.isArray(raw) ? raw : [];
  return [0, 1, 2].map((idx) => {
    const item = (arr[idx] || {}) as Partial<HomeTopPickSlot>;
    return {
      product_id: String(item.product_id || '').trim(),
      award: String(item.award || DEFAULT_AWARD_META[idx].award).trim() || DEFAULT_AWARD_META[idx].award,
      highlight: String(item.highlight || '').trim(),
    };
  }) as [HomeTopPickSlot, HomeTopPickSlot, HomeTopPickSlot];
}

export function articleRowToHomeTopPicks(row: Article | null): HomeTopPicksSettings {
  if (!row || row.silo !== 'site_settings') {
    return DEFAULT_HOME_TOP_PICKS;
  }
  try {
    const parsed = JSON.parse(row.content_mdx || '{}') as Partial<HomeTopPicksSettings>;
    return {
      slots: normalizeSlots(parsed.slots),
      updated_at: row.updated_at,
    };
  } catch {
    return DEFAULT_HOME_TOP_PICKS;
  }
}

export function serializeHomeTopPicksPayload(input: Partial<HomeTopPicksSettings>) {
  const settings: HomeTopPicksSettings = {
    slots: normalizeSlots(input.slots),
  };

  return {
    silo: 'site_settings',
    slug: HOME_TOP_PICKS_SLUG,
    title: 'Home Page Top 3 Featured Products',
    target_keyword: null,
    excerpt: null,
    content_mdx: JSON.stringify(settings),
    featured_product_ids: [],
    faqs: [],
    is_indexable: true,
  };
}

export interface ResolvedTopPick {
  product: ProductWithBrand;
  award: string;
  highlight: string;
}

/**
 * Resolves the 3 featured homepage products from saved settings,
 * automatically falling back to top-sold locks for any empty or missing slot.
 */
export function resolveHomeTopThree(
  allProducts: ProductWithBrand[],
  settings: HomeTopPicksSettings
): ResolvedTopPick[] {
  const locksFirst = [
    ...allProducts.filter((p) => p.product_category !== 'accessory'),
    ...allProducts.filter((p) => p.product_category === 'accessory'),
  ];
  const usedIds = new Set<string>();
  const resolved: ResolvedTopPick[] = [];

  for (let idx = 0; idx < 3; idx++) {
    const slot = settings.slots[idx] || DEFAULT_HOME_TOP_PICKS.slots[idx];
    let picked: ProductWithBrand | undefined;

    if (slot.product_id) {
      picked = allProducts.find(
        (p) =>
          (p.id === slot.product_id || p.slug === slot.product_id) &&
          !usedIds.has(p.id)
      );
    }
    if (!picked) {
      picked = locksFirst.find((p) => !usedIds.has(p.id));
    }
    if (!picked) continue;

    usedIds.add(picked.id);
    const meta = DEFAULT_AWARD_META[idx];
    resolved.push({
      product: picked,
      award: slot.award.trim() || meta.award,
      highlight: slot.highlight.trim() || picked.pros?.[0] || meta.fallbackHighlight,
    });
  }

  return resolved;
}
