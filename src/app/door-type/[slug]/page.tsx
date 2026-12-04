import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { SAMPLE_DOOR_TYPES } from '@/lib/data';
import { fetchGoogleFollowSettings, fetchProductsByDoorType } from '@/lib/supabase';
import { buildPageMetadata, buildSiteUrl } from '@/lib/site';
import { DoorTypeOption } from '@/types/database';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import {
  JsonLd,
  buildFaqSchema,
  buildItemListSchema,
  buildTechArticleSchema,
} from '@/components/seo/JsonLd';
import { ProductCard } from '@/components/door-lock/ProductCard';
import { SpecTable } from '@/components/door-lock/SpecTable';
import { Accordion } from '@/components/ui/Accordion';
import { Badge } from '@/components/ui/Badge';
import { GoogleFollowSlot } from '@/components/ads/GoogleFollowSlot';

export const revalidate = 3600;

export function generateStaticParams() {
  return SAMPLE_DOOR_TYPES.map((dt) => ({ slug: dt.slug }));
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const normalizedSlug = slug.replace('-door', '').replace(/-/g, '_') as DoorTypeOption;
  const doorType = SAMPLE_DOOR_TYPES.find(
    (dt) => dt.slug === normalizedSlug || dt.slug === slug
  );

  if (!doorType) {
    return {
      title: 'ไม่พบประเภทประตูที่ค้นหา | Digital Door Lock Specialist',
    };
  }

  const title = `กลอนประตูดิจิตอลสำหรับ ${doorType.name_th} | สรุปรุ่นยอดนิยมและสเปกประตูที่ติดตั้งได้`;
  const description = `สรุปสเปก Digital Door Lock สำหรับ${doorType.name_th} อ้างอิงสเปกเครื่องจริงและความนิยมบน Shopee Mall เช็คความหนา ระยะขอบ และชนิดตลับกุญแจก่อนสั่งซื้อ`;

  return buildPageMetadata({
    title,
    description,
    path: `/door-type/${slug}`,
    type: 'article',
  });
}

export default async function DoorTypePage({ params }: PageProps) {
  const { slug } = await params;
  const normalizedSlug = slug.replace('-door', '').replace(/-/g, '_') as DoorTypeOption;
  const doorType = SAMPLE_DOOR_TYPES.find(
    (dt) => dt.slug === normalizedSlug || dt.slug === slug
  );

  if (!doorType) {
    notFound();
  }

  const [compatibleProducts, googleSettings] = await Promise.all([
    fetchProductsByDoorType(doorType.slug),
    fetchGoogleFollowSettings(),
  ]);

  const faqs = [
    {
      question: `ประตูประเภท ${doorType.name_th} ติดกลอนดิจิตอลทั่วไปได้เลยหรือไม่?`,
      answer: `ไม่ได้ทุกรุ่นครับ ต้องดูชนิดของตลับกุญแจ (Mortise) และระยะความหนาบานประตูอย่างน้อย ${doorType.min_door_thickness_mm} มม. โดยเฉพาะ ${doorType.key_cautions[0] || 'การวัดขนาดก่อนติดตั้ง'}`,
    },
    {
      question: 'สามารถติดตั้งเองได้ไหม หรือควรเลือกบริการพร้อมช่าง Shopee?',
      answer:
        'หากเป็นรุ่นตลับ Mortise ที่ต้องเจาะฝังในสันบาน แนะนำให้เลือกแพ็กเกจพร้อมช่างติดตั้ง เพื่อให้ได้การรับประกันงานเจาะและจิ๊กเจาะประตูที่แม่นยำ ไม่ทำให้บานไม้แตกหรือโครงสร้างประตูเสียหายครับ',
    },
  ];

  const itemListSchema = buildItemListSchema(
    `กลอนประตูดิจิตอลแนะนำสำหรับ ${doorType.name_th}`,
    compatibleProducts.map((p, idx) => ({
      position: idx + 1,
      name: p.model_name,
      url: buildSiteUrl(`/products/${p.slug}`),
    }))
  );

  const articleSchema = buildTechArticleSchema({
    headline: `กลอนประตูดิจิตอลสำหรับ ${doorType.name_th}`,
    description: doorType.description,
    url: buildSiteUrl(`/door-type/${slug}`),
    articleSection: 'Door Compatibility Guide',
  });

  const faqSchema = buildFaqSchema(faqs);

  const accordionFaqs = faqs.map((faq, idx) => ({
    id: `faq-${idx}`,
    question: faq.question,
    answer: faq.answer,
  }));

  return (
    <div className="flex flex-col w-full">
      <JsonLd
        data={[itemListSchema, articleSchema, ...(faqSchema ? [faqSchema] : [])]}
      />

      {/* Hero Header Band */}
      <section className="w-full bg-sand/50 border-b border-hairline py-8 md:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[
              { label: 'ประเภทประตู', href: '/door-type' },
              { label: doorType.name_th, href: `/door-type/${slug}` },
            ]}
          />

          <div className="flex flex-wrap items-center gap-2 my-4">
            <Badge variant="ink">คู่มือเฉพาะทางโครงสร้างประตู</Badge>
            <Badge variant="shopee">อัปเดตล่าสุด 2026</Badge>
            <span className="font-mono text-[15px] text-slate-muted">{doorType.name_en}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8">
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-ink tracking-tight leading-tight mb-4">
                กลอนประตูดิจิตอลสำหรับ{' '}
                <span className="text-shopee">{doorType.name_th}</span>
              </h1>
              <p className="text-base sm:text-base md:text-lg text-slate-muted leading-relaxed">
                {doorType.description}
              </p>
            </div>

            <div className="lg:col-span-4 bg-white border border-hairline rounded-lg p-5">
              <div className="flex items-start gap-3.5 pb-4 border-b border-hairline">
                <div className="w-11 h-11 rounded-full bg-ink text-white flex items-center justify-center font-mono font-bold text-xs shrink-0">
                  SPEC
                </div>
                <div>
                  <span className="font-mono text-sm text-shopee uppercase tracking-wider font-semibold block">
                    เกณฑ์คัดกรองสเปก
                  </span>
                  <h2 className="text-base font-bold text-ink">DoorLockSpec Spec Index</h2>
                  <p className="text-[15px] text-slate-muted">
                    อ้างอิงสเปกโรงงาน &amp; ความนิยมบน Shopee Mall
                  </p>
                </div>
              </div>
              <div className="pt-3 flex items-center justify-between text-[15px]">
                <span className="font-mono text-slate-muted uppercase">รุ่นที่รองรับ</span>
                <span className="font-mono font-bold text-ink">
                  {compatibleProducts.length} รุ่นในฐานข้อมูล
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12 w-full">
        <GoogleFollowSlot
          placement="door_type"
          position="top"
          settings={googleSettings}
        />

        {/* 01 / ENGINEERING CHECKLIST */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <div>
              <span className="font-mono text-[15px] text-shopee font-semibold uppercase tracking-widest block">
                01 / ENGINEERING CHECKLIST
              </span>
              <h2 className="text-xl md:text-2xl font-bold text-ink mt-1">
                เช็กลิสต์สเปกบังคับก่อนซื้อสำหรับ{doorType.name_th}
              </h2>
            </div>
            <Link
              href="/wiki/door-measurement-guide"
              className="hidden sm:inline-block text-[15px] font-semibold text-ink hover:text-shopee transition-colors"
            >
              วิธีวัดบานประตูก่อนสั่งซื้อ &rarr;
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-white border border-hairline p-5 rounded-lg flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-sm font-bold bg-sand border border-hairline px-2 py-0.5 rounded text-ink">
                    SPEC 01
                  </span>
                </div>
                <h3 className="text-base font-bold text-ink mb-2">ความหนาบานประตูขั้นต่ำ</h3>
                <p className="text-base text-slate-muted leading-relaxed">
                  ต้องมีความหนาอย่างน้อย{' '}
                  <strong className="font-mono text-ink">{doorType.min_door_thickness_mm} มม.</strong>{' '}
                  เพื่อให้แกนมอเตอร์และสกรูยึดได้แน่นหนาพอดี
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-hairline font-mono text-sm text-shopee font-semibold">
                ! ต้องวัดด้วยตลับเมตรก่อนสั่ง
              </div>
            </div>

            <div className="bg-white border border-hairline p-5 rounded-lg flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-sm font-bold bg-sand border border-hairline px-2 py-0.5 rounded text-ink">
                    SPEC 02
                  </span>
                </div>
                <h3 className="text-base font-bold text-ink mb-2">ความกว้างกรอบ / ระยะบังใบ</h3>
                <p className="text-base text-slate-muted leading-relaxed">
                  {doorType.min_frame_width_mm > 0 ? (
                    <>
                      ต้องมีหน้ากว้างพื้นที่เรียบอย่างน้อย{' '}
                      <strong className="font-mono text-ink">{doorType.min_frame_width_mm} มม.</strong>{' '}
                      ไม่รวมคิ้วกระจกหรือยางกันกระแทก
                    </>
                  ) : (
                    'ไม่ต้องมีกรอบ (บานกระจกเปลือย) ใช้ระบบแคลมป์หนีบขอบกระจก 10–12 มม.'
                  )}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-hairline font-mono text-sm text-ink font-semibold">
                ✓ ป้องกันมือจับชนวงกบ
              </div>
            </div>

            <div className="bg-white border border-hairline p-5 rounded-lg flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-sm font-bold bg-sand border border-hairline px-2 py-0.5 rounded text-ink">
                    SPEC 03
                  </span>
                </div>
                <h3 className="text-base font-bold text-ink mb-2">ชนิดตลับกุญแจที่แนะนำ</h3>
                <p className="text-base text-slate-muted leading-relaxed">
                  {doorType.recommended_mortise.join(' / ')}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-hairline text-[15px] text-[#92400E] font-medium">
                <strong>คำเตือนช่าง:</strong> {doorType.key_cautions[0]}
              </div>
            </div>
          </div>
        </section>

        {/* 02 / BENCHMARK MATRIX */}
        {compatibleProducts.length > 0 && (
          <section>
            <div className="mb-5">
              <span className="font-mono text-[15px] text-shopee font-semibold uppercase tracking-widest block">
                02 / BENCHMARK MATRIX
              </span>
              <h2 className="text-xl md:text-2xl font-bold text-ink mt-1">
                ตารางเปรียบเทียบสเปกรุ่นที่รองรับ{doorType.name_th}
              </h2>
            </div>
            <SpecTable products={compatibleProducts} />
          </section>
        )}

        <GoogleFollowSlot
          placement="door_type"
          position="middle"
          settings={googleSettings}
        />

        {/* 03 / DETAILED LAB VERDICTS */}
        <section>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
            <div>
              <span className="font-mono text-[15px] text-shopee font-semibold uppercase tracking-widest block">
                03 / DETAILED LAB VERDICTS
              </span>
              <h2 className="text-xl md:text-2xl font-bold text-ink mt-1">
                รุ่นแนะนำที่ติดตั้งได้จริง ({compatibleProducts.length} รุ่น)
              </h2>
            </div>
          </div>

          <div className="space-y-6">
            {compatibleProducts.length > 0 ? (
              compatibleProducts.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  rankNumber={index + 1}
                  highlightText="รุ่นแนะนำสำหรับประตูประเภทนี้"
                />
              ))
            ) : (
              <div className="text-center py-12 bg-white border border-dashed border-hairline rounded-lg">
                <p className="text-slate-muted text-base">
                  กำลังอัปเดตรายชื่อรุ่นสำหรับหมวดหมู่นี้จาก Shopee Official Mall
                </p>
              </div>
            )}
          </div>
        </section>

        {/* 04 / PRE-CHECK & FAQ */}
        <section>
          <div className="mb-5">
            <span className="font-mono text-[15px] text-shopee font-semibold uppercase tracking-widest block">
              04 / PRE-CHECK &amp; FAQ
            </span>
            <h2 className="text-xl md:text-2xl font-bold text-ink mt-1">
              คำถามที่พบบ่อยสำหรับ{doorType.name_th}
            </h2>
          </div>
          <Accordion items={accordionFaqs} />
        </section>

        <GoogleFollowSlot
          placement="door_type"
          position="bottom"
          settings={googleSettings}
        />

        {/* Cross-Silo Links */}
        <section className="p-6 bg-white border border-hairline rounded-lg">
          <h3 className="font-bold text-base text-ink mb-4">
            บทความและคู่มือที่เกี่ยวข้องกับ{doorType.name_th}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[15px] md:text-base">
            <Link
              href="/guides/best-digital-door-locks-condo"
              className="p-4 bg-alabaster rounded border border-hairline hover:border-ink transition-colors block"
            >
              <span className="font-semibold block text-ink mb-1">คู่มือกลอนประตูคอนโด</span>
              <span className="text-slate-muted text-[15px]">รวมรุ่นผ่านเกณฑ์นิติ ไม่กระทบโครงสร้าง</span>
            </Link>
            <Link
              href="/compare/philips-ddl702e-vs-aqara-d100"
              className="p-4 bg-alabaster rounded border border-hairline hover:border-ink transition-colors block"
            >
              <span className="font-semibold block text-ink mb-1">เทียบรุ่นยอดนิยม</span>
              <span className="text-slate-muted text-[15px]">Philips DDL702E ชน Aqara D100</span>
            </Link>
            <Link
              href="/wiki/door-measurement-guide"
              className="p-4 bg-alabaster rounded border border-hairline hover:border-ink transition-colors block"
            >
              <span className="font-semibold block text-ink mb-1">คู่มือ 4 จุดวัดขนาด</span>
              <span className="text-slate-muted text-[15px]">วัดระยะขอบและตลับกุญแจเดิมก่อนซื้อ</span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
