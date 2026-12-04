import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  Article,
  Brand,
  DoorTypeOption,
  ProductWithBrand,
} from '@/types/database';
import { MOCK_BRANDS, MOCK_PRODUCTS } from '@/data/mockProducts';
import { ComparisonArticle, SAMPLE_COMPARISONS, SAMPLE_WIKI_ARTICLES } from '@/lib/data';
import {
  ComparisonWithMeta,
  articleRowToComparison,
  mergeComparisonArticles,
} from '@/lib/compareArticles';
import { WikiWithMeta, articleRowToWiki, mergeWikiArticles } from '@/lib/wikiArticles';
import {
  DEFAULT_GUIDES,
  GUIDE_SILO,
  GuideWithMeta,
  articleRowToGuide,
  mergeGuideArticles,
} from '@/lib/guideArticles';
import {
  AdBannerItem,
  AdPlacement,
  DEFAULT_GOOGLE_FOLLOW_SETTINGS,
  GOOGLE_SETTINGS_SLUG,
  GoogleFollowSettings,
  articleRowToAdBanner,
  articleRowToGoogleSettings,
} from '@/lib/ads';
import {
  DEFAULT_HOME_TOP_PICKS,
  HOME_TOP_PICKS_SLUG,
  HomeTopPicksSettings,
  articleRowToHomeTopPicks,
} from '@/lib/homeFeatured';
import {
  BRAND_STORE_LINKS_SLUG,
  BrandStoreLinksMap,
  articleRowToBrandStoreLinks,
  attachStoreLinkToBrand,
} from '@/lib/brandStoreLinks';
import {
  PRODUCT_CUSTOM_FAQS_SLUG,
  articleRowToProductCustomFaqs,
} from '@/lib/productFaqs';
import {
  SEO_ANALYTICS_SETTINGS_SLUG,
  SeoAnalyticsSettings,
  articleRowToSeoSettings,
  getEnvFallbackSeoSettings,
} from '@/lib/seoSettings';
import { FaqItem } from '@/types/database';
import { resolveMediaUrl } from '@/lib/media';
import { productMatchesDoorType } from '@/lib/doorLockLabels';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/**
 * ตรวจสอบว่ามีการตั้งค่า Supabase Environment Variables แล้วหรือยัง
 */
export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-id') &&
    !supabaseAnonKey.includes('your-supabase-anon-key')
);

let supabaseClient: SupabaseClient | null = null;

/**
 * คืนค่า Supabase Client (คืนค่า null หากยังไม่ได้ตั้งค่า .env.local เพื่อให้ Fallback ไปใช้ Mock Data ได้)
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured || !supabaseUrl || !supabaseAnonKey) {
    return null;
  }
  if (!supabaseClient) {
    supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
      },
    });
  }
  return supabaseClient;
}

function hydrateBrandMedia(brand: Brand): Brand {
  return {
    ...brand,
    banner_url: resolveMediaUrl(brand.banner_url),
  };
}

function hydrateProductMedia(product: ProductWithBrand): ProductWithBrand {
  return {
    ...product,
    image_url: resolveMediaUrl(product.image_url),
    brand: product.brand ? hydrateBrandMedia(product.brand) : undefined,
  };
}

/**
 * ดึงรายการกลอนประตูดิจิทัลทั้งหมด (เฉพาะหมวด 'lock' เป็นค่าเริ่มต้น)
 */
export async function fetchProducts(options?: {
  includeAccessories?: boolean;
  inStockOnly?: boolean;
}): Promise<ProductWithBrand[]> {
  const client = getSupabaseClient();
  const includeAccessories = options?.includeAccessories ?? false;
  const inStockOnly = options?.inStockOnly ?? true;

  if (!client) {
    return MOCK_PRODUCTS.filter((p) => {
      if (!includeAccessories && p.product_category !== 'lock') return false;
      if (inStockOnly && !p.is_in_stock) return false;
      return true;
    }).map(hydrateProductMedia);
  }

  let query = client
    .from('products')
    .select('*, brand:brands(*)')
    .order('sold_count', { ascending: false });

  if (!includeAccessories) {
    query = query.eq('product_category', 'lock');
  }
  if (inStockOnly) {
    query = query.eq('is_in_stock', true);
  }

  const { data, error } = await query;

  if (error || !data) {
    console.error('[Supabase] fetchProducts error:', error?.message);
    return MOCK_PRODUCTS.map(hydrateProductMedia);
  }

  return (data as ProductWithBrand[]).map(hydrateProductMedia);
}

/**
 * ดึงรายการอุปกรณ์เสริมและตู้เซฟดิจิตอลทั้งหมด (product_category = 'accessory')
 */
export async function fetchAccessories(): Promise<ProductWithBrand[]> {
  const client = getSupabaseClient();

  if (!client) {
    return MOCK_PRODUCTS.filter((p) => p.product_category === 'accessory').map(
      hydrateProductMedia
    );
  }

  const { data, error } = await client
    .from('products')
    .select('*, brand:brands(*)')
    .eq('product_category', 'accessory')
    .eq('is_in_stock', true)
    .order('sold_count', { ascending: false });

  if (error || !data) {
    console.error('[Supabase] fetchAccessories error:', error?.message);
    return [];
  }

  return (data as ProductWithBrand[]).map(hydrateProductMedia);
}

/**
 * ดึงข้อมูลสินค้าเดี่ยวจาก slug
 */
export async function fetchProductBySlug(
  slug: string
): Promise<ProductWithBrand | null> {
  const client = getSupabaseClient();

  if (!client) {
    const found = MOCK_PRODUCTS.find((p) => p.slug === slug);
    return found ? hydrateProductMedia(found) : null;
  }

  const { data, error } = await client
    .from('products')
    .select('*, brand:brands(*)')
    .eq('slug', slug)
    .single();

  if (error || !data) {
    const fallback = MOCK_PRODUCTS.find((p) => p.slug === slug);
    return fallback ? hydrateProductMedia(fallback) : null;
  }

  return hydrateProductMedia(data as ProductWithBrand);
}

/**
 * ดึงสินค้าตามประเภทบานประตู
 */
export async function fetchProductsByDoorType(
  doorType: DoorTypeOption
): Promise<ProductWithBrand[]> {
  const client = getSupabaseClient();

  if (!client) {
    return MOCK_PRODUCTS.filter(
      (p) => p.product_category === 'lock' && productMatchesDoorType(p.door_types, doorType)
    ).map(hydrateProductMedia);
  }

  let query = client
    .from('products')
    .select('*, brand:brands(*)')
    .eq('product_category', 'lock')
    .eq('is_in_stock', true);

  if (doorType === 'sliding') {
    query = query.overlaps('door_types', ['sliding', 'sliding_double', 'sliding_single']);
  } else {
    query = query.contains('door_types', [doorType]);
  }

  const { data, error } = await query.order('sold_count', { ascending: false });

  if (error || !data) {
    return MOCK_PRODUCTS.filter((p) => productMatchesDoorType(p.door_types, doorType)).map(
      hydrateProductMedia
    );
  }

  return (data as ProductWithBrand[]).map(hydrateProductMedia);
}

async function fetchBrandStoreLinksMap(): Promise<BrandStoreLinksMap> {
  const client = getSupabaseClient();
  if (!client) return {};
  const { data, error } = await client
    .from('articles')
    .select('*')
    .eq('silo', 'site_settings')
    .eq('slug', BRAND_STORE_LINKS_SLUG)
    .maybeSingle();
  if (error || !data) return {};
  return articleRowToBrandStoreLinks(data as Article);
}

/**
 * ดึงรายชื่อแบรนด์ทั้งหมด
 */
export async function fetchBrands(): Promise<Brand[]> {
  const client = getSupabaseClient();
  if (!client) return MOCK_BRANDS;

  const [{ data, error }, linksMap] = await Promise.all([
    client.from('brands').select('*').order('name', { ascending: true }),
    fetchBrandStoreLinksMap(),
  ]);

  if (error || !data) return MOCK_BRANDS;
  return (data as Brand[]).map((b) => attachStoreLinkToBrand(hydrateBrandMedia(b), linksMap));
}

/**
 * ดึงข้อมูลแบรนด์และสินค้าภายในแบรนด์ตาม slug
 */
export async function fetchBrandWithProducts(brandSlug: string): Promise<{
  brand: Brand | null;
  products: ProductWithBrand[];
}> {
  const client = getSupabaseClient();

  if (!client) {
    const brand = MOCK_BRANDS.find((b) => b.slug === brandSlug) || null;
    const products = brand
      ? MOCK_PRODUCTS.filter((p) => p.brand_id === brand.id).map(
          hydrateProductMedia
        )
      : [];
    return { brand, products };
  }

  const [{ data: brand, error: brandErr }, linksMap] = await Promise.all([
    client.from('brands').select('*').eq('slug', brandSlug).single(),
    fetchBrandStoreLinksMap(),
  ]);

  if (brandErr || !brand) {
    return { brand: null, products: [] };
  }

  const { data: products } = await client
    .from('products')
    .select('*, brand:brands(*)')
    .eq('brand_id', brand.id)
    .order('sold_count', { ascending: false });

  return {
    brand: attachStoreLinkToBrand(hydrateBrandMedia(brand as Brand), linksMap),
    products: ((products as ProductWithBrand[]) || []).map(hydrateProductMedia),
  };
}

/**
 * ดึงบทความจากตาราง articles ตาม silo และ slug
 */
export async function fetchArticleBySlug(
  silo: string,
  slug: string
): Promise<Article | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  const { data, error } = await client
    .from('articles')
    .select('*')
    .eq('silo', silo)
    .eq('slug', slug)
    .eq('is_indexable', true)
    .single();

  if (error || !data) return null;
  return data as Article;
}

/**
 * ดึงบทความเปรียบเทียบคู่รุ่นทั้งหมด (จาก Supabase articles + ค่าเริ่มต้น SAMPLE_COMPARISONS)
 */
export async function fetchComparisonArticles(): Promise<ComparisonWithMeta[]> {
  const client = getSupabaseClient();
  if (!client) {
    return SAMPLE_COMPARISONS;
  }

  const { data, error } = await client
    .from('articles')
    .select('*')
    .eq('silo', 'compare')
    .eq('is_indexable', true)
    .order('updated_at', { ascending: false });

  if (error || !data) {
    return SAMPLE_COMPARISONS;
  }

  const dbParsed = (data as Article[])
    .map(articleRowToComparison)
    .filter((item): item is ComparisonWithMeta => Boolean(item));

  return mergeComparisonArticles(dbParsed, SAMPLE_COMPARISONS);
}

/**
 * ดึงบทความเปรียบเทียบ 1 เรื่องตาม slug (หาใน Supabase ก่อนแล้วค่อย fallback ไปยัง SAMPLE_COMPARISONS)
 */
export async function fetchComparisonBySlug(slug: string): Promise<ComparisonArticle | null> {
  const client = getSupabaseClient();
  if (client) {
    const { data, error } = await client
      .from('articles')
      .select('*')
      .eq('silo', 'compare')
      .eq('slug', slug)
      .eq('is_indexable', true)
      .maybeSingle();

    if (!error && data) {
      const parsed = articleRowToComparison(data as Article);
      if (parsed) return parsed;
    }
  }

  return SAMPLE_COMPARISONS.find((c) => c.slug === slug) || null;
}

/**
 * ดึงบทความ Wiki ทั้งหมด (จาก Supabase articles silo='wiki' + SAMPLE_WIKI_ARTICLES)
 */
export async function fetchWikiArticles(): Promise<WikiWithMeta[]> {
  const client = getSupabaseClient();
  if (!client) {
    return mergeWikiArticles([], SAMPLE_WIKI_ARTICLES);
  }

  const { data, error } = await client
    .from('articles')
    .select('*')
    .eq('silo', 'wiki')
    .eq('is_indexable', true)
    .order('updated_at', { ascending: false });

  if (error || !data) {
    return mergeWikiArticles([], SAMPLE_WIKI_ARTICLES);
  }

  const dbParsed = (data as Article[])
    .map(articleRowToWiki)
    .filter((item): item is WikiWithMeta => Boolean(item));

  return mergeWikiArticles(dbParsed, SAMPLE_WIKI_ARTICLES);
}

/**
 * ดึงบทความ Wiki 1 เรื่องตาม slug (หาใน Supabase ก่อนแล้วค่อย fallback ไปยัง SAMPLE_WIKI_ARTICLES)
 */
export async function fetchWikiBySlug(slug: string): Promise<WikiWithMeta | null> {
  const client = getSupabaseClient();
  if (client) {
    const { data, error } = await client
      .from('articles')
      .select('*')
      .eq('silo', 'wiki')
      .eq('slug', slug)
      .eq('is_indexable', true)
      .maybeSingle();

    if (!error && data) {
      const parsed = articleRowToWiki(data as Article);
      if (parsed) return parsed;
    }
  }

  const sample = SAMPLE_WIKI_ARTICLES.find((a) => a.slug === slug);
  return sample
    ? {
        ...sample,
        featured_product_ids: sample.featured_product_ids || [],
        product_notes: {},
        is_indexable: true,
        show_blueprint: sample.category === 'measurement',
      }
    : null;
}

/**
 * ดึงคู่มือจัดอันดับ (/guides/[slug]) ทั้งหมดจาก Supabase + ค่าเริ่มต้น
 */
export async function fetchGuideArticles(): Promise<GuideWithMeta[]> {
  const client = getSupabaseClient();
  if (!client) {
    return mergeGuideArticles([], DEFAULT_GUIDES);
  }

  const { data, error } = await client
    .from('articles')
    .select('*')
    .eq('silo', GUIDE_SILO)
    .eq('is_indexable', true)
    .order('updated_at', { ascending: false });

  if (error || !data) {
    return mergeGuideArticles([], DEFAULT_GUIDES);
  }

  const dbParsed = (data as Article[])
    .map(articleRowToGuide)
    .filter((item): item is GuideWithMeta => Boolean(item));

  return mergeGuideArticles(dbParsed, DEFAULT_GUIDES);
}

/**
 * ดึงคู่มือจัดอันดับ 1 หน้าตาม slug (หาใน Supabase ก่อนแล้วค่อย fallback ไปยัง DEFAULT_GUIDES)
 */
export async function fetchGuideBySlug(slug: string): Promise<GuideWithMeta | null> {
  const client = getSupabaseClient();
  if (client) {
    const { data, error } = await client
      .from('articles')
      .select('*')
      .eq('silo', GUIDE_SILO)
      .eq('slug', slug)
      .eq('is_indexable', true)
      .maybeSingle();

    if (!error && data) {
      const parsed = articleRowToGuide(data as Article);
      if (parsed) return parsed;
    }
  }

  return DEFAULT_GUIDES.find((g) => g.slug === slug) || null;
}

/**
 * ดึงแบนเนอร์โฆษณา (PR Banners) ทั้งหมดหรือกรองตามตำแหน่งและสถานะเปิดใช้งาน
 */
export async function fetchAdBanners(options?: {
  placement?: AdPlacement;
  activeOnly?: boolean;
}): Promise<AdBannerItem[]> {
  const client = getSupabaseClient();
  if (!client) return [];

  const activeOnly = options?.activeOnly ?? true;
  const { data, error } = await client
    .from('articles')
    .select('*')
    .eq('silo', 'ad_banner')
    .order('updated_at', { ascending: false });

  if (error || !data) return [];

  return (data as Article[])
    .map(articleRowToAdBanner)
    .filter((item): item is AdBannerItem => {
      if (!item) return false;
      if (activeOnly && !item.is_active) return false;
      if (options?.placement && !item.placements.includes(options.placement)) return false;
      return true;
    })
    .sort((a, b) => a.sort_order - b.sort_order);
}

/**
 * ดึงการตั้งค่าปุ่มติดตามผ่าน Google (Preferred Source)
 */
export async function fetchGoogleFollowSettings(): Promise<GoogleFollowSettings> {
  const client = getSupabaseClient();
  if (!client) return DEFAULT_GOOGLE_FOLLOW_SETTINGS;

  const { data, error } = await client
    .from('articles')
    .select('*')
    .eq('silo', 'site_settings')
    .eq('slug', GOOGLE_SETTINGS_SLUG)
    .maybeSingle();

  if (error || !data) return DEFAULT_GOOGLE_FOLLOW_SETTINGS;
  return articleRowToGoogleSettings(data as Article);
}

/**
 * ดึงการตั้งค่า "3 รุ่นแนะนำยอดนิยม" สำหรับหน้าแรก
 */
export async function fetchHomeTopPicksSettings(): Promise<HomeTopPicksSettings> {
  const client = getSupabaseClient();
  if (!client) return DEFAULT_HOME_TOP_PICKS;

  const { data, error } = await client
    .from('articles')
    .select('*')
    .eq('silo', 'site_settings')
    .eq('slug', HOME_TOP_PICKS_SLUG)
    .maybeSingle();

  if (error || !data) return DEFAULT_HOME_TOP_PICKS;
  return articleRowToHomeTopPicks(data as Article);
}

/**
 * ดึง FAQ แบบกำหนดเองของสินค้ารายรุ่น (หากไม่มีจะคืน [] เพื่อให้ระบบใช้ชุดอัตโนมัติตามสเปก)
 */
export async function fetchCustomProductFaqs(
  productId: string,
  slug?: string
): Promise<FaqItem[]> {
  const client = getSupabaseClient();
  if (!client) return [];

  const { data, error } = await client
    .from('articles')
    .select('*')
    .eq('silo', 'site_settings')
    .eq('slug', PRODUCT_CUSTOM_FAQS_SLUG)
    .maybeSingle();

  if (error || !data) return [];
  const map = articleRowToProductCustomFaqs(data as Article);
  return map[productId] || (slug ? map[slug] : undefined) || [];
}

/**
 * ดึงการตั้งค่า SEO & Analytics (GA4, GTM, Google/Bing Verification) พร้อม Fallback ไปยัง ENV
 */
export async function fetchSeoAnalyticsSettings(): Promise<SeoAnalyticsSettings> {
  const client = getSupabaseClient();
  if (!client) return getEnvFallbackSeoSettings();

  const { data, error } = await client
    .from('articles')
    .select('*')
    .eq('silo', 'site_settings')
    .eq('slug', SEO_ANALYTICS_SETTINGS_SLUG)
    .maybeSingle();

  if (error || !data) return getEnvFallbackSeoSettings();
  return articleRowToSeoSettings(data as Article, true);
}
