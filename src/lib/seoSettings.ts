import { Article } from '@/types/database';
import { resolveMediaUrl } from '@/lib/media';
import { SITE_DESCRIPTION } from '@/lib/site';

export const SEO_ANALYTICS_SETTINGS_SLUG = 'seo-analytics-settings';

export const DEFAULT_META_TITLE =
  'LOCKGUIDE.TH | คู่มือเลือกซื้อ Digital Door Lock 2026 ตรงรุ่นประตูไทย';
export const DEFAULT_META_DESCRIPTION = SITE_DESCRIPTION;

export interface SeoAnalyticsSettings {
  ga4_measurement_id: string;
  gtm_container_id: string;
  google_site_verification: string;
  bing_site_verification: string;
  og_image_url: string;
  site_logo_url: string;
  favicon_url: string;
  meta_title: string;
  meta_description: string;
  track_affiliate_clicks: boolean;
  updated_at?: string;
}

export function getEnvFallbackSeoSettings(): SeoAnalyticsSettings {
  return {
    ga4_measurement_id: sanitizeGa4Id(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || ''),
    gtm_container_id: sanitizeGtmId(process.env.NEXT_PUBLIC_GTM_ID || ''),
    google_site_verification: extractVerificationCode(
      process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || ''
    ),
    bing_site_verification: extractVerificationCode(
      process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION || ''
    ),
    og_image_url: resolveMediaUrl(process.env.NEXT_PUBLIC_OG_IMAGE_URL || '') || '',
    site_logo_url: resolveMediaUrl(process.env.NEXT_PUBLIC_SITE_LOGO_URL || '') || '',
    favicon_url: resolveMediaUrl(process.env.NEXT_PUBLIC_FAVICON_URL || '') || '',
    meta_title: (process.env.NEXT_PUBLIC_META_TITLE || '').trim(),
    meta_description: (process.env.NEXT_PUBLIC_META_DESCRIPTION || '').trim(),
    track_affiliate_clicks: true,
  };
}

/** Extracts raw token even if the user pastes the full <meta name="..." content="..." /> tag */
export function extractVerificationCode(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  const metaMatch = trimmed.match(/content\s*=\s*["']([^"']+)["']/i);
  if (metaMatch?.[1]) return metaMatch[1].trim();
  return trimmed.replace(/^google-site-verification=/i, '').trim();
}

export function sanitizeGa4Id(raw: string): string {
  const cleaned = String(raw || '').trim().toUpperCase();
  if (!cleaned) return '';
  const m = cleaned.match(/G-[A-Z0-9]{4,20}/);
  return m ? m[0] : cleaned.replace(/[^A-Z0-9-]/g, '');
}

export function sanitizeGtmId(raw: string): string {
  const cleaned = String(raw || '').trim().toUpperCase();
  if (!cleaned) return '';
  const m = cleaned.match(/GTM-[A-Z0-9]{4,16}/);
  return m ? m[0] : cleaned.replace(/[^A-Z0-9-]/g, '');
}

export function normalizeSeoSettings(
  input: Partial<SeoAnalyticsSettings> | null | undefined,
  withEnvFallback = true
): SeoAnalyticsSettings {
  const envFallback = withEnvFallback
    ? getEnvFallbackSeoSettings()
    : {
        ga4_measurement_id: '',
        gtm_container_id: '',
        google_site_verification: '',
        bing_site_verification: '',
        og_image_url: '',
        site_logo_url: '',
        favicon_url: '',
        meta_title: '',
        meta_description: '',
        track_affiliate_clicks: true,
      };

  const ga4 = sanitizeGa4Id(input?.ga4_measurement_id || '') || envFallback.ga4_measurement_id;
  const gtm = sanitizeGtmId(input?.gtm_container_id || '') || envFallback.gtm_container_id;
  const googleVerify =
    extractVerificationCode(input?.google_site_verification || '') ||
    envFallback.google_site_verification;
  const bingVerify =
    extractVerificationCode(input?.bing_site_verification || '') ||
    envFallback.bing_site_verification;
  const rawOg = String(input?.og_image_url || '').trim();
  const ogImage = (rawOg ? resolveMediaUrl(rawOg) || rawOg : '') || envFallback.og_image_url;
  const rawLogo = String(input?.site_logo_url || '').trim();
  const siteLogo =
    (rawLogo ? resolveMediaUrl(rawLogo) || rawLogo : '') || envFallback.site_logo_url;
  const rawFavicon = String(input?.favicon_url || '').trim();
  const favicon =
    (rawFavicon ? resolveMediaUrl(rawFavicon) || rawFavicon : '') || envFallback.favicon_url;
  const metaTitle = String(input?.meta_title || '').trim() || envFallback.meta_title;
  const metaDescription =
    String(input?.meta_description || '').trim() || envFallback.meta_description;

  return {
    ga4_measurement_id: ga4,
    gtm_container_id: gtm,
    google_site_verification: googleVerify,
    bing_site_verification: bingVerify,
    og_image_url: ogImage,
    site_logo_url: siteLogo,
    favicon_url: favicon,
    meta_title: metaTitle,
    meta_description: metaDescription,
    track_affiliate_clicks: input?.track_affiliate_clicks !== false,
    updated_at: input?.updated_at,
  };
}

export function articleRowToSeoSettings(
  row: Article | null,
  withEnvFallback = true
): SeoAnalyticsSettings {
  if (!row || row.silo !== 'site_settings') {
    return normalizeSeoSettings(null, withEnvFallback);
  }
  try {
    const parsed = JSON.parse(row.content_mdx || '{}') as Partial<SeoAnalyticsSettings>;
    return normalizeSeoSettings({ ...parsed, updated_at: row.updated_at }, withEnvFallback);
  } catch {
    return normalizeSeoSettings(null, withEnvFallback);
  }
}

export function serializeSeoSettingsPayload(input: Partial<SeoAnalyticsSettings>) {
  const rawOg = String(input.og_image_url || '').trim();
  const rawLogo = String(input.site_logo_url || '').trim();
  const rawFavicon = String(input.favicon_url || '').trim();
  const cleaned: SeoAnalyticsSettings = {
    ga4_measurement_id: sanitizeGa4Id(input.ga4_measurement_id || ''),
    gtm_container_id: sanitizeGtmId(input.gtm_container_id || ''),
    google_site_verification: extractVerificationCode(input.google_site_verification || ''),
    bing_site_verification: extractVerificationCode(input.bing_site_verification || ''),
    og_image_url: rawOg ? resolveMediaUrl(rawOg) || rawOg : '',
    site_logo_url: rawLogo ? resolveMediaUrl(rawLogo) || rawLogo : '',
    favicon_url: rawFavicon ? resolveMediaUrl(rawFavicon) || rawFavicon : '',
    meta_title: String(input.meta_title || '').trim(),
    meta_description: String(input.meta_description || '').trim(),
    track_affiliate_clicks: input.track_affiliate_clicks !== false,
  };

  return {
    silo: 'site_settings',
    slug: SEO_ANALYTICS_SETTINGS_SLUG,
    title: 'SEO & Analytics Settings',
    target_keyword: null,
    excerpt: null,
    content_mdx: JSON.stringify(cleaned),
    featured_product_ids: [],
    faqs: [],
    is_indexable: true,
  };
}
