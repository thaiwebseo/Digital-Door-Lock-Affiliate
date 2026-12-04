import { Article, FaqItem } from '@/types/database';
import type { ComparisonArticle } from '@/lib/data';

export interface ComparisonPointInput {
  category: string;
  product_a_spec: string;
  product_b_spec: string;
  verdict: string;
}

export interface SerializedCompareBody {
  winner_id: string | null;
  winner_reason: string;
  comparison_points: ComparisonPointInput[];
}

export interface ComparisonWithMeta extends ComparisonArticle {
  target_keyword?: string | null;
  is_indexable?: boolean;
}

export function articleRowToComparison(row: Article): ComparisonWithMeta | null {
  if (!row || row.silo !== 'compare') return null;

  const productAId = row.featured_product_ids?.[0] || '';
  const productBId = row.featured_product_ids?.[1] || '';

  let parsedBody: Partial<SerializedCompareBody> = {};
  try {
    parsedBody = JSON.parse(row.content_mdx || '{}') as Partial<SerializedCompareBody>;
  } catch {
    parsedBody = {};
  }

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    product_a_id: productAId,
    product_b_id: productBId,
    winner_id: parsedBody.winner_id || null,
    winner_reason: parsedBody.winner_reason || '',
    summary: row.excerpt || '',
    comparison_points: Array.isArray(parsedBody.comparison_points)
      ? parsedBody.comparison_points
      : [],
    faqs: Array.isArray(row.faqs) ? (row.faqs as FaqItem[]) : [],
    updated_at: row.updated_at,
    target_keyword: row.target_keyword,
    is_indexable: row.is_indexable,
  };
}

export function serializeComparisonArticlePayload(input: {
  slug: string;
  title: string;
  target_keyword?: string | null;
  summary: string;
  product_a_id: string;
  product_b_id: string;
  winner_id?: string | null;
  winner_reason: string;
  comparison_points: ComparisonPointInput[];
  faqs: FaqItem[];
  is_indexable?: boolean;
}) {
  const bodyJson: SerializedCompareBody = {
    winner_id: input.winner_id || null,
    winner_reason: input.winner_reason.trim(),
    comparison_points: input.comparison_points.filter(
      (pt) => pt.category.trim() || pt.product_a_spec.trim() || pt.product_b_spec.trim()
    ),
  };

  return {
    silo: 'compare',
    slug: input.slug,
    title: input.title.trim(),
    target_keyword: input.target_keyword?.trim() || null,
    excerpt: input.summary.trim() || null,
    content_mdx: JSON.stringify(bodyJson),
    featured_product_ids: [input.product_a_id, input.product_b_id].filter(Boolean),
    faqs: input.faqs.filter((f) => f.question.trim() && f.answer.trim()),
    is_indexable: input.is_indexable !== false,
  };
}

export function mergeComparisonArticles(
  dbList: ComparisonWithMeta[],
  sampleList: ComparisonArticle[]
): ComparisonWithMeta[] {
  const bySlug = new Map<string, ComparisonWithMeta>();
  for (const item of dbList) {
    bySlug.set(item.slug, item);
  }
  for (const sample of sampleList) {
    if (!bySlug.has(sample.slug)) {
      bySlug.set(sample.slug, { ...sample, is_indexable: true });
    }
  }
  return Array.from(bySlug.values());
}
