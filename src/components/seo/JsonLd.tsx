import React from 'react';
import { SITE_NAME, buildSiteUrl, getSiteUrl } from '@/lib/site';

interface JsonLdProps {
  data: Record<string, unknown> | Array<Record<string, unknown>>;
}

/**
 * Server Component สำหรับฝัง JSON-LD Schema ลงในส่วน HTML
 */
export function JsonLd({ data }: JsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

/**
 * Helper สร้าง Organization Schema สำหรับยืนยันตัวตนเว็บไซต์ (E-E-A-T & AI SEO)
 */
export function buildOrganizationSchema() {
  const siteUrl = getSiteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': buildSiteUrl('/#organization'),
    name: SITE_NAME,
    alternateName: ['DoorLockSpec', 'LOCKGUIDE.TH'],
    url: siteUrl,
    publishingPrinciples: buildSiteUrl('/about'),
    description:
      'คู่มือและผลวิเคราะห์สเปกกลอนประตูดิจิตอลเชิงวิศวกรรม วิเคราะห์ความหนาบานประตู ชนิดตลับกุญแจ และชี้เป้าร้านทางการ Shopee Mall',
  };
}

/**
 * Helper สร้าง WebSite Schema สำหรับหน้าแรกและ AI Search
 */
export function buildWebSiteSchema() {
  const siteUrl = getSiteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': buildSiteUrl('/#website'),
    name: SITE_NAME,
    url: siteUrl,
    inLanguage: 'th-TH',
    publisher: {
      '@id': buildSiteUrl('/#organization'),
    },
  };
}

/**
 * Helper สร้าง BreadcrumbList Schema
 */
export function buildBreadcrumbSchema(
  items: { name: string; item: string }[]
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: crumb.item,
    })),
  };
}

/**
 * Helper สร้าง FAQPage Schema (ส่งคืน null หากไม่มีคำถามเพื่อไม่สร้าง Schema ว่าง)
 */
export function buildFaqSchema(
  faqs: { question: string; answer: string }[]
) {
  if (!faqs || faqs.length === 0) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

/**
 * Helper สร้าง ItemList Schema สำหรับหน้า Guides, Door Types, Brands และ Rankings
 */
export function buildItemListSchema(
  title: string,
  items: { name: string; url: string; position: number }[]
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: title,
    numberOfItems: items.length,
    itemListElement: items.map((item) => ({
      '@type': 'ListItem',
      position: item.position,
      name: item.name,
      url: item.url,
    })),
  };
}

/**
 * Helper สร้าง TechArticle Schema สำหรับบทความวิศวกรรม คู่มือ และหน้าเปรียบเทียบ (E-E-A-T & AI SEO)
 */
export function buildTechArticleSchema({
  headline,
  description,
  url,
  image,
  articleSection,
  datePublished = '2026-01-15T00:00:00+07:00',
  dateModified = '2026-11-30T00:00:00+07:00',
}: {
  headline: string;
  description: string;
  url: string;
  image?: string | null;
  articleSection?: string;
  datePublished?: string;
  dateModified?: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline,
    description,
    url,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url,
    },
    inLanguage: 'th-TH',
    ...(articleSection ? { articleSection } : {}),
    ...(image ? { image } : {}),
    datePublished,
    dateModified,
    author: {
      '@type': 'Organization',
      name: 'ทีมรวบรวมและวิเคราะห์สเปก DoorLockSpec Thailand',
      url: getSiteUrl(),
    },
    publisher: {
      '@id': buildSiteUrl('/#organization'),
    },
  };
}

/**
 * Helper สร้าง Product Schema พร้อม Editorial Lab Review (หลีกเลี่ยงตัวเลข user reviewCount สมมติ)
 */
export function buildProductSchema({
  name,
  sku,
  url,
  image,
  description,
  brand,
  priceMin,
  priceMax,
  inStock = true,
  labScore,
}: {
  name: string;
  sku?: string;
  url?: string;
  image?: string | null;
  description: string;
  brand: string;
  priceMin: number;
  priceMax: number;
  inStock?: boolean;
  labScore?: number;
}) {
  const highPrice = Math.max(priceMin, priceMax);
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name,
    ...(sku ? { sku } : {}),
    ...(url ? { url } : {}),
    ...(image ? { image } : {}),
    description,
    brand: {
      '@type': 'Brand',
      name: brand,
    },
    ...(typeof labScore === 'number' && labScore > 0
      ? {
          review: {
            '@type': 'Review',
            author: {
              '@type': 'Organization',
              name: 'DoorLockSpec Thailand',
              url: getSiteUrl(),
            },
            reviewRating: {
              '@type': 'Rating',
              ratingValue: labScore,
              bestRating: 10,
              worstRating: 1,
            },
          },
        }
      : {}),
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'THB',
      lowPrice: priceMin,
      highPrice,
      offerCount: highPrice > priceMin ? 2 : 1,
      availability: inStock
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      ...(url ? { url } : {}),
    },
  };
}
