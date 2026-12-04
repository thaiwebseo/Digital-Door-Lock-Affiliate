import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { fetchWikiArticles } from '@/lib/supabase';
import { buildPageMetadata } from '@/lib/site';
import { resolveMediaUrl } from '@/lib/media';
import { WIKI_CATEGORY_LABELS } from '@/lib/wikiArticles';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { Badge } from '@/components/ui/Badge';
import { DoorBlueprintDiagram } from '@/components/door-lock/DoorBlueprintDiagram';

export const revalidate = 3600;

export const metadata: Metadata = buildPageMetadata({
  title: 'คลังความรู้และวิธีวัดขนาดประตู Digital Door Lock | DoorLockSpec',
  description:
    'คู่มือช่างเทคนิค: วิธีวัดขนาดประตู 4 จุดก่อนซื้อกลอนดิจิตอล, วิธีกู้ฉุกเฉินเมื่อถ่านหมด, เช็คระยะ Backset และขอบบังใบ ป้องกันปัญหาซื้อผิดรุ่น',
  path: '/wiki',
});

export default async function WikiIndexPage() {
  const articles = await fetchWikiArticles();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10 space-y-8">
      <Breadcrumbs items={[{ label: 'คลังความรู้ & วิธีวัดขนาดประตู', href: '/wiki' }]} />

      <header className="bg-white border border-hairline rounded-lg p-6 md:p-8 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="ink">Knowledge Base &amp; Technical Wiki</Badge>
          <Badge variant="shopee">{articles.length} บทความและคู่มือสรุปสเปก</Badge>
        </div>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-ink tracking-tight">
          คลังความรู้และคู่มือแก้ปัญหาประตูดิจิตอล
        </h1>
        <p className="text-base text-slate-muted leading-relaxed max-w-3xl">
          รวมคู่มือวัดขนาดประตูก่อนสั่งซื้อ วิธีแก้ปัญหาฉุกเฉินเมื่อถ่านหมด และการดูแลรักษาตลับกลไกจากช่างระบบล็อค
        </p>
      </header>

      {/* Featured Blueprint Quick Guide */}
      <section className="bg-white border border-hairline rounded-lg p-5 md:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-mono text-sm font-bold text-shopee uppercase block">
              MUST-READ GUIDE
            </span>
            <h2 className="text-xl font-bold text-ink">
              แผนภาพจุดวัดขนาดประตูมาตรฐาน 6068
            </h2>
          </div>
          <Link
            href="/wiki/door-measurement-guide"
            className="bg-shopee hover:bg-shopee-hover text-white text-[15px] font-semibold px-4 py-2 rounded transition-colors"
          >
            อ่านคู่มือวัด 4 ขั้นตอนฉบับเต็ม &rarr;
          </Link>
        </div>
        <DoorBlueprintDiagram />
      </section>

      {/* Wiki Articles List */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-ink">บทความความรู้ทั้งหมด ({articles.length})</h2>
        <div className="grid grid-cols-1 gap-4">
          {articles.map((art) => {
            const coverUrl = resolveMediaUrl(art.cover_image);
            return (
            <Link
              key={art.id}
              href={`/wiki/${art.slug}`}
              className="bg-white border border-hairline hover:border-ink rounded-lg p-5 transition-colors flex flex-col sm:flex-row gap-5 items-start group"
            >
              {coverUrl && (
                <div className="w-full sm:w-56 aspect-[1200/630] rounded-md border border-hairline overflow-hidden bg-alabaster shrink-0">
                  <img
                    src={coverUrl}
                    alt={art.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                </div>
              )}
              <div className="flex-1 min-w-0 space-y-2 w-full">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="neutral">
                      หมวด: {WIKI_CATEGORY_LABELS[art.category] || art.category}
                    </Badge>
                    {art.featured_product_ids.length > 0 && (
                      <Badge variant="shopee">
                        แนะนำ {art.featured_product_ids.length} รุ่น
                      </Badge>
                    )}
                  </div>
                  <span className="text-[15px] font-semibold text-shopee group-hover:underline">
                    เปิดอ่านบทความ &rarr;
                  </span>
                </div>
                <h3 className="text-lg font-bold text-ink group-hover:text-shopee transition-colors">
                  {art.title}
                </h3>
                <p className="text-[15px] text-slate-muted leading-relaxed">{art.excerpt}</p>
              </div>
            </Link>
            );
          })}
        </div>
      </section>

      {/* Cross Navigation */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link
          href="/door-type"
          className="p-5 bg-sand/60 border border-hairline hover:border-ink rounded-lg transition-colors"
        >
          <span className="font-mono text-sm font-bold text-shopee block mb-1">NEXT STEP 01</span>
          <div className="font-bold text-base text-ink">เลือกกลอนตามประเภทประตู 4 แบบ &rarr;</div>
        </Link>
        <Link
          href="/compare"
          className="p-5 bg-sand/60 border border-hairline hover:border-ink rounded-lg transition-colors"
        >
          <span className="font-mono text-sm font-bold text-shopee block mb-1">NEXT STEP 02</span>
          <div className="font-bold text-base text-ink">นำรุ่นที่เล็งไว้มาเปรียบเทียบสเปก &rarr;</div>
        </Link>
      </div>
    </div>
  );
}
