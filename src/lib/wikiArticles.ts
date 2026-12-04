import { Article, FaqItem } from '@/types/database';
import type { WikiArticle } from '@/lib/data';

export const WIKI_CATEGORY_LABELS: Record<WikiArticle['category'], string> = {
  buying_guide: 'แนะนำรุ่น & จัดอันดับ',
  general: 'บทความทั่วไป & ความรู้',
  measurement: 'วิธีวัดขนาดประตู',
  installation: 'การติดตั้งหน้างาน',
  troubleshooting: 'แก้ปัญหาเฉพาะหน้า',
  battery_maintenance: 'แบตเตอรี่และไฟสำรอง',
};

export interface WikiStepInput {
  step_number: number;
  title: string;
  instruction: string;
  caution?: string;
}

export interface SerializedWikiBody {
  category: WikiArticle['category'];
  cover_image?: string | null;
  content: string;
  steps: WikiStepInput[];
  show_blueprint?: boolean;
  product_notes?: Record<string, string>;
}

export interface WikiWithMeta extends WikiArticle {
  cover_image?: string | null;
  target_keyword?: string | null;
  is_indexable?: boolean;
  show_blueprint?: boolean;
  featured_product_ids: string[];
  product_notes?: Record<string, string>;
}

export function articleRowToWiki(row: Article): WikiWithMeta | null {
  if (!row || row.silo !== 'wiki') return null;

  let parsedBody: Partial<SerializedWikiBody> = {};
  try {
    parsedBody = JSON.parse(row.content_mdx || '{}') as Partial<SerializedWikiBody>;
  } catch {
    parsedBody = {
      category: 'general',
      content: row.content_mdx || '',
      steps: [],
    };
  }

  const category = parsedBody.category || 'troubleshooting';
  const featuredIds = Array.isArray(row.featured_product_ids)
    ? row.featured_product_ids.map((id) => String(id).trim()).filter(Boolean)
    : [];

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category,
    cover_image: parsedBody.cover_image?.trim() || null,
    excerpt: row.excerpt || '',
    content: parsedBody.content || '',
    featured_product_ids: featuredIds,
    product_notes:
      parsedBody.product_notes && typeof parsedBody.product_notes === 'object'
        ? parsedBody.product_notes
        : {},
    steps: Array.isArray(parsedBody.steps) ? parsedBody.steps : [],
    faqs: Array.isArray(row.faqs) ? (row.faqs as FaqItem[]) : [],
    updated_at: row.updated_at,
    target_keyword: row.target_keyword,
    is_indexable: row.is_indexable,
    show_blueprint: parsedBody.show_blueprint ?? category === 'measurement',
  };
}

export function serializeWikiArticlePayload(input: {
  slug: string;
  title: string;
  target_keyword?: string | null;
  category: WikiArticle['category'];
  cover_image?: string | null;
  excerpt: string;
  content: string;
  featured_product_ids?: string[];
  product_notes?: Record<string, string>;
  steps: WikiStepInput[];
  faqs: FaqItem[];
  show_blueprint?: boolean;
  is_indexable?: boolean;
}) {
  const cleanSteps = input.steps
    .filter((st) => st.title.trim() || st.instruction.trim())
    .map((st, idx) => ({
      step_number: idx + 1,
      title: st.title.trim(),
      instruction: st.instruction.trim(),
      ...(st.caution?.trim() ? { caution: st.caution.trim() } : {}),
    }));

  const uniqueProductIds: string[] = [];
  const seenIds = new Set<string>();
  for (const rawId of input.featured_product_ids || []) {
    const cleanId = String(rawId || '').trim();
    if (cleanId && !seenIds.has(cleanId)) {
      seenIds.add(cleanId);
      uniqueProductIds.push(cleanId);
    }
  }

  const cleanProductNotes: Record<string, string> = {};
  if (input.product_notes && typeof input.product_notes === 'object') {
    for (const id of uniqueProductIds) {
      const note = String(input.product_notes[id] || '').trim();
      if (note) {
        cleanProductNotes[id] = note;
      }
    }
  }

  const cleanCoverImage = input.cover_image?.trim() || '';

  const bodyJson: SerializedWikiBody = {
    category: input.category,
    ...(cleanCoverImage ? { cover_image: cleanCoverImage } : {}),
    content: input.content.trim(),
    steps: cleanSteps,
    show_blueprint: Boolean(input.show_blueprint),
    ...(Object.keys(cleanProductNotes).length > 0 ? { product_notes: cleanProductNotes } : {}),
  };

  return {
    silo: 'wiki',
    slug: input.slug,
    title: input.title.trim(),
    target_keyword: input.target_keyword?.trim() || null,
    excerpt: input.excerpt.trim() || null,
    content_mdx: JSON.stringify(bodyJson),
    featured_product_ids: uniqueProductIds,
    faqs: input.faqs.filter((f) => f.question.trim() && f.answer.trim()),
    is_indexable: input.is_indexable !== false,
  };
}

export function mergeWikiArticles(
  dbList: WikiWithMeta[],
  sampleList: WikiArticle[]
): WikiWithMeta[] {
  const bySlug = new Map<string, WikiWithMeta>();
  for (const item of dbList) {
    bySlug.set(item.slug, item);
  }
  for (const sample of sampleList) {
    if (!bySlug.has(sample.slug)) {
      bySlug.set(sample.slug, {
        ...sample,
        featured_product_ids: sample.featured_product_ids || [],
        product_notes: {},
        is_indexable: true,
        show_blueprint: sample.category === 'measurement',
      });
    }
  }
  return Array.from(bySlug.values());
}
