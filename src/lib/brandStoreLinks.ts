import { Article, Brand } from '@/types/database';

export const BRAND_STORE_LINKS_SLUG = 'brand-store-links';

/** Maps brand_id (or brand slug fallback) -> official Shopee Mall / Affiliate URL */
export type BrandStoreLinksMap = Record<string, string>;

export function articleRowToBrandStoreLinks(row: Article | null): BrandStoreLinksMap {
  if (!row || row.silo !== 'site_settings') return {};
  try {
    const parsed = JSON.parse(row.content_mdx || '{}') as Record<string, unknown>;
    const out: BrandStoreLinksMap = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string' && v.trim()) {
        out[k] = v.trim();
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function serializeBrandStoreLinksPayload(linksMap: BrandStoreLinksMap) {
  const cleaned: BrandStoreLinksMap = {};
  for (const [k, v] of Object.entries(linksMap)) {
    const val = String(v || '').trim();
    if (k && val) {
      cleaned[k] = val;
    }
  }

  return {
    silo: 'site_settings',
    slug: BRAND_STORE_LINKS_SLUG,
    title: 'Brand Official Store Links',
    target_keyword: null,
    excerpt: null,
    content_mdx: JSON.stringify(cleaned),
    featured_product_ids: [],
    faqs: [],
    is_indexable: true,
  };
}

export function attachStoreLinkToBrand(
  brand: Brand,
  linksMap: BrandStoreLinksMap
): Brand {
  const url =
    brand.official_store_url ||
    linksMap[brand.id] ||
    linksMap[brand.slug] ||
    null;
  return {
    ...brand,
    official_store_url: url,
  };
}
