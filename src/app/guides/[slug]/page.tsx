import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  fetchGoogleFollowSettings,
  fetchGuideArticles,
  fetchGuideBySlug,
  fetchProducts,
} from '@/lib/supabase';
import { formatThaiMonthYear } from '@/lib/guideArticles';
import { resolveMediaUrl } from '@/lib/media';
import { buildPageMetadata, buildSiteUrl } from '@/lib/site';
import {
  JsonLd,
  buildFaqSchema,
  buildItemListSchema,
  buildTechArticleSchema,
} from '@/components/seo/JsonLd';
import { ArticleHeader } from '@/components/guides/ArticleHeader';
import { QuickTopPicks } from '@/components/guides/QuickTopPicks';
import { DoorCompatibilitySection } from '@/components/door-lock/DoorCompatibilitySection';
import { Accordion } from '@/components/ui/Accordion';
import { ShareButtons } from '@/components/ui/ShareButtons';
import { AdSlot } from '@/components/ads/AdSlot';
import { GoogleFollowSlot } from '@/components/ads/GoogleFollowSlot';
import { ProductWithBrand } from '@/types/database';

export const revalidate = 3600;

export async function generateStaticParams() {
  const guides = await fetchGuideArticles();
  return guides.map((g) => ({ slug: g.slug }));
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const guide = await fetchGuideBySlug(slug);

  if (!guide) {
    return {
      title: 'ไม่พบคู่มือที่ค้นหา | DoorLockSpec',
    };
  }

  const coverUrl = resolveMediaUrl(guide.cover_image);
  const title = `${guide.title} | DoorLockSpec`;
  const description =
    guide.excerpt ||
    'คัดเฉพาะรุ่นยอดนิยมบน Shopee Mall วิเคราะห์ความหนาประตู ระยะบังใบ และข้อควรระวังก่อนติดตั้ง';

  return buildPageMetadata({
    title,
    description,
    path: `/guides/${slug}`,
    type: 'article',
    imageUrl: coverUrl,
    imageAlt: guide.title,
  });
}

export default async function GuidePage({ params }: PageProps) {
  const { slug } = await params;
  const [guide, products, googleSettings] = await Promise.all([
    fetchGuideBySlug(slug),
    fetchProducts(),
    fetchGoogleFollowSettings(),
  ]);

  if (!guide) {
    notFound();
  }

  const coverUrl = resolveMediaUrl(guide.cover_image);
  const updatedLabel = guide.updated_label || formatThaiMonthYear(guide.updated_at);

  // If admin picked custom featured products for this guide, prioritize them for QuickTopPicks
  const productById = new Map(products.map((p) => [p.id, p]));
  const curatedProducts: ProductWithBrand[] = guide.featured_product_ids
    .map((id) => productById.get(id))
    .filter((p): p is ProductWithBrand => Boolean(p));

  const topPickProducts =
    curatedProducts.length > 0
      ? [
          ...curatedProducts,
          ...products.filter((p) => !curatedProducts.some((c) => c.id === p.id)),
        ]
      : products;

  const introParagraphs = guide.intro_content
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const itemListSchema = buildItemListSchema(
    guide.title,
    topPickProducts.slice(0, 10).map((p, index) => ({
      position: index + 1,
      name: p.model_name,
      url: buildSiteUrl(`/products/${p.slug}`),
    }))
  );

  const articleSchema = buildTechArticleSchema({
    headline: guide.title,
    description: guide.excerpt,
    url: buildSiteUrl(`/guides/${slug}`),
    image: coverUrl || undefined,
    articleSection: 'Top Rankings & Buying Guide',
    datePublished: guide.published_at || undefined,
    dateModified: guide.updated_at || undefined,
  });

  const faqSchema = buildFaqSchema(guide.faqs);

  const accordionItems = guide.faqs.map((faq, index) => ({
    id: `faq-${index}`,
    question: faq.question,
    answer: faq.answer,
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10">
      <JsonLd
        data={[itemListSchema, articleSchema, ...(faqSchema ? [faqSchema] : [])]}
      />

      {/* 1. ArticleHeader */}
      <ArticleHeader
        title={guide.title}
        subtitle={guide.subtitle}
        slug={slug}
        updatedAt={updatedLabel}
      />

      <ShareButtons
        url={buildSiteUrl(`/guides/${slug}`)}
        title={`${guide.title} | DoorLockSpec`}
        label="แชร์คู่มือนี้:"
        className="mt-5"
      />

      {/* Optional Custom Cover Image */}
      {coverUrl && (
        <figure className="my-6 overflow-hidden rounded-lg border border-hairline bg-alabaster">
          <img
            src={coverUrl}
            alt={guide.title}
            className="w-full aspect-[1200/630] object-cover"
          />
        </figure>
      )}

      <GoogleFollowSlot
        placement="guide_article"
        position="top"
        settings={googleSettings}
        className="my-6"
      />
      <AdSlot placement="article_top" className="my-6" />

      {/* Spec Introduction */}
      {(guide.intro_heading || introParagraphs.length > 0) && (
        <section className="my-8 bg-white border border-hairline rounded-lg p-6 md:p-8">
          <span className="font-mono text-sm font-semibold text-shopee uppercase tracking-widest block mb-1">
            SPEC &amp; POPULARITY NOTES
          </span>
          {guide.intro_heading && (
            <h2 className="text-lg md:text-xl font-bold text-ink mb-3">
              {guide.intro_heading}
            </h2>
          )}
          <div className="text-base text-slate-muted leading-relaxed space-y-3">
            {introParagraphs.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>
        </section>
      )}

      {/* 2. Quick Top 3 Skim Summary */}
      <QuickTopPicks products={topPickProducts} productNotes={guide.product_notes} />

      <GoogleFollowSlot
        placement="guide_article"
        position="middle"
        settings={googleSettings}
        className="my-8"
      />
      <AdSlot placement="article_mid" className="my-8" />

      {/* 3 & 4. Interactive Spec Filter & Ranked Product Cards */}
      <DoorCompatibilitySection products={topPickProducts} />

      {/* 5. Installation Pre-Check (3 Photo Angles before buying on Shopee) */}
      <section className="my-12 bg-white border border-hairline rounded-lg p-6 md:p-8 lg:p-10">
        <div className="max-w-3xl mb-8">
          <span className="font-mono text-sm uppercase tracking-widest text-shopee font-bold block mb-1">
            INSTALLATION PRE-CHECK
          </span>
          <h3 className="text-xl md:text-2xl font-bold text-ink tracking-tight">
            3 จุดที่ต้องถ่ายรูปส่งให้ร้าน Shopee เช็กก่อนกดสั่งซื้อ
          </h3>
          <p className="text-base text-slate-muted mt-2 leading-relaxed">
            เพื่อความแม่นยำ 100% ป้องกันปัญหาช่างมาถึงหน้างานแล้วใส่ไม่ได้ หรือต้องเจาะแก้รอยเดิม กรุณาถ่าย 3 มุมนี้ส่งในแชทร้านก่อนชำระเงิน
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
          <div className="p-5 bg-alabaster border border-hairline rounded-lg">
            <div className="w-8 h-8 rounded bg-ink text-white flex items-center justify-center font-mono font-bold text-base mb-3">
              1
            </div>
            <h4 className="text-base font-bold text-ink mb-1.5">สันขอบประตู (ความหนา &amp; ตลับ)</h4>
            <p className="text-[15px] sm:text-base text-slate-muted leading-relaxed">
              ถ่ายแนวตรงของสันประตูโดยใช้ตลับเมตรทาบวัดความหนา (ต้องไม่น้อยกว่า 35-38 มม.) เพื่อเลือกรุ่นตลับ Mortise ที่ถูกต้อง
            </p>
          </div>

          <div className="p-5 bg-alabaster border border-hairline rounded-lg">
            <div className="w-8 h-8 rounded bg-ink text-white flex items-center justify-center font-mono font-bold text-base mb-3">
              2
            </div>
            <h4 className="text-base font-bold text-ink mb-1.5">ระยะขอบบานถึงบังใบ (Backset)</h4>
            <p className="text-[15px] sm:text-base text-slate-muted leading-relaxed">
              ถ่ายวัดระยะจากขอบสันประตูเข้าไปถึงลวดลายหรือกระจก ต้องมีพื้นที่เรียบอย่างน้อย 100-110 มม. สำหรับติดบอดี้กลอน
            </p>
          </div>

          <div className="p-5 bg-alabaster border border-hairline rounded-lg">
            <div className="w-8 h-8 rounded bg-ink text-white flex items-center justify-center font-mono font-bold text-base mb-3">
              3
            </div>
            <h4 className="text-base font-bold text-ink mb-1.5">รูปภาพรวมทั้งบานและบังใบ</h4>
            <p className="text-[15px] sm:text-base text-slate-muted leading-relaxed">
              ถ่ายระยะห่าง 1.5 เมตรให้เห็นทั้งตัวประตู วงกบ และทิศทางการเปิด (เปิดผลักเข้าซ้าย/ขวา หรือเปิดดึงออก)
            </p>
          </div>
        </div>

        <Link
          href="/wiki/door-measurement-guide"
          className="inline-flex items-center gap-2 bg-shopee hover:bg-shopee-hover text-white font-semibold px-5 py-2.5 rounded text-[15px] md:text-base transition-colors"
        >
          <span>เปิดดูคู่มือ 4 จุดวัดขนาดประตูฉบับช่าง</span>
          <span>&rarr;</span>
        </Link>
      </section>

      {/* 6. FAQ Accordion */}
      {accordionItems.length > 0 && (
        <section className="my-12">
          <div className="mb-6">
            <span className="font-mono text-sm font-bold text-shopee uppercase tracking-widest block mb-1">
              FREQUENTLY ASKED QUESTIONS
            </span>
            <h2 className="text-xl md:text-2xl font-bold text-ink tracking-tight">
              คำถามที่พบบ่อยก่อนซื้อกลอนประตูดิจิทัล (FAQ)
            </h2>
            <p className="text-[15px] md:text-base text-slate-muted mt-1">
              รวบรวมข้อสงสัยเกี่ยวกับการติดตั้ง นิติบุคคลคอนโด และการแก้ปัญหาแบตเตอรี่
            </p>
          </div>

          <Accordion items={accordionItems} />
        </section>
      )}

      <GoogleFollowSlot
        placement="guide_article"
        position="bottom"
        settings={googleSettings}
        className="mt-10"
      />
      <AdSlot placement="article_bottom" className="mt-8" />

      {/* 7. Silo Navigation Footer */}
      <nav
        aria-label="Silo Navigation"
        className="mt-12 pt-8 border-t border-hairline grid grid-cols-1 sm:grid-cols-3 gap-4 text-[15px]"
      >
        <Link
          href="/door-type/wooden"
          className="p-4 bg-white rounded-lg border border-hairline hover:border-ink transition-colors"
        >
          <span className="font-mono text-sm text-shopee font-semibold uppercase block mb-1">
            SILO 1 / DOOR TYPES
          </span>
          <strong className="block text-ink text-base mb-0.5">แยกตามประเภทประตู</strong>
          <span className="text-slate-muted">รวมรุ่นสำหรับประตูไม้ คอนโด และบานเลื่อน</span>
        </Link>
        <Link
          href="/brands"
          className="p-4 bg-white rounded-lg border border-hairline hover:border-ink transition-colors"
        >
          <span className="font-mono text-sm text-shopee font-semibold uppercase block mb-1">
            SILO 3 / BRANDS
          </span>
          <strong className="block text-ink text-base mb-0.5">รวมแบรนด์ร้านทางการ</strong>
          <span className="text-slate-muted">เทียบสเปกทุกแบรนด์แท้จาก Shopee Mall ประกันศูนย์ไทย</span>
        </Link>
        <Link
          href="/compare"
          className="p-4 bg-white rounded-lg border border-hairline hover:border-ink transition-colors"
        >
          <span className="font-mono text-sm text-shopee font-semibold uppercase block mb-1">
            SILO 4 / COMPARE
          </span>
          <strong className="block text-ink text-base mb-0.5">เทียบรุ่นชนรุ่น</strong>
          <span className="text-slate-muted">เลือก 2–3 รุ่นเปรียบเทียบสเปกและราคาแบบจุดต่อจุด</span>
        </Link>
      </nav>
    </div>
  );
}
