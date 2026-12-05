import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { MOCK_PRODUCTS } from '@/data/mockProducts';
import {
  fetchComparisonBySlug,
  fetchGoogleFollowSettings,
  fetchProducts,
} from '@/lib/supabase';
import { buildPageMetadata, buildSiteUrl } from '@/lib/site';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import {
  JsonLd,
  buildFaqSchema,
  buildTechArticleSchema,
} from '@/components/seo/JsonLd';
import { SpecTable } from '@/components/door-lock/SpecTable';
import { AffiliateButton } from '@/components/ui/AffiliateButton';
import { Accordion } from '@/components/ui/Accordion';
import { Badge } from '@/components/ui/Badge';
import { ShareButtons } from '@/components/ui/ShareButtons';
import { AdSlot } from '@/components/ads/AdSlot';
import { GoogleFollowSlot } from '@/components/ads/GoogleFollowSlot';

export const revalidate = 3600;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const comparison = await fetchComparisonBySlug(slug);

  if (!comparison) {
    return {
      title: 'ไม่พบคู่เปรียบเทียบที่ค้นหา | Digital Door Lock Specialist',
    };
  }

  const title = `${comparison.title} | สรุปชัดเลือกรุ่นไหนดีกว่ากัน`;
  const description = `${comparison.summary} วิเคราะห์สเปกละเอียด ความต่างของตลับกุญแจ แบตเตอรี่ และความคุ้มค่าราคาบน Shopee`;

  return buildPageMetadata({
    title,
    description,
    path: `/compare/${slug}`,
    type: 'article',
    imageUrl: null,
  });
}

export default async function ComparePage({ params }: PageProps) {
  const { slug } = await params;
  const comparison = await fetchComparisonBySlug(slug);

  if (!comparison) {
    notFound();
  }

  const [liveProducts, googleSettings] = await Promise.all([
    fetchProducts(),
    fetchGoogleFollowSettings(),
  ]);
  const combinedProducts = [...liveProducts, ...MOCK_PRODUCTS];
  const productA = combinedProducts.find((p) => p.id === comparison.product_a_id || p.slug === comparison.product_a_id);
  const productB = combinedProducts.find((p) => p.id === comparison.product_b_id || p.slug === comparison.product_b_id);

  if (!productA || !productB) {
    notFound();
  }

  const articleSchema = buildTechArticleSchema({
    headline: comparison.title,
    description: comparison.summary,
    url: buildSiteUrl(`/compare/${slug}`),
    articleSection: 'Product Comparison',
    dateModified: comparison.updated_at || undefined,
  });

  const faqSchema = buildFaqSchema(comparison.faqs);

  const accordionFaqs = comparison.faqs.map((faq, idx) => ({
    id: `faq-${idx}`,
    question: faq.question,
    answer: faq.answer,
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10 space-y-10">
      <Breadcrumbs
        items={[
          { label: 'เปรียบเทียบรุ่นชนรุ่น', href: '/compare' },
          { label: `${productA.model_name} VS ${productB.model_name}`, href: `/compare/${slug}` },
        ]}
      />

      <JsonLd data={[articleSchema, ...(faqSchema ? [faqSchema] : [])]} />

      {/* Comparison Header */}
      <header className="border-b border-hairline pb-8">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <Badge variant="ink">Silo 4: Head-to-Head Compare</Badge>
          <Badge variant="shopee">รีวิวเปรียบเทียบตรงไปตรงมา</Badge>
        </div>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-ink tracking-tight leading-tight">
          {comparison.title}
        </h1>
        <p className="mt-3 text-base md:text-base text-slate-muted leading-relaxed max-w-3xl">
          {comparison.summary}
        </p>
        <div className="mt-4">
          <Link
            href={`/compare?models=${productA.slug},${productB.slug}`}
            className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-shopee hover:underline"
          >
            <span>เปลี่ยนรุ่นเทียบเองหรือเพิ่มรุ่นที่ 3 ในเครื่องมือเทียบสเปก</span>
            <span>&rarr;</span>
          </Link>
        </div>
        <ShareButtons
          url={buildSiteUrl(`/compare/${slug}`)}
          title={`${comparison.title} | DoorLockSpec`}
          label="แชร์คู่เทียบนี้:"
          compact
          className="mt-4"
        />
      </header>

      <GoogleFollowSlot
        placement="compare_article"
        position="top"
        settings={googleSettings}
      />

      {/* Expert Verdict Banner */}
      <div className="p-5 md:p-6 bg-white border-l-4 border-shopee border-y border-r border-y-hairline border-r-hairline rounded-r-lg">
        <span className="font-mono text-sm font-bold uppercase tracking-wider text-shopee block mb-1">
          EXPERT VERDICT / คำตัดสินของช่างเทคนิค
        </span>
        <p className="text-base md:text-base font-semibold text-ink leading-relaxed">
          {comparison.winner_reason}
        </p>
      </div>

      {/* Side-by-Side Quick Summary Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          { product: productA, label: 'OPTION 01' },
          { product: productB, label: 'OPTION 02' },
        ].map(({ product, label }) => (
          <div
            key={product.id}
            className="bg-white border border-hairline rounded-lg p-5 flex flex-col justify-between"
          >
            <div>
              <div className="flex justify-between items-start mb-2">
                <span className="font-mono text-[15px] font-bold text-slate-muted uppercase">
                  {label}
                </span>
                <span className="font-mono text-lg font-bold text-shopee">
                  ฿{product.price_min.toLocaleString()}
                </span>
              </div>
              <h2 className="text-lg font-bold text-ink mb-3">
                <Link href={`/products/${product.slug}`} className="hover:text-shopee transition-colors">
                  {product.model_name}
                </Link>
              </h2>
              <div className="bg-alabaster border border-hairline p-3.5 rounded text-[15px] space-y-1.5 mb-5">
                <div>
                  <strong className="text-ink">ความหนาประตู:</strong> ขั้นต่ำ{' '}
                  {product.min_door_thickness_mm} มม.
                </div>
                <div>
                  <strong className="text-ink">ระยะขอบประตู:</strong> ขั้นต่ำ{' '}
                  {product.min_stile_width_mm} มม.
                </div>
                <div>
                  <strong className="text-ink">ระบบพลังงาน:</strong> {product.battery_type}
                </div>
              </div>
            </div>
            <AffiliateButton href={product.shopee_aff_url} fullWidth size="md">
              ดูราคา {product.model_name.split(' ')[0]} บน Shopee
            </AffiliateButton>
          </div>
        ))}
      </section>

      {/* SpecTable */}
      <section>
        <h2 className="text-xl md:text-2xl font-bold text-ink mb-4">
          ตารางเทียบสเปกเชิงลึก
        </h2>
        <SpecTable products={[productA, productB]} />
      </section>

      <GoogleFollowSlot
        placement="compare_article"
        position="middle"
        settings={googleSettings}
      />
      <AdSlot placement="article_mid" />

      {/* Point-by-Point Analysis */}
      <section className="space-y-4">
        <h2 className="text-xl md:text-2xl font-bold text-ink mb-2">
          วิเคราะห์ความแตกต่างจุดต่อจุด
        </h2>
        {comparison.comparison_points.map((pt, index) => (
          <div
            key={index}
            className="p-5 bg-white border border-hairline rounded-lg space-y-3"
          >
            <h3 className="font-bold text-base md:text-base text-ink">{pt.category}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[15px] text-slate-muted">
              <div className="p-3 bg-alabaster border border-hairline rounded">
                <strong className="text-ink block mb-0.5">{productA.model_name}:</strong>
                {pt.product_a_spec}
              </div>
              <div className="p-3 bg-alabaster border border-hairline rounded">
                <strong className="text-ink block mb-0.5">{productB.model_name}:</strong>
                {pt.product_b_spec}
              </div>
            </div>
            <div className="text-[15px] bg-sand/70 border border-hairline p-3 rounded text-ink">
              <strong className="text-shopee">ความเห็นช่าง:</strong> {pt.verdict}
            </div>
          </div>
        ))}
      </section>

      {/* FAQ Accordion */}
      <section>
        <h2 className="text-xl md:text-2xl font-bold text-ink mb-4">
          คำถามที่พบบ่อยเกี่ยวกับการเลือกสองรุ่นนี้
        </h2>
        <Accordion items={accordionFaqs} />
      </section>

      <GoogleFollowSlot
        placement="compare_article"
        position="bottom"
        settings={googleSettings}
      />
      <AdSlot placement="article_bottom" />

      {/* Measurement Guide CTA */}
      <div className="p-5 bg-white border border-hairline rounded-lg flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h4 className="font-bold text-base text-ink">
            ยังไม่แน่ใจว่าบานประตูของคุณใส่รุ่นไหนได้?
          </h4>
          <p className="text-[15px] text-slate-muted mt-1">
            ใช้เวลาวัดความหนาและระยะบังใบเพียง 2 นาที เพื่อป้องกันการสั่งซื้อผิดรุ่น
          </p>
        </div>
        <Link
          href="/wiki/door-measurement-guide"
          className="text-[15px] bg-ink hover:bg-shopee text-white px-4 py-2.5 rounded font-semibold transition-colors shrink-0"
        >
          เปิดดูคู่มือวิธีวัดประตู &rarr;
        </Link>
      </div>
    </div>
  );
}
