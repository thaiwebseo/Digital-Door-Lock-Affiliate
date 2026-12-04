import type { MetadataRoute } from 'next';
import { SAMPLE_DOOR_TYPES } from '@/lib/data';
import { buildSiteUrl } from '@/lib/site';
import {
  fetchBrands,
  fetchComparisonArticles,
  fetchGuideArticles,
  fetchProducts,
  fetchWikiArticles,
} from '@/lib/supabase';

export const revalidate = 3600;

function toValidDate(value?: string | null, fallback = new Date()): Date {
  if (!value) return fallback;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, brands, comparisons, wikis, guides] = await Promise.all([
    fetchProducts({ includeAccessories: true, inStockOnly: true }),
    fetchBrands(),
    fetchComparisonArticles(),
    fetchWikiArticles(),
    fetchGuideArticles(),
  ]);

  const now = new Date();
  const entries = new Map<string, MetadataRoute.Sitemap[number]>();

  const addEntry = (
    path: string,
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'],
    priority: number,
    lastModified: Date = now
  ) => {
    const url = buildSiteUrl(path);
    entries.set(url, {
      url,
      lastModified,
      changeFrequency,
      priority,
    });
  };

  // Core hub pages
  addEntry('/', 'daily', 1.0);
  addEntry('/products', 'daily', 0.95);
  addEntry('/guides', 'weekly', 0.9);
  addEntry('/door-type', 'weekly', 0.9);
  addEntry('/brands', 'weekly', 0.85);
  addEntry('/compare', 'daily', 0.9);
  addEntry('/accessories', 'weekly', 0.85);
  addEntry('/wiki', 'weekly', 0.9);
  addEntry('/about', 'monthly', 0.6);

  // Silo 1: Door Types
  for (const dt of SAMPLE_DOOR_TYPES) {
    addEntry(`/door-type/${dt.slug}`, 'weekly', 0.85);
  }

  // Silo 2: Ranking Guides
  for (const guide of guides) {
    addEntry(`/guides/${guide.slug}`, 'weekly', 0.9, toValidDate(guide.updated_at, now));
  }

  // Silo 3: Brands
  for (const brand of brands) {
    addEntry(`/brands/${brand.slug}`, 'weekly', 0.8);
  }

  // Silo 4: Comparisons
  for (const cmp of comparisons) {
    addEntry(`/compare/${cmp.slug}`, 'weekly', 0.8);
  }

  // Silo 5: Wiki & Measurement Guides
  for (const wiki of wikis) {
    addEntry(`/wiki/${wiki.slug}`, 'weekly', 0.85);
  }

  // Products & Accessories
  for (const product of products) {
    addEntry(
      `/products/${product.slug}`,
      'weekly',
      0.85,
      toValidDate(product.updated_at, now)
    );
  }

  return Array.from(entries.values());
}
