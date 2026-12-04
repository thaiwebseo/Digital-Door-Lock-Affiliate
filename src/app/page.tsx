import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import {
  fetchBrands,
  fetchGoogleFollowSettings,
  fetchHomeTopPicksSettings,
  fetchProducts,
  fetchSeoAnalyticsSettings,
} from '@/lib/supabase';
import { resolveHomeTopThree } from '@/lib/homeFeatured';
import { DEFAULT_META_DESCRIPTION, DEFAULT_META_TITLE } from '@/lib/seoSettings';
import { buildPageMetadata } from '@/lib/site';
import { JsonLd, buildOrganizationSchema, buildWebSiteSchema } from '@/components/seo/JsonLd';
import { InteractiveDoorFinder } from '@/components/home/InteractiveDoorFinder';
import { HomeComparisonMatrix } from '@/components/home/HomeComparisonMatrix';
import { DoorBlueprintDiagram } from '@/components/door-lock/DoorBlueprintDiagram';
import { AdSlot } from '@/components/ads/AdSlot';
import { GoogleFollowSlot } from '@/components/ads/GoogleFollowSlot';

export const revalidate = 3600; // ISR: อัปเดตข้อมูลจาก Supabase อัตโนมัติทุก 1 ชั่วโมง

export async function generateMetadata(): Promise<Metadata> {
  const seoSettings = await fetchSeoAnalyticsSettings();
  return buildPageMetadata({
    title: seoSettings.meta_title || DEFAULT_META_TITLE,
    description: seoSettings.meta_description || DEFAULT_META_DESCRIPTION,
    path: '/',
    imageUrl: seoSettings.og_image_url || undefined,
  });
}

export default async function HomePage() {
  const [allProducts, brands, googleSettings, homeTopPicks] = await Promise.all([
    fetchProducts({ includeAccessories: true, inStockOnly: true }),
    fetchBrands(),
    fetchGoogleFollowSettings(),
    fetchHomeTopPicksSettings(),
  ]);

  const products = allProducts.filter((p) => p.product_category !== 'accessory');
  const topThree = resolveHomeTopThree(allProducts, homeTopPicks);

  const doorTypesData = [
    {
      slug: 'wooden',
      title: 'ประตูไม้ & บานเปิดทุกประเภท',
      enLabel: 'Wooden / UPVC / Steel',
      specNote: 'ความหนา ≥ 35-40 มม. • ระยะขอบ ≥ 10 ซม.',
      advice: 'ต้องเช็กขนาดตลับเดิม (Mortise Cutout) ว่ากลอนตัวใหม่ครอบรอยเจาะมิดหรือไม่',
      badge: 'รองรับหลากหลายที่สุด',
    },
    {
      slug: 'sliding_double',
      title: 'ประตูบานเลื่อนคู่ (ชนกลาง)',
      enLabel: 'Double Sliding Door',
      specNote: 'เฟรมกว้าง ≥ 4.5 ซม. • ลิ้นล็อค Hook Bolt',
      advice: 'เช็กระยะห่างรอยต่อตรงกลางทั้ง 2 บาน และระยะมุ้งลวดเพื่อไม่ให้มือจับชน',
      badge: 'บานเลื่อนชนกลาง',
    },
    {
      slug: 'sliding_single',
      title: 'ประตูบานเลื่อนเดี่ยว (ชนริม)',
      enLabel: 'Single Sliding Door',
      specNote: 'เฟรมกว้าง ≥ 4.5 ซม. • เขี้ยวเกี่ยวชนวงกบ',
      advice: 'ตรวจสอบความลึกเสาวงกบฝั่งรับสลักและระยะห่างมือจับไม่ให้เบียดผนัง',
      badge: 'บานเลื่อนชนริม',
    },
    {
      slug: 'swing',
      title: 'ประตูบานสวิง',
      enLabel: 'Aluminium & Wood Swing',
      specNote: 'เฟรมกว้าง ≥ 5 ซม. • รองรับทั้งกรอบแคบ/กว้าง',
      advice: 'เช็กความกว้างหน้าเฟรมไม่ให้ชนคิ้วกระจก และชนิดลิ้นล็อคหากเปิดได้ 2 ทาง',
      badge: 'ประตูบานสวิง',
    },
    {
      slug: 'sliding',
      title: 'รวมประตูบานเลื่อน & กรอบแคบ',
      enLabel: 'All Sliding & Narrow Frame',
      specNote: 'เฟรมกว้าง ≥ 5-6 ซม. • ลิ้นล็อค Claw Hook',
      advice: 'ห้ามใช้กลอนบานสวิงธรรมดาเด็ดขาด ต้องใช้ลิ้นเกี่ยว (เขี้ยวคู่) สำหรับบานเลื่อนเท่านั้น',
      badge: 'ตลับ Hook Bolt',
    },
    {
      slug: 'glass',
      title: 'ประตูกระจกบานเปลือย (Frameless)',
      enLabel: 'Frameless Glass Rim',
      specNote: 'กระจกหนา 10-12 มม. • ระบบหนีบ U-Clamp',
      advice: 'ห้ามเจาะกระจกเทมเปอร์เด็ดขาด ต้องใช้ระบบหนีบขอบกระจกด้วยสกรูและกาวแรงยึดสูง',
      badge: 'ไม่ต้องเจาะกระจก',
    },
    {
      slug: 'outdoor',
      title: 'ประตูรั้วภายนอก & กึ่งภายนอก',
      enLabel: 'Weatherproof Gate Lock',
      specNote: 'มาตรฐานกันน้ำ ≥ IP65 • ทนแดดเมืองไทย',
      advice: 'ควรมีหลังคาชายคาบังแดดฝน และเลือกรุ่นที่สแกนปลดล็อคได้ 2 ฝั่งเพื่อความปลอดภัย',
      badge: 'ทนแดดกันฝน',
    },
  ];

  return (
    <div className="flex flex-col w-full">
      <JsonLd data={[buildOrganizationSchema(), buildWebSiteSchema()]} />
      {/* 1. Editorial Architectural Hero Section */}
      <section className="w-full bg-white border-b border-hairline py-12 md:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left: Editorial Authority & Stats */}
            <div className="lg:col-span-7 flex flex-col">
              <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-alabaster border border-hairline text-[15px] font-medium text-slate-muted mb-5">
                <span className="w-1.5 h-1.5 rounded-full bg-shopee" />
                <span>คู่มือเทียบสเปกและจัดอันดับกลอนดิจิตอล • อัปเดต 2026</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-ink tracking-tight leading-[1.15] mb-5">
                เลือก Digital Door Lock{' '}
                <span className="text-shopee block sm:inline">ให้ตรงกับบานประตูของคุณ</span>
              </h1>

              <p className="text-base sm:text-lg text-slate-muted leading-relaxed mb-7 max-w-2xl">
                หมดปัญหาซื้อมาแล้วติดไม่ได้ รอยเจาะไม่ตรง หรือตลับกุญแจไม่พอดี เราสรุปสเปกเครื่องจริง เปรียบเทียบความหนาบานประตู และคัดรุ่นยอดนิยมจากร้านทางการ{' '}
                <strong className="text-ink font-semibold">Shopee Mall</strong> ที่มีบริการช่างติดตั้งและประกันศูนย์ไทยแท้
              </p>

              {/* E-E-A-T Trust Panel */}
              <div className="bg-alabaster p-4 rounded-lg border border-hairline mb-7">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded bg-ink text-white flex items-center justify-center font-mono font-bold text-sm shrink-0">
                    SPEC
                  </div>
                  <div className="flex flex-col">
                    <span className="font-mono text-[15px] font-semibold text-ink uppercase tracking-wide">
                      สรุปและแนะนำจากสเปกเครื่องจริง + ความนิยมบน Shopee
                    </span>
                    <span className="text-[15px] sm:text-base text-slate-muted mt-0.5 leading-relaxed">
                      Spec &amp; Popularity Analysis — รวบรวมสเปกความหนาประตู ตลับกุญแจ เงื่อนไขติดตั้ง และยอดขายร้านทางการ Shopee Mall แบบเป็นกลาง
                    </span>
                  </div>
                </div>
              </div>

              {/* Editorial Stats Bar */}
              <div className="grid grid-cols-3 gap-4 py-4 border-y border-hairline">
                <div>
                  <span className="font-mono text-sm text-slate-muted uppercase tracking-wider block">
                    ฐานข้อมูลสเปก
                  </span>
                  <span className="font-mono text-2xl sm:text-3xl font-bold text-ink tracking-tight">
                    {products.length} รุ่นเด่น
                  </span>
                  <span className="text-[15px] text-slate-muted block">เทียบสเปกและยอดนิยมจริง</span>
                </div>
                <div className="border-l border-hairline pl-4">
                  <span className="font-mono text-sm text-slate-muted uppercase tracking-wider block">
                    แหล่งอ้างอิงราคา
                  </span>
                  <span className="font-mono text-2xl sm:text-3xl font-bold text-shopee tracking-tight">
                    100%
                  </span>
                  <span className="text-[15px] text-slate-muted block">Shopee Mall ศูนย์ไทย</span>
                </div>
                <div className="border-l border-hairline pl-4">
                  <span className="font-mono text-sm text-slate-muted uppercase tracking-wider block">
                    ตรวจประตูก่อนซื้อ
                  </span>
                  <span className="font-mono text-2xl sm:text-3xl font-bold text-ink tracking-tight">
                    4 จุด
                  </span>
                  <span className="text-[15px] text-slate-muted block">ลดโอกาสติดไม่ได้</span>
                </div>
              </div>
            </div>

            {/* Right: Architectural Pre-Check Card */}
            <div className="lg:col-span-5 bg-alabaster border border-hairline rounded-lg p-6 space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-hairline">
                <div>
                  <span className="font-mono text-sm text-shopee font-semibold uppercase tracking-widest block">
                    QUICK START
                  </span>
                  <h2 className="text-base font-bold text-ink">เริ่มต้นเลือกกลอนให้ถูกบานใน 3 ขั้นตอน</h2>
                </div>
                <span className="font-mono text-sm bg-white border border-hairline px-2 py-0.5 rounded text-ink font-semibold">
                  SPEC PROTOCOL
                </span>
              </div>

              <div className="space-y-3 text-[15px] sm:text-base">
                <a
                  href="#finder"
                  className="flex items-start gap-3 p-3.5 bg-white border border-hairline rounded hover:border-ink transition-colors group"
                >
                  <span className="w-6 h-6 rounded bg-ink text-white font-mono text-[15px] font-bold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <div>
                    <strong className="text-ink block group-hover:text-shopee transition-colors">
                      คัดกรองตามประเภทประตูและงบประมาณ
                    </strong>
                    <span className="text-[15px] text-slate-muted">
                      แยกชัดเจนระหว่างประตูไม้ บานเลื่อน กระจก และประตูรั้วภายนอก
                    </span>
                  </div>
                </a>

                <Link
                  href="/wiki/door-measurement-guide"
                  className="flex items-start gap-3 p-3.5 bg-white border border-hairline rounded hover:border-ink transition-colors group"
                >
                  <span className="w-6 h-6 rounded bg-ink text-white font-mono text-[15px] font-bold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <div>
                    <strong className="text-ink block group-hover:text-shopee transition-colors">
                      วัดความหนาและระยะขอบบังใบ (Stile Width)
                    </strong>
                    <span className="text-[15px] text-slate-muted">
                      เช็กความหนา ≥ 35-38 มม. และระยะขอบ ≥ 100 มม. เพื่อไม่ให้ชนวงกบ
                    </span>
                  </div>
                </Link>

                <Link
                  href="/guides/best-digital-door-locks-condo"
                  className="flex items-start gap-3 p-3.5 bg-white border border-hairline rounded hover:border-ink transition-colors group"
                >
                  <span className="w-6 h-6 rounded bg-shopee text-white font-mono text-[15px] font-bold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <div>
                    <strong className="text-ink block group-hover:text-shopee transition-colors">
                      เทียบราคาเฉพาะเครื่อง vs พร้อมช่างติดตั้ง
                    </strong>
                    <span className="text-[15px] text-slate-muted">
                      ดูสรุป 10 อันดับรุ่นยอดนิยมพร้อมลิงก์ร้านค้าทางการ Shopee Mall
                    </span>
                  </div>
                </Link>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
                <a
                  href="#finder"
                  className="flex-1 bg-ink hover:bg-neutral-800 text-white text-[15px] font-semibold py-2.5 px-4 rounded text-center transition-colors"
                >
                  เปิดตัวช่วยค้นหารุ่น &darr;
                </a>
                <Link
                  href="/guides/best-digital-door-locks-condo"
                  className="flex-1 bg-shopee hover:bg-shopee-hover text-white text-[15px] font-semibold py-2.5 px-4 rounded text-center transition-colors"
                >
                  ดู 10 อันดับยอดนิยม &rarr;
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Sections */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16 w-full">
        <GoogleFollowSlot
          placement="home"
          position="top"
          settings={googleSettings}
        />

        {/* 2. Top 3 Curated Recommendations (Wirecutter Verdict Style) */}
        <section id="curated">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 pb-4 border-b border-hairline">
            <div>
              <span className="font-mono text-[15px] font-semibold tracking-wider uppercase text-shopee block mb-1">
                01 / CURATED RECOMMENDATIONS
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
                3 รุ่นแนะนำยอดนิยมประจำปี 2026
              </h2>
            </div>
            <Link
              href="/guides/best-digital-door-locks-condo"
              className="text-[15px] sm:text-base font-semibold text-ink hover:text-shopee transition-colors"
            >
              ดูการจัดอันดับ 10 รุ่นฉบับเต็ม &rarr;
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {topThree.map(({ product, award, highlight }) => (
              <article
                key={product.id}
                className="bg-white border border-hairline rounded-lg p-5 flex flex-col justify-between hover:border-ink transition-colors group"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="font-mono text-sm font-bold uppercase tracking-wider px-2.5 py-1 rounded bg-ink text-white">
                      {award}
                    </span>
                    {product.promo_badge && (
                      <span className="text-sm font-medium px-2.5 py-1 rounded border border-hairline text-slate-muted bg-alabaster">
                        {product.promo_badge}
                      </span>
                    )}
                  </div>

                  <Link
                    href={`/products/${product.slug}`}
                    className="relative block aspect-square bg-alabaster border border-hairline rounded overflow-hidden mb-4"
                  >
                    {product.image_url && (
                      <Image
                        src={product.image_url}
                        alt={product.model_name}
                        fill
                        priority
                        className="object-cover group-hover:scale-105 transition-transform duration-200"
                        sizes="(max-width: 768px) 100vw, 360px"
                      />
                    )}
                  </Link>

                  <span className="font-mono text-sm font-semibold uppercase tracking-wider text-slate-muted">
                    {product.brand?.name}
                  </span>
                  <h3 className="text-lg font-bold text-ink mt-1 mb-2 line-clamp-1">
                    <Link href={`/products/${product.slug}`} className="hover:text-shopee transition-colors">
                      {product.model_name}
                    </Link>
                  </h3>
                  <p className="text-[15px] sm:text-base text-slate-muted leading-relaxed mb-5 line-clamp-2">
                    {highlight}
                  </p>
                </div>

                <div>
                  <div className="grid grid-cols-2 gap-3 p-3 bg-alabaster border border-hairline rounded mb-4 text-[15px]">
                    <div>
                      <span className="text-slate-muted block text-sm">ความหนาประตู</span>
                      <span className="font-mono font-semibold text-ink">
                        ≥ {product.min_door_thickness_mm} มม.
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-muted block text-sm">บริการติดตั้ง</span>
                      <span className="font-semibold text-ink">
                        {product.has_shopee_install ? 'มีช่าง Shopee' : 'เฉพาะเครื่อง'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-hairline">
                    <div>
                      <span className="text-sm text-slate-muted block">ราคาเฉพาะเครื่อง</span>
                      <span className="font-mono text-xl font-bold text-shopee">
                        ฿{product.price_min.toLocaleString()}
                      </span>
                    </div>
                    <a
                      href={product.shopee_aff_url}
                      target="_blank"
                      rel="sponsored nofollow noopener"
                      className="bg-shopee hover:bg-shopee-hover text-white text-[15px] sm:text-base font-semibold px-4 py-2 rounded transition-colors"
                    >
                      เช็กราคา &rarr;
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 3. Interactive Door Compatibility Finder */}
        <InteractiveDoorFinder products={allProducts} brands={brands} />

        {/* Custom PR / Home Banner Slot */}
        <GoogleFollowSlot
          placement="home"
          position="middle"
          settings={googleSettings}
        />
        <AdSlot placement="home_banner" />

        {/* 4. Master Comparison Matrix */}
        <HomeComparisonMatrix products={products} />

        {/* 5. Door Architecture Taxonomy (Silo 1) */}
        <section id="door-guide">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 pb-4 border-b border-hairline gap-4">
            <div>
              <span className="font-mono text-[15px] font-semibold tracking-wider uppercase text-shopee block mb-1">
                02 / DOOR TAXONOMY
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
                คำแนะนำการเลือกตามโครงสร้างบานประตู
              </h2>
            </div>
            <p className="text-[15px] sm:text-base text-slate-muted max-w-md">
              ประเภทของประตูเป็นตัวกำหนดชนิดตลับกุญแจ (Mortise Type) ห้ามเลือกซื้อก่อนวัดขนาดเด็ดขาด
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {doorTypesData.map((d) => (
              <Link
                key={d.slug}
                href={`/door-type/${d.slug}`}
                className="bg-white border border-hairline hover:border-ink rounded-lg p-5 flex flex-col justify-between transition-colors group"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="font-mono text-sm font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-sand border border-hairline text-ink">
                      {d.badge}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-ink group-hover:text-shopee transition-colors mb-1">
                    {d.title}
                  </h3>
                  <p className="font-mono text-sm text-slate-muted uppercase tracking-wider mb-3">
                    {d.enLabel}
                  </p>
                  <p className="text-[15px] font-medium text-ink bg-alabaster border border-hairline px-2.5 py-1.5 rounded mb-3">
                    {d.specNote}
                  </p>
                  <p className="text-[15px] text-slate-muted leading-relaxed mb-4">
                    <strong className="text-ink">คำแนะนำช่าง:</strong> {d.advice}
                  </p>
                </div>

                <div className="pt-3 border-t border-hairline text-[15px] font-semibold text-shopee flex items-center justify-between">
                  <span>ดูรุ่นที่รองรับ</span>
                  <span>&rarr;</span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* 6. Door Measurement Blueprint & 4-Point Checklist */}
        <section id="checklist" className="bg-white border border-hairline rounded-lg p-6 sm:p-8 lg:p-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 pb-4 border-b border-hairline gap-4">
            <div>
              <span className="font-mono text-[15px] font-semibold tracking-wider uppercase text-shopee block mb-1">
                03 / TECHNICAL SPECIFICATION
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
                4 จุดตายที่ต้องวัดด้วยตลับเมตร ก่อนกดสั่งซื้อจาก Shopee
              </h2>
            </div>
            <p className="text-[15px] sm:text-base text-slate-muted max-w-sm">
              กว่า 80% ของเคสที่ติดตั้งไม่ได้ เกิดจากไม่ได้วัดหน้างานจริง สละเวลา 2 นาทีเช็ก 4 จุดนี้
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6">
              <DoorBlueprintDiagram drawingId="NTS-SPEC-024" />
            </div>

            <div className="lg:col-span-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="p-4 bg-alabaster border border-hairline rounded">
                  <span className="font-mono text-sm font-bold text-shopee uppercase block mb-1">
                    POINT 01
                  </span>
                  <h3 className="text-base font-bold text-ink mb-1">ความหนาของบานประตู</h3>
                  <p className="text-[15px] text-slate-muted leading-relaxed">
                    ต้องหนาอย่างน้อย 35–38 มม. ขึ้นไป (ประตูคอนโดส่วนใหญ่ 38 มม. ติดตั้งได้พอดี)
                  </p>
                </div>

                <div className="p-4 bg-alabaster border border-hairline rounded">
                  <span className="font-mono text-sm font-bold text-shopee uppercase block mb-1">
                    POINT 02
                  </span>
                  <h3 className="text-base font-bold text-ink mb-1">ระยะขอบบังใบ (Stile Width)</h3>
                  <p className="text-[15px] text-slate-muted leading-relaxed">
                    วัดจากริมไม้ถึงคิ้วหรือกระจก ต้องกว้างอย่างน้อย 10–12 ซม. เพื่อไม่ให้มือจับชนวงกบ
                  </p>
                </div>

                <div className="p-4 bg-alabaster border border-hairline rounded">
                  <span className="font-mono text-sm font-bold text-shopee uppercase block mb-1">
                    POINT 03
                  </span>
                  <h3 className="text-base font-bold text-ink mb-1">เช็กตลับกุญแจเดิม (Mortise)</h3>
                  <p className="text-[15px] text-slate-muted leading-relaxed">
                    วัดระยะ Backset (60/70 มม.) และดูว่ารอยเจาะลูกบิดเดิมปิดทับได้สนิทหรือไม่
                  </p>
                </div>

                <div className="p-4 bg-alabaster border border-hairline rounded">
                  <span className="font-mono text-sm font-bold text-shopee uppercase block mb-1">
                    POINT 04
                  </span>
                  <h3 className="text-base font-bold text-ink mb-1">เช็กร้าน Shopee Mall แท้</h3>
                  <p className="text-[15px] text-slate-muted leading-relaxed">
                    เลือกร้านค้าทางการหรือตัวแทนศูนย์บริการไทย ไม่ใช่เครื่องหิ้วภาษาจีนที่ขาดประกัน
                  </p>
                </div>
              </div>

              <div className="pt-2">
                <Link
                  href="/wiki/door-measurement-guide"
                  className="inline-flex items-center gap-2 bg-shopee hover:bg-shopee-hover text-white text-[15px] sm:text-base font-semibold px-6 py-3 rounded transition-colors"
                >
                  <span>อ่านวิธีวัดขนาดประตูแบบทีละขั้นตอน (Step-by-Step)</span>
                  <span>&rarr;</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 7. Editorial Transparency & Ethics Strip */}
        <GoogleFollowSlot
          placement="home"
          position="bottom"
          settings={googleSettings}
        />
        <section className="bg-white border border-hairline rounded-lg p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded bg-shopee/10 text-shopee flex items-center justify-center font-mono font-bold text-[15px] shrink-0">
              ETHIC
            </div>
            <div>
              <h3 className="font-mono text-[15px] font-bold text-ink uppercase tracking-wider mb-1">
                นโยบายความเป็นอิสระและจรรยาบรรณการรีวิว (Editorial Transparency)
              </h3>
              <p className="text-[15px] text-slate-muted leading-relaxed max-w-3xl">
                DoorLockSpec วิเคราะห์สเปกและข้อจำกัดหน้างานจริงโดยไม่รับการว่าจ้างจากแบรนด์ ลิงก์ไปยัง Shopee Mall เป็นลิงก์ Affiliate เพื่อสนับสนุนการอัปเดตข้อมูลและคู่มือวัดขนาดฟรีสำหรับผู้อ่าน
              </p>
            </div>
          </div>
          <div className="shrink-0 flex items-center gap-2">
            <span className="font-mono text-sm text-slate-muted uppercase border border-hairline px-2.5 py-1 rounded">
              Shopee Affiliate Partner
            </span>
            <span className="font-mono text-sm text-slate-muted uppercase border border-hairline px-2.5 py-1 rounded">
              Spec Protocol 2026
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
