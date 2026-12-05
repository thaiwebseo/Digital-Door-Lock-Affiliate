import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import {
  fetchAdBanners,
  fetchGoogleFollowSettings,
  fetchProducts,
  fetchWikiArticles,
  fetchWikiBySlug,
} from '@/lib/supabase';
import { buildPageMetadata, buildSiteUrl } from '@/lib/site';
import { resolveMediaUrl } from '@/lib/media';
import { WIKI_CATEGORY_LABELS } from '@/lib/wikiArticles';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import {
  JsonLd,
  buildFaqSchema,
  buildItemListSchema,
  buildTechArticleSchema,
} from '@/components/seo/JsonLd';
import { Accordion } from '@/components/ui/Accordion';
import { Badge } from '@/components/ui/Badge';
import { ShareButtons } from '@/components/ui/ShareButtons';
import { DoorBlueprintDiagram } from '@/components/door-lock/DoorBlueprintDiagram';
import { RankedProductCard } from '@/components/door-lock/RankedProductCard';
import { AdBannerGrid, AdSlot } from '@/components/ads/AdSlot';
import { GoogleFollowSlot } from '@/components/ads/GoogleFollowSlot';
import { AdBannerItem } from '@/lib/ads';
import { ProductWithBrand } from '@/types/database';

export const revalidate = 3600;

export async function generateStaticParams() {
  const articles = await fetchWikiArticles();
  return articles.map((a) => ({ slug: a.slug }));
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

/** Renders inline **bold** segments safely as React elements without HTML injection. */
function renderInlineFormatting(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const INLINE_AD_TAG_REGEX = /^\[AD(?::([a-z0-9,\s-]+))?\]$/i;

/** Formats plain editorial prose, ##/### headings, - bullets, and inline [AD] / [AD:slug] slots. */
function renderArticleContent(
  rawContent: string,
  allAds: AdBannerItem[]
): { nodes: React.ReactNode[]; insertedMidAd: boolean } {
  const lines = rawContent.split(/\r?\n/);
  const nodes: React.ReactNode[] = [];
  let bulletBuffer: string[] = [];
  let paragraphBuffer: string[] = [];
  let inlineAdBuffer: AdBannerItem[] = [];
  let hasExplicitAdTag = false;

  const activeAds = allAds.filter((ad) => ad.is_active);
  const midAds = activeAds.filter((ad) => ad.placements.includes('article_mid'));
  const adBySlug = new Map(activeAds.map((ad) => [ad.slug.toLowerCase(), ad]));

  const pushUniqueInlineAd = (ad: AdBannerItem) => {
    if (!inlineAdBuffer.some((existing) => existing.id === ad.id)) {
      inlineAdBuffer.push(ad);
    }
  };

  const flushInlineAds = (keyPrefix: string) => {
    if (inlineAdBuffer.length === 0) return;
    const groupedAds = [...inlineAdBuffer];
    inlineAdBuffer = [];
    nodes.push(
      <AdBannerGrid
        key={`inline-ads-${keyPrefix}-${nodes.length}`}
        ads={groupedAds}
        className="my-4"
      />
    );
  };

  const flushBullets = (keyPrefix: string) => {
    if (bulletBuffer.length === 0) return;
    const items = [...bulletBuffer];
    bulletBuffer = [];
    nodes.push(
      <ul
        key={`ul-${keyPrefix}-${nodes.length}`}
        className="list-disc pl-6 space-y-2 text-base text-slate-muted leading-relaxed"
      >
        {items.map((item, idx) => (
          <li key={idx}>{renderInlineFormatting(item)}</li>
        ))}
      </ul>
    );
  };

  const flushParagraph = (keyPrefix: string) => {
    if (paragraphBuffer.length === 0) return;
    const text = paragraphBuffer.join('\n');
    paragraphBuffer = [];
    nodes.push(
      <p
        key={`p-${keyPrefix}-${nodes.length}`}
        className="text-base text-ink/90 leading-relaxed whitespace-pre-line"
      >
        {renderInlineFormatting(text)}
      </p>
    );
  };

  lines.forEach((rawLine, index) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushBullets(String(index));
      flushParagraph(String(index));
      // Keep inlineAdBuffer open across blank lines so consecutive [AD:...] lines render side-by-side
      return;
    }

    const adTagMatch = trimmed.match(INLINE_AD_TAG_REGEX);
    if (adTagMatch) {
      flushBullets(String(index));
      flushParagraph(String(index));
      hasExplicitAdTag = true;
      const rawSlugs = adTagMatch[1];
      if (rawSlugs) {
        const slugs = rawSlugs
          .split(',')
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean);
        for (const s of slugs) {
          const matched = adBySlug.get(s);
          if (matched) pushUniqueInlineAd(matched);
        }
      } else {
        for (const ad of midAds) {
          pushUniqueInlineAd(ad);
        }
      }
      return;
    }

    flushInlineAds(String(index));

    if (trimmed.startsWith('### ')) {
      flushBullets(String(index));
      flushParagraph(String(index));
      nodes.push(
        <h3
          key={`h3-${index}`}
          className="text-lg md:text-xl font-bold text-ink pt-2"
        >
          {renderInlineFormatting(trimmed.slice(4))}
        </h3>
      );
      return;
    }

    if (trimmed.startsWith('## ')) {
      flushBullets(String(index));
      flushParagraph(String(index));
      nodes.push(
        <h2
          key={`h2-${index}`}
          className="text-xl md:text-2xl font-bold text-ink pt-3 border-t border-hairline first:border-t-0 first:pt-0"
        >
          {renderInlineFormatting(trimmed.slice(3))}
        </h2>
      );
      return;
    }

    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      flushParagraph(String(index));
      bulletBuffer.push(trimmed.slice(2));
      return;
    }

    flushBullets(String(index));
    paragraphBuffer.push(rawLine);
  });

  flushBullets('end');
  flushParagraph('end');
  flushInlineAds('end');

  // Auto-inject article_mid banners in the middle of the content if no manual [AD] tag was placed
  let autoInserted = false;
  if (!hasExplicitAdTag && midAds.length > 0 && nodes.length >= 2) {
    const midIndex = Math.ceil(nodes.length / 2);
    nodes.splice(
      midIndex,
      0,
      <AdBannerGrid key="auto-mid-article-ad" ads={midAds} className="my-5" />
    );
    autoInserted = true;
  }

  return {
    nodes,
    insertedMidAd: hasExplicitAdTag || autoInserted,
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await fetchWikiBySlug(slug);

  if (!article) {
    return {
      title: 'ไม่พบคู่มือที่ค้นหา | Digital Door Lock Specialist',
    };
  }

  const title = `${article.title} | DoorLockSpec`;
  const coverImageUrl = resolveMediaUrl(article.cover_image);

  return buildPageMetadata({
    title,
    description: article.excerpt,
    path: `/wiki/${slug}`,
    type: 'article',
    imageUrl: coverImageUrl,
    imageAlt: article.title,
  });
}

export default async function WikiPage({ params }: PageProps) {
  const { slug } = await params;
  const [article, allAds, googleSettings] = await Promise.all([
    fetchWikiBySlug(slug),
    fetchAdBanners({ activeOnly: true }),
    fetchGoogleFollowSettings(),
  ]);

  if (!article) {
    notFound();
  }

  const hasSidebarAds = allAds.some((ad) => ad.placements.includes('article_sidebar'));
  const hasSidebarGoogle =
    googleSettings.enabled &&
    googleSettings.placements.includes('wiki_article') &&
    googleSettings.positions.includes('sidebar');
  const hasRightSidebar = hasSidebarAds || hasSidebarGoogle;

  const featuredProducts: ProductWithBrand[] =
    article.featured_product_ids.length > 0
      ? await fetchProducts({ includeAccessories: true, inStockOnly: false }).then((all) => {
          const byId = new Map(all.map((p) => [p.id, p]));
          return article.featured_product_ids
            .map((id) => byId.get(id))
            .filter((p): p is ProductWithBrand => Boolean(p));
        })
      : [];

  const schemas: Record<string, unknown>[] = [];

  const coverImageUrl = resolveMediaUrl(article.cover_image);

  const articleSchema = buildTechArticleSchema({
    headline: article.title,
    description: article.excerpt,
    url: buildSiteUrl(`/wiki/${slug}`),
    image: coverImageUrl || undefined,
    articleSection: WIKI_CATEGORY_LABELS[article.category] || 'Technical Wiki',
    dateModified: article.updated_at || undefined,
  });
  schemas.push(articleSchema);

  if (article.steps.length > 0) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: article.title,
      description: article.excerpt,
      step: article.steps.map((st) => ({
        '@type': 'HowToStep',
        position: st.step_number,
        name: st.title,
        text: st.instruction,
      })),
    });
  }

  if (featuredProducts.length > 0) {
    schemas.push(
      buildItemListSchema(
        article.title,
        featuredProducts.map((p, idx) => ({
          position: idx + 1,
          name: p.model_name,
          url: buildSiteUrl(`/products/${p.slug}`),
        }))
      )
    );
  }

  const faqSchema = buildFaqSchema(article.faqs);
  if (faqSchema) {
    schemas.push(faqSchema);
  }

  const accordionFaqs = article.faqs.map((faq, idx) => ({
    id: `faq-${idx}`,
    question: faq.question,
    answer: faq.answer,
  }));

  const isEditorialGuide =
    article.category === 'buying_guide' || article.category === 'general';

  const renderedBody = article.content
    ? renderArticleContent(article.content, allAds)
    : { nodes: [], insertedMidAd: false };

  return (
    <article className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10 space-y-8">
      <Breadcrumbs
        items={[
          { label: 'คลังความรู้ & บทความ', href: '/wiki' },
          { label: article.title, href: `/wiki/${slug}` },
        ]}
      />

      <JsonLd data={schemas} />

      <div
        className={
          hasRightSidebar
            ? 'grid grid-cols-1 lg:grid-cols-12 gap-8 items-start'
            : 'space-y-8'
        }
      >
        <div className={hasRightSidebar ? 'lg:col-span-8 space-y-8 min-w-0' : 'space-y-8'}>
          {/* Header */}
          <header className="border-b border-hairline pb-8">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <Badge variant="ink">
                {isEditorialGuide
                  ? 'Editorial Guide & Reviews'
                  : 'Knowledge Base & Troubleshooting'}
              </Badge>
              <Badge variant="neutral">
                หมวด: {WIKI_CATEGORY_LABELS[article.category] || article.category}
              </Badge>
              {featuredProducts.length > 0 && (
                <Badge variant="shopee">คัดสรร {featuredProducts.length} รุ่นแนะนำ</Badge>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-ink tracking-tight leading-tight">
              {article.title}
            </h1>
            {article.excerpt && (
              <p className="mt-3 text-base text-slate-muted leading-relaxed">{article.excerpt}</p>
            )}
            <ShareButtons
              url={buildSiteUrl(`/wiki/${slug}`)}
              title={`${article.title} | DoorLockSpec`}
              label="แชร์บทความ:"
              compact
              className="mt-4"
            />
            {coverImageUrl && (
              <figure className="mt-6 overflow-hidden rounded-lg border border-hairline bg-alabaster">
                <img
                  src={coverImageUrl}
                  alt={article.title}
                  className="w-full aspect-[1200/630] object-cover"
                />
              </figure>
            )}
          </header>

          {/* Article Top Ad Slot & Top Google Follow */}
          <GoogleFollowSlot
            placement="wiki_article"
            position="top"
            settings={googleSettings}
          />
          <AdSlot placement="article_top" ads={allAds} />

          {/* AEO Key Takeaways / TL;DR Summary Box */}
          {(featuredProducts.length > 0 || article.steps.length > 0) && (
            <section
              aria-label="สรุปใจความสำคัญของบทความ"
              className="bg-sand/70 border border-hairline rounded-lg p-5 space-y-2.5"
            >
              <span className="font-mono text-sm font-bold text-shopee uppercase tracking-wider block">
                KEY TAKEAWAYS • สรุปคำตอบเร็ว
              </span>
              {article.excerpt && (
                <p className="text-[15px] sm:text-base text-ink leading-relaxed font-medium">
                  {article.excerpt}
                </p>
              )}
              <ul className="list-disc pl-5 text-[15px] text-slate-muted space-y-1">
                {featuredProducts.length > 0 && (
                  <li>
                    คัดสรรครบ{' '}
                    <strong className="text-ink">{featuredProducts.length} รุ่นแนะนำ</strong>{' '}
                    ช่วงราคา{' '}
                    <strong className="text-ink">
                      ฿{Math.min(...featuredProducts.map((p) => p.price_min)).toLocaleString()} – ฿
                      {Math.max(...featuredProducts.map((p) => p.price_min)).toLocaleString()}
                    </strong>{' '}
                    (รุ่นยอดนิยมอันดับ 1: {featuredProducts[0].model_name})
                  </li>
                )}
                {article.steps.length > 0 && (
                  <li>
                    สรุปวิธีปฏิบัติครบ <strong className="text-ink">{article.steps.length} ขั้นตอน</strong>{' '}
                    พร้อมข้อควรระวังจากช่างระบบล็อค
                  </li>
                )}
                {accordionFaqs.length > 0 && (
                  <li>
                    รวมคำตอบสำหรับข้อสงสัยที่พบบ่อย{' '}
                    <strong className="text-ink">{accordionFaqs.length} ข้อ (FAQ)</strong> ด้านล่างบทความ
                  </li>
                )}
              </ul>
            </section>
          )}

          {/* Architectural Blueprint Visual (only when relevant) */}
          {article.show_blueprint && <DoorBlueprintDiagram drawingId="NTS-MEASURE-01" />}

      {/* Main Article Prose */}
      {article.content && (
        <section className="bg-white p-6 md:p-8 rounded-lg border border-hairline space-y-4">
          {renderedBody.nodes}
        </section>
      )}

      {/* Fallback Mid-Article Ad when prose is short/empty and no manual [AD] tag was used */}
      {!renderedBody.insertedMidAd && <AdSlot placement="article_mid" ads={allAds} />}

      {/* Middle Google Preferred Source CTA */}
      <GoogleFollowSlot
        placement="wiki_article"
        position="middle"
        settings={googleSettings}
      />

      {/* Featured Products List (e.g. 10 recommended models in the article) */}
      {featuredProducts.length > 0 && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-hairline pb-3">
            <div>
              <span className="font-mono text-sm font-bold text-shopee uppercase tracking-wider block">
                FEATURED MODELS ({featuredProducts.length} ITEMS)
              </span>
              <h2 className="text-xl md:text-2xl font-bold text-ink">
                รุ่นแนะนำในบทความนี้ ({featuredProducts.length} รุ่น)
              </h2>
            </div>
            <Link
              href={`/compare?models=${featuredProducts
                .slice(0, 3)
                .map((p) => p.slug)
                .join(',')}`}
              className="text-[15px] font-semibold text-shopee hover:underline"
            >
              นำรุ่นแนะนำไปเปรียบเทียบสเปก &rarr;
            </Link>
          </div>

          <div className="space-y-6">
            {featuredProducts.map((product, idx) => (
              <RankedProductCard
                key={product.id}
                product={product}
                rank={idx + 1}
                highlightTitle={article.product_notes?.[product.id] || product.pros[0]}
              />
            ))}
          </div>
        </section>
      )}

      {/* Step-by-Step Instructions (Optional) */}
      {article.steps.length > 0 && (
        <section className="space-y-5">
          <h2 className="text-xl md:text-2xl font-bold text-ink">
            {article.category === 'measurement'
              ? 'ลำดับขั้นตอนการวัดขนาดประตู (Step-by-Step)'
              : 'แนวทางปฏิบัติทีละขั้นตอน (Step-by-Step)'}
          </h2>

          <div className="space-y-4">
            {article.steps.map((st) => (
              <div
                key={st.step_number}
                className="bg-white border border-hairline rounded-lg p-5"
              >
                <div className="flex items-start gap-4">
                  <span className="shrink-0 w-8 h-8 rounded bg-ink text-white font-mono font-bold flex items-center justify-center text-base">
                    {st.step_number}
                  </span>
                  <div className="flex-1">
                    <h3 className="text-base font-bold text-ink mb-2">{st.title}</h3>
                    <p className="text-base text-slate-muted leading-relaxed whitespace-pre-line">
                      {st.instruction}
                    </p>

                    {st.caution && (
                      <div className="mt-3 text-[15px] bg-[#FFFBEB] text-[#92400E] p-3 rounded border border-[#FDE68A] flex items-start gap-2">
                        <span className="font-bold shrink-0">! ข้อควรระวัง:</span>
                        <span>{st.caution}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* FAQ Accordion */}
      {accordionFaqs.length > 0 && (
        <section>
          <h2 className="text-xl md:text-2xl font-bold text-ink mb-4">
            คำถามที่พบบ่อย (FAQ)
          </h2>
          <Accordion items={accordionFaqs} />
        </section>
      )}

      {/* Google Preferred Source CTA */}
      <GoogleFollowSlot
        placement="wiki_article"
        position="bottom"
        settings={googleSettings}
      />

      {/* Article Bottom PR / Ad Cards */}
      <AdSlot placement="article_bottom" ads={allAds} />

      {/* Next Step CTA */}
      <section className="p-6 bg-ink text-white rounded-lg">
        <h3 className="text-lg font-bold mb-2">วัดขนาดประตูเรียบร้อยแล้ว?</h3>
        <p className="text-[15px] md:text-base text-white/80 mb-5">
          ไปดูรุ่นที่เหมาะกับประเภทประตูของคุณ หรือเช็คการจัดอันดับรุ่นที่ดีที่สุดประจำปี
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/guides/best-digital-door-locks-condo"
            className="bg-shopee hover:bg-shopee-hover text-white font-semibold text-[15px] md:text-base px-4 py-2.5 rounded transition-colors"
          >
            ดู 10 กลอนประตูคอนโดยอดนิยม &rarr;
          </Link>
          <Link
            href="/door-type/wooden"
            className="bg-white/10 hover:bg-white/20 text-white text-[15px] md:text-base px-4 py-2.5 rounded transition-colors border border-white/20"
          >
            เลือกตามประเภทประตู
          </Link>
        </div>
      </section>
        </div>

        {hasRightSidebar && (
          <div className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
            <GoogleFollowSlot
              placement="wiki_article"
              position="sidebar"
              settings={googleSettings}
            />
            <AdSlot placement="article_sidebar" ads={allAds} />
          </div>
        )}
      </div>
    </article>
  );
}
