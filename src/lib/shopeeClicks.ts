import { Article } from '@/types/database';

export const SHOPEE_CLICK_STATS_SILO = 'site_analytics';
export const SHOPEE_CLICK_STATS_SLUG = 'shopee-click-stats';

const MAX_DAILY_RETENTION_DAYS = 90;
const MAX_ITEM_DAILY_RETENTION_DAYS = 35;
const MAX_PAGES_STORED = 300;
const MAX_PRODUCTS_STORED = 300;
const MAX_RECENT_CLICKS = 30;

export interface ShopeeClickRecentEntry {
  at: string;
  page_path: string;
  product_slug: string | null;
  model_name?: string | null;
  link_url: string;
  link_text: string;
}

export interface ShopeePageClickBucket {
  count: number;
  last_clicked_at: string;
  daily: Record<string, number>;
}

export interface ShopeeProductClickBucket {
  slug: string;
  model_name?: string;
  count: number;
  last_clicked_at: string;
  daily: Record<string, number>;
}

export interface GoogleFollowRecentEntry {
  at: string;
  page_path: string;
  position: string;
  link_text: string;
}

export interface GoogleFollowClickStats {
  total_clicks: number;
  updated_at: string | null;
  daily: Record<string, number>;
  by_page: Record<string, ShopeePageClickBucket>;
  by_position: Record<string, number>;
  recent: GoogleFollowRecentEntry[];
}

export interface ShopeeClickStats {
  total_clicks: number;
  updated_at: string | null;
  daily: Record<string, number>;
  by_page: Record<string, ShopeePageClickBucket>;
  by_product: Record<string, ShopeeProductClickBucket>;
  recent: ShopeeClickRecentEntry[];
  google_follow: GoogleFollowClickStats;
}

export type ClickTimeframe = 'today' | '7d' | '30d' | 'all';

export function createEmptyGoogleFollowStats(): GoogleFollowClickStats {
  return {
    total_clicks: 0,
    updated_at: null,
    daily: {},
    by_page: {},
    by_position: {},
    recent: [],
  };
}

export function createEmptyShopeeClickStats(): ShopeeClickStats {
  return {
    total_clicks: 0,
    updated_at: null,
    daily: {},
    by_page: {},
    by_product: {},
    recent: [],
    google_follow: createEmptyGoogleFollowStats(),
  };
}

/** Formats a Date into YYYY-MM-DD in Asia/Bangkok (UTC+7) timezone. */
export function getBangkokDateKey(date: Date = new Date()): string {
  const bkkMs = date.getTime() + 7 * 60 * 60 * 1000;
  return new Date(bkkMs).toISOString().slice(0, 10);
}

/** Returns an ordered array (oldest -> newest) of YYYY-MM-DD keys in Bangkok time. */
export function getRecentBangkokDateKeys(days: number, now: Date = new Date()): string[] {
  const keys: string[] = [];
  const baseMs = now.getTime();
  for (let i = days - 1; i >= 0; i -= 1) {
    keys.push(getBangkokDateKey(new Date(baseMs - i * 86400000)));
  }
  return keys;
}

function pruneDailyRecord(
  daily: Record<string, number>,
  keepDays: number,
  now: Date
): Record<string, number> {
  const allowed = new Set(getRecentBangkokDateKeys(keepDays, now));
  const next: Record<string, number> = {};
  for (const [k, v] of Object.entries(daily)) {
    if (allowed.has(k) && typeof v === 'number' && Number.isFinite(v) && v > 0) {
      next[k] = Math.floor(v);
    }
  }
  return next;
}

function sanitizeDailyMap(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(k) && typeof v === 'number' && Number.isFinite(v) && v > 0) {
      out[k] = Math.floor(v);
    }
  }
  return out;
}

export function normalizeShopeeClickStats(raw: unknown): ShopeeClickStats {
  if (!raw || typeof raw !== 'object') {
    return createEmptyShopeeClickStats();
  }
  const obj = raw as Record<string, unknown>;

  const byPage: Record<string, ShopeePageClickBucket> = {};
  if (obj.by_page && typeof obj.by_page === 'object') {
    for (const [path, val] of Object.entries(obj.by_page as Record<string, unknown>)) {
      if (!val || typeof val !== 'object') continue;
      const b = val as Record<string, unknown>;
      const count = typeof b.count === 'number' && Number.isFinite(b.count) ? Math.floor(b.count) : 0;
      if (count <= 0) continue;
      byPage[path] = {
        count,
        last_clicked_at: typeof b.last_clicked_at === 'string' ? b.last_clicked_at : '',
        daily: sanitizeDailyMap(b.daily),
      };
    }
  }

  const byProduct: Record<string, ShopeeProductClickBucket> = {};
  if (obj.by_product && typeof obj.by_product === 'object') {
    for (const [slug, val] of Object.entries(obj.by_product as Record<string, unknown>)) {
      if (!val || typeof val !== 'object') continue;
      const b = val as Record<string, unknown>;
      const count = typeof b.count === 'number' && Number.isFinite(b.count) ? Math.floor(b.count) : 0;
      if (count <= 0) continue;
      byProduct[slug] = {
        slug: typeof b.slug === 'string' && b.slug.trim() ? b.slug.trim() : slug,
        ...(typeof b.model_name === 'string' && b.model_name.trim()
          ? { model_name: b.model_name.trim() }
          : {}),
        count,
        last_clicked_at: typeof b.last_clicked_at === 'string' ? b.last_clicked_at : '',
        daily: sanitizeDailyMap(b.daily),
      };
    }
  }

  const recent: ShopeeClickRecentEntry[] = Array.isArray(obj.recent)
    ? obj.recent
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .slice(0, MAX_RECENT_CLICKS)
        .map((item) => ({
          at: typeof item.at === 'string' ? item.at : '',
          page_path: typeof item.page_path === 'string' ? item.page_path : '/',
          product_slug: typeof item.product_slug === 'string' && item.product_slug ? item.product_slug : null,
          ...(typeof item.model_name === 'string' && item.model_name
            ? { model_name: item.model_name }
            : {}),
          link_url: typeof item.link_url === 'string' ? item.link_url : '',
          link_text: typeof item.link_text === 'string' ? item.link_text : '',
        }))
    : [];

  const rawGoogle =
    obj.google_follow && typeof obj.google_follow === 'object'
      ? (obj.google_follow as Record<string, unknown>)
      : null;

  const gfByPage: Record<string, ShopeePageClickBucket> = {};
  if (rawGoogle?.by_page && typeof rawGoogle.by_page === 'object') {
    for (const [path, val] of Object.entries(rawGoogle.by_page as Record<string, unknown>)) {
      if (!val || typeof val !== 'object') continue;
      const b = val as Record<string, unknown>;
      const count = typeof b.count === 'number' && Number.isFinite(b.count) ? Math.floor(b.count) : 0;
      if (count <= 0) continue;
      gfByPage[path] = {
        count,
        last_clicked_at: typeof b.last_clicked_at === 'string' ? b.last_clicked_at : '',
        daily: sanitizeDailyMap(b.daily),
      };
    }
  }

  const gfByPosition: Record<string, number> = {};
  if (rawGoogle?.by_position && typeof rawGoogle.by_position === 'object') {
    for (const [pos, val] of Object.entries(rawGoogle.by_position as Record<string, unknown>)) {
      if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
        gfByPosition[pos] = Math.floor(val);
      }
    }
  }

  const gfRecent: GoogleFollowRecentEntry[] = Array.isArray(rawGoogle?.recent)
    ? rawGoogle.recent
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .slice(0, MAX_RECENT_CLICKS)
        .map((item) => ({
          at: typeof item.at === 'string' ? item.at : '',
          page_path: typeof item.page_path === 'string' ? item.page_path : '/',
          position: typeof item.position === 'string' && item.position ? item.position : 'unknown',
          link_text: typeof item.link_text === 'string' ? item.link_text : '',
        }))
    : [];

  const googleFollow: GoogleFollowClickStats = {
    total_clicks:
      typeof rawGoogle?.total_clicks === 'number' &&
      Number.isFinite(rawGoogle.total_clicks) &&
      rawGoogle.total_clicks > 0
        ? Math.floor(rawGoogle.total_clicks)
        : 0,
    updated_at: typeof rawGoogle?.updated_at === 'string' ? rawGoogle.updated_at : null,
    daily: sanitizeDailyMap(rawGoogle?.daily),
    by_page: gfByPage,
    by_position: gfByPosition,
    recent: gfRecent,
  };

  return {
    total_clicks:
      typeof obj.total_clicks === 'number' && Number.isFinite(obj.total_clicks) && obj.total_clicks > 0
        ? Math.floor(obj.total_clicks)
        : 0,
    updated_at: typeof obj.updated_at === 'string' ? obj.updated_at : null,
    daily: sanitizeDailyMap(obj.daily),
    by_page: byPage,
    by_product: byProduct,
    recent,
    google_follow: googleFollow,
  };
}

export function articleRowToShopeeClickStats(row: Article | null): ShopeeClickStats {
  if (!row || !row.content_mdx) {
    return createEmptyShopeeClickStats();
  }
  try {
    return normalizeShopeeClickStats(JSON.parse(row.content_mdx));
  } catch {
    return createEmptyShopeeClickStats();
  }
}

export function normalizeAffiliateUrl(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  try {
    const u = new URL(trimmed);
    const cleanPath = u.pathname.replace(/\/+$/, '');
    return `${u.hostname.toLowerCase()}${cleanPath}${u.search}`;
  } catch {
    return trimmed.replace(/\/+$/, '').toLowerCase();
  }
}

export function sanitizePagePath(raw: string): string {
  const trimmed = String(raw || '/').trim();
  if (!trimmed.startsWith('/')) return '/';
  const withoutQuery = trimmed.split('?')[0].split('#')[0] || '/';
  const normalized = withoutQuery.length > 1 ? withoutQuery.replace(/\/+$/, '') : '/';
  return normalized.slice(0, 180);
}

export function recordShopeeClickInStats(
  current: ShopeeClickStats,
  input: {
    page_path: string;
    link_url: string;
    link_text: string;
    product_slug?: string | null;
    model_name?: string | null;
    now?: Date;
  }
): ShopeeClickStats {
  const now = input.now || new Date();
  const isoNow = now.toISOString();
  const dateKey = getBangkokDateKey(now);
  const pagePath = sanitizePagePath(input.page_path);
  const productSlug = input.product_slug?.trim() || null;
  const modelName = input.model_name?.trim() || null;
  const linkUrl = String(input.link_url || '').trim().slice(0, 500);
  const linkText = String(input.link_text || '').trim().slice(0, 120);

  // 1. Global totals & daily
  const nextDaily = pruneDailyRecord(
    {
      ...current.daily,
      [dateKey]: (current.daily[dateKey] || 0) + 1,
    },
    MAX_DAILY_RETENTION_DAYS,
    now
  );

  // 2. By page
  const prevPage = current.by_page[pagePath];
  const nextByPage: Record<string, ShopeePageClickBucket> = {
    ...current.by_page,
    [pagePath]: {
      count: (prevPage?.count || 0) + 1,
      last_clicked_at: isoNow,
      daily: pruneDailyRecord(
        {
          ...(prevPage?.daily || {}),
          [dateKey]: (prevPage?.daily?.[dateKey] || 0) + 1,
        },
        MAX_ITEM_DAILY_RETENTION_DAYS,
        now
      ),
    },
  };

  // Cap pages map if very large
  const pageEntries = Object.entries(nextByPage);
  const trimmedByPage: Record<string, ShopeePageClickBucket> =
    pageEntries.length > MAX_PAGES_STORED
      ? Object.fromEntries(
          pageEntries.sort((a, b) => b[1].count - a[1].count).slice(0, MAX_PAGES_STORED)
        )
      : nextByPage;

  // 3. By product (when matched)
  const nextByProduct: Record<string, ShopeeProductClickBucket> = { ...current.by_product };
  if (productSlug) {
    const prevProd = nextByProduct[productSlug];
    nextByProduct[productSlug] = {
      slug: productSlug,
      ...(modelName || prevProd?.model_name
        ? { model_name: modelName || prevProd?.model_name }
        : {}),
      count: (prevProd?.count || 0) + 1,
      last_clicked_at: isoNow,
      daily: pruneDailyRecord(
        {
          ...(prevProd?.daily || {}),
          [dateKey]: (prevProd?.daily?.[dateKey] || 0) + 1,
        },
        MAX_ITEM_DAILY_RETENTION_DAYS,
        now
      ),
    };
  }

  const productEntries = Object.entries(nextByProduct);
  const trimmedByProduct: Record<string, ShopeeProductClickBucket> =
    productEntries.length > MAX_PRODUCTS_STORED
      ? Object.fromEntries(
          productEntries.sort((a, b) => b[1].count - a[1].count).slice(0, MAX_PRODUCTS_STORED)
        )
      : nextByProduct;

  // 4. Recent clicks
  const nextRecent: ShopeeClickRecentEntry[] = [
    {
      at: isoNow,
      page_path: pagePath,
      product_slug: productSlug,
      ...(modelName ? { model_name: modelName } : {}),
      link_url: linkUrl,
      link_text: linkText,
    },
    ...current.recent,
  ].slice(0, MAX_RECENT_CLICKS);

  return {
    total_clicks: current.total_clicks + 1,
    updated_at: isoNow,
    daily: nextDaily,
    by_page: trimmedByPage,
    by_product: trimmedByProduct,
    recent: nextRecent,
    google_follow: current.google_follow || createEmptyGoogleFollowStats(),
  };
}

export function recordGoogleFollowClickInStats(
  current: ShopeeClickStats,
  input: {
    page_path: string;
    position?: string | null;
    link_text?: string;
    now?: Date;
  }
): ShopeeClickStats {
  const now = input.now || new Date();
  const isoNow = now.toISOString();
  const dateKey = getBangkokDateKey(now);
  const pagePath = sanitizePagePath(input.page_path);
  const position = (input.position || 'unknown').trim().toLowerCase().slice(0, 32) || 'unknown';
  const linkText = String(input.link_text || '').trim().slice(0, 120);

  const gf = current.google_follow || createEmptyGoogleFollowStats();

  const nextDaily = pruneDailyRecord(
    {
      ...gf.daily,
      [dateKey]: (gf.daily[dateKey] || 0) + 1,
    },
    MAX_DAILY_RETENTION_DAYS,
    now
  );

  const prevPage = gf.by_page[pagePath];
  const nextByPage: Record<string, ShopeePageClickBucket> = {
    ...gf.by_page,
    [pagePath]: {
      count: (prevPage?.count || 0) + 1,
      last_clicked_at: isoNow,
      daily: pruneDailyRecord(
        {
          ...(prevPage?.daily || {}),
          [dateKey]: (prevPage?.daily?.[dateKey] || 0) + 1,
        },
        MAX_ITEM_DAILY_RETENTION_DAYS,
        now
      ),
    },
  };

  const pageEntries = Object.entries(nextByPage);
  const trimmedByPage: Record<string, ShopeePageClickBucket> =
    pageEntries.length > MAX_PAGES_STORED
      ? Object.fromEntries(
          pageEntries.sort((a, b) => b[1].count - a[1].count).slice(0, MAX_PAGES_STORED)
        )
      : nextByPage;

  const nextByPosition: Record<string, number> = {
    ...gf.by_position,
    [position]: (gf.by_position[position] || 0) + 1,
  };

  const nextRecent: GoogleFollowRecentEntry[] = [
    {
      at: isoNow,
      page_path: pagePath,
      position,
      link_text: linkText,
    },
    ...gf.recent,
  ].slice(0, MAX_RECENT_CLICKS);

  return {
    ...current,
    google_follow: {
      total_clicks: gf.total_clicks + 1,
      updated_at: isoNow,
      daily: nextDaily,
      by_page: trimmedByPage,
      by_position: nextByPosition,
      recent: nextRecent,
    },
  };
}

export function serializeShopeeClickStatsPayload(stats: ShopeeClickStats) {
  return {
    silo: SHOPEE_CLICK_STATS_SILO,
    slug: SHOPEE_CLICK_STATS_SLUG,
    title: 'Shopee Affiliate Click Analytics',
    target_keyword: null,
    excerpt: 'Internal Shopee affiliate click counter statistics',
    content_mdx: JSON.stringify(stats),
    featured_product_ids: [],
    faqs: [],
    is_indexable: false,
  };
}

export function sumDailyKeys(daily: Record<string, number> | undefined, keys: string[]): number {
  if (!daily) return 0;
  let total = 0;
  for (const k of keys) {
    total += daily[k] || 0;
  }
  return total;
}

export function getBucketCountForTimeframe(
  bucket: { count: number; daily?: Record<string, number> },
  timeframe: ClickTimeframe,
  now: Date = new Date()
): number {
  if (timeframe === 'all') return bucket.count;
  if (timeframe === 'today') return sumDailyKeys(bucket.daily, [getBangkokDateKey(now)]);
  if (timeframe === '7d') return sumDailyKeys(bucket.daily, getRecentBangkokDateKeys(7, now));
  return sumDailyKeys(bucket.daily, getRecentBangkokDateKeys(30, now));
}
