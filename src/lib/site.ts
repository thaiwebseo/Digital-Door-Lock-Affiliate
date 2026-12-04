import type { Metadata } from 'next';

export const SITE_NAME = 'DoorLockSpec Thailand';
export const SITE_BRAND_SHORT = 'DoorLockSpec';
export const DEFAULT_SITE_URL = 'https://digitaldoorlockth.com';
export const SITE_DESCRIPTION =
  'คู่มือเทียบสเปกและจัดอันดับกลอนประตูดิจิตอล (Smart Door Lock) อ้างอิงจากสเปกเครื่องทางการ ความหนาบานประตู ชนิดตลับกุญแจ และความนิยมบนร้านทางการ Shopee Mall';

/** Returns the normalized site origin from NEXT_PUBLIC_SITE_URL, falling back to DEFAULT_SITE_URL. */
export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return DEFAULT_SITE_URL;
  try {
    return new URL(raw).origin;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

/** Builds an absolute URL on the active site domain for canonical tags, sitemaps, and schemas. */
export function buildSiteUrl(path = '/'): string {
  const base = getSiteUrl();
  if (!path || path === '/') return base;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalized}`;
}

interface BuildPageMetadataOptions {
  title: string;
  description: string;
  path?: string;
  type?: 'website' | 'article';
  imageUrl?: string | null;
  imageAlt?: string;
  imageWidth?: number;
  imageHeight?: number;
  publishedTime?: string;
  modifiedTime?: string;
}

/** Generates consistent canonical, OpenGraph, and Twitter Card metadata for public routes. */
export function buildPageMetadata({
  title,
  description,
  path = '/',
  type = 'website',
  imageUrl,
  imageAlt,
  imageWidth,
  imageHeight,
  publishedTime,
  modifiedTime,
}: BuildPageMetadataOptions): Metadata {
  const url = buildSiteUrl(path);
  const images = imageUrl
    ? [
        {
          url: imageUrl,
          alt: imageAlt || title,
          ...(imageWidth ? { width: imageWidth } : {}),
          ...(imageHeight ? { height: imageHeight } : {}),
        },
      ]
    : undefined;

  return {
    title,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title,
      description,
      type,
      url,
      locale: 'th_TH',
      siteName: SITE_NAME,
      ...(images ? { images } : {}),
      ...(type === 'article' && publishedTime ? { publishedTime } : {}),
      ...(type === 'article' && modifiedTime ? { modifiedTime } : {}),
    },
    twitter: {
      card: images ? 'summary_large_image' : 'summary',
      title,
      description,
      ...(images ? { images: [images[0].url] } : {}),
    },
  };
}
