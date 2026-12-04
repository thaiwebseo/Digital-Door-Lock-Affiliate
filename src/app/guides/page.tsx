import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { fetchGuideArticles, fetchWikiArticles } from '@/lib/supabase';
import { formatThaiMonthYear } from '@/lib/guideArticles';
import { buildPageMetadata, buildSiteUrl } from '@/lib/site';
import { resolveMediaUrl } from '@/lib/media';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { JsonLd, buildItemListSchema } from '@/components/seo/JsonLd';
import { Badge } from '@/components/ui/Badge';

export const revalidate = 3600;

export const metadata: Metadata = buildPageMetadata({
  title: 'คู่มือเลือกซื้อและจัดอันดับกลอนประตูดิจิตอล ปี 2026 | DoorLockSpec',
  description:
    'รวมบทความจัดอันดับกลอนประตูดิจิตอลยอดนิยม ปี 2026 ครบทุกโจทย์ ทั้งกลอนคอนโด รุ่นสแกนใบหน้า 3D รุ่นงบ 5,000 บาท และบานเลื่อนมีมุ้งลวด อ้างอิงสเปกจริงและยอดขาย Shopee Mall',
  path: '/guides',
});

export default async function GuidesIndexPage() {
  const [guideArticles, wikiArticles] = await Promise.all([
    fetchGuideArticles(),
    fetchWikiArticles(),
  ]);
  const buyingGuides = wikiArticles.filter((art) => art.category === 'buying_guide');

  const allGuideEntries = [
    ...guideArticles.map((g) => ({
      id: g.id,
      href: `/guides/${g.slug}`,
      title: g.title,
      excerpt: g.excerpt,
      cover_image: resolveMediaUrl(g.cover_image),
      badge: g.badge_label || 'จัดอันดับ 10 รุ่นหลัก',
      meta: `อัปเดต ${g.updated_label || formatThaiMonthYear(g.updated_at)}`,
    })),
    ...buyingGuides.map((art) => ({
      id: art.id,
      href: `/wiki/${art.slug}`,
      title: art.title,
      excerpt: art.excerpt,
      cover_image: resolveMediaUrl(art.cover_image),
      badge:
        art.featured_product_ids.length > 0
          ? `แนะนำ ${art.featured_product_ids.length} รุ่น`
          : 'คู่มือเลือกซื้อ',
      meta: 'อ้างอิงสเปก & ความนิยม Shopee Mall',
    })),
  ];

  const itemListSchema = buildItemListSchema(
    'คู่มือเลือกซื้อและจัดอันดับกลอนประตูดิจิตอล ปี 2026',
    allGuideEntries.map((item, idx) => ({
      position: idx + 1,
      name: item.title,
      url: buildSiteUrl(item.href),
    }))
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10 space-y-8">
      <Breadcrumbs items={[{ label: 'คู่มือและจัดอันดับ', href: '/guides' }]} />

      <JsonLd data={itemListSchema} />

      <header className="bg-white border border-hairline rounded-lg p-6 md:p-8 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="ink">Guides &amp; Top Rankings 2026</Badge>
          <Badge variant="shopee">{allGuideEntries.length} คู่มือจัดอันดับ</Badge>
        </div>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-ink tracking-tight">
          คู่มือเลือกซื้อและจัดอันดับกลอนประตูดิจิตอล
        </h1>
        <p className="text-base text-slate-muted leading-relaxed max-w-3xl">
          รวบรวมบทความจัดอันดับและคัดรุ่นยอดนิยมตามโจทย์การใช้งานจริง ตั้งแต่ประตูคอนโด รุ่นสแกนใบหน้า 3D งบประหยัด 5,000 บาท ไปจนถึงประตูบานเลื่อนมีมุ้งลวด
        </p>
      </header>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {allGuideEntries.map((item) => (
          <Link
            key={item.id}
            href={item.href}
            className="bg-white border border-hairline hover:border-ink rounded-lg overflow-hidden transition-colors flex flex-col justify-between group"
          >
            <div>
              {item.cover_image && (
                <div className="w-full aspect-[1200/630] bg-alabaster border-b border-hairline overflow-hidden">
                  <img
                    src={item.cover_image}
                    alt={item.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                </div>
              )}
              <div className="p-6 pb-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="shopee">{item.badge}</Badge>
                  <span className="font-mono text-sm text-slate-muted">{item.meta}</span>
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-ink group-hover:text-shopee transition-colors leading-snug">
                  {item.title}
                </h2>
                <p className="text-[15px] text-slate-muted leading-relaxed">{item.excerpt}</p>
              </div>
            </div>
            <div className="px-6 pb-6 pt-2">
              <span className="text-[15px] font-semibold text-shopee group-hover:underline">
                เปิดอ่านคู่มือและรุ่นแนะนำ &rarr;
              </span>
            </div>
          </Link>
        ))}
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[15px]">
        <Link
          href="/door-type"
          className="p-5 bg-sand/60 border border-hairline hover:border-ink rounded-lg transition-colors"
        >
          <strong className="text-ink block mb-1">เลือกตามประเภทประตู 4 แบบ &rarr;</strong>
          <span className="text-slate-muted">ประตูไม้คอนโด, บานเลื่อน, กระจกเปลือย และรั้วภายนอก</span>
        </Link>
        <Link
          href="/compare"
          className="p-5 bg-sand/60 border border-hairline hover:border-ink rounded-lg transition-colors"
        >
          <strong className="text-ink block mb-1">เปรียบเทียบรุ่นชนรุ่น &rarr;</strong>
          <span className="text-slate-muted">เลือก 2–3 รุ่นเทียบสเปกความหนาและราคาแบบจุดต่อจุด</span>
        </Link>
        <Link
          href="/wiki"
          className="p-5 bg-sand/60 border border-hairline hover:border-ink rounded-lg transition-colors"
        >
          <strong className="text-ink block mb-1">คลังความรู้ &amp; วิธีวัดประตู &rarr;</strong>
          <span className="text-slate-muted">คู่มือวัดประตู 4 จุด แก้ปัญหาถ่านหมด และระเบียบนิติคอนโด</span>
        </Link>
      </section>
    </div>
  );
}
