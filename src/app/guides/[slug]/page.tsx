import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { SAMPLE_GUIDES } from '@/lib/data';
import { fetchGoogleFollowSettings, fetchProducts } from '@/lib/supabase';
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
import { AdSlot } from '@/components/ads/AdSlot';
import { GoogleFollowSlot } from '@/components/ads/GoogleFollowSlot';

export const revalidate = 3600;

export function generateStaticParams() {
  return SAMPLE_GUIDES.map((g) => ({ slug: g.slug }));
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const guide = SAMPLE_GUIDES.find((g) => g.slug === slug) || SAMPLE_GUIDES[0];

  const title = `${guide.title} | จัดอันดับและคู่มือเลือกซื้อปี 2026`;
  const description = `${guide.excerpt} คัดเฉพาะรุ่นที่ช่างระบบล็อคแนะนำ วิเคราะห์ความหนาประตู ระยะบังใบ และข้อควรระวังหน้างานจริง เช็คราคา Shopee Mall`;

  return buildPageMetadata({
    title,
    description,
    path: `/guides/${slug}`,
    type: 'article',
    imageUrl: guide.cover_image,
    imageAlt: guide.title,
  });
}

export default async function GuidePage({ params }: PageProps) {
  const { slug } = await params;
  const guide = SAMPLE_GUIDES.find((g) => g.slug === slug) || SAMPLE_GUIDES[0];
  const [products, googleSettings] = await Promise.all([
    fetchProducts(),
    fetchGoogleFollowSettings(),
  ]);

  const faqs = [
    {
      question: 'ประตูห้องคอนโดควรเลือก Digital Door Lock แบบไหนไม่ให้นิติบุคคลตำหนิ?',
      answer:
        'ควรเลือกรุ่นที่ใช้ตลับกุญแจ Mortise มาตรฐาน 6068 ที่สามารถครอบรูเจาะเก่าได้สนิท และตัวเครื่องภายนอกเป็นสีดำด้านหรือสีเข้มสุภาพตามระเบียบนิติ และหากเป็นประตูทนไฟ (Fire Door) ต้องใช้ช่างติดตั้งที่มีจิ๊กเจาะเฉพาะทางเพื่อไม่ให้กระทบสารกันไฟภายในบานครับ',
    },
    {
      question: 'หากซื้อเฉพาะตัวเครื่องจาก Shopee แล้วจะหาช่างติดตั้งจากที่ไหน?',
      answer:
        'หากเลือกสินค้าที่มีป้าย "มีช่างติดตั้ง Shopee" ร้านค้าจะมีคูปองบริการ On-site Service ติดตั้งให้ถึงบ้าน แต่หากซื้อเฉพาะเครื่อง สามารถติดต่อช่างกุญแจเฉพาะทางดิจิตอลดอร์ล็อคในพื้นที่ โดยค่าบริการเจาะติดตั้งประตูไม้ทั่วไปจะอยู่ที่ประมาณ 1,500 - 2,500 บาทครับ',
    },
    {
      question: 'ถ่านหมดเกลี้ยงตอนอยู่ข้างนอกห้อง จะทำอย่างไร?',
      answer:
        'กลอนประตูดิจิตอลทุกตัวในคู่มือนี้ มีพอร์ตกระตุ้นไฟฉุกเฉิน (Type-C หรือขั้วถ่าน 9V) อยู่ด้านใต้เครื่องฝั่งนอกห้อง สามารถนำ Power Bank มาเสียบจ่ายไฟชั่วคราวแล้วสแกนนิ้วเปิดประตูได้ทันที นอกจากนี้ยังมีกุญแจกลไกสำรอง (Mechanical Key) ที่ควรพกติดไว้ในกระเป๋าทำงานหรือเก็บไว้ในรถเสมอ',
    },
    {
      question: 'ระหว่างรุ่นสแกนใบหน้า 3D กับรุ่นสแกนลายนิ้วมือ แบบไหนคุ้มค่ากว่า?',
      answer:
        'หากเป็นบ้านเดี่ยวหรือคอนโดที่มักถือของ ถือถุงกับข้าวเต็มสองมือ รุ่นสแกนใบหน้า 3D (เช่น Philips DDL702E) จะสะดวกสบายที่สุดเพราะเดินเข้าใกล้ประตูจะปลดล็อคให้เอง แต่หากเน้นความประหยัดและแบตเตอรี่ใช้งานได้นานเกิน 1 ปี รุ่นสแกนนิ้วมือและ Apple HomeKey (เช่น Aqara D100 หรือ Lockin S30 Pro) จะคุ้มค่ากว่ามากครับ',
    },
  ];

  const itemListSchema = buildItemListSchema(
    guide.title,
    products.map((p, index) => ({
      position: index + 1,
      name: p.model_name,
      url: buildSiteUrl(`/products/${p.slug}`),
    }))
  );

  const articleSchema = buildTechArticleSchema({
    headline: guide.title,
    description: guide.excerpt,
    url: buildSiteUrl(`/guides/${slug}`),
    image: guide.cover_image,
    articleSection: 'Top Rankings & Buying Guide',
    datePublished: guide.published_at || undefined,
    dateModified: guide.updated_at || undefined,
  });

  const faqSchema = buildFaqSchema(faqs);

  const accordionItems = faqs.map((faq, index) => ({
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
        updatedAt="กุมภาพันธ์ 2026"
      />

      <GoogleFollowSlot
        placement="guide_article"
        position="top"
        settings={googleSettings}
        className="my-6"
      />
      <AdSlot placement="article_top" className="my-6" />

      {/* Spec Introduction */}
      <section className="my-8 bg-white border border-hairline rounded-lg p-6 md:p-8">
        <span className="font-mono text-sm font-semibold text-shopee uppercase tracking-widest block mb-1">
          SPEC &amp; POPULARITY NOTES
        </span>
        <h2 className="text-lg md:text-xl font-bold text-ink mb-3">
          บทนำ: ทำไมการเลือกกลอนประตูจึงห้ามดูแค่ฟังก์ชันสวยงาม?
        </h2>
        <div className="text-base md:text-base text-slate-muted leading-relaxed space-y-3">
          <p>
            ปัญหาอันดับหนึ่งที่ผู้ซื้อกลอนประตูดิจิทัลออนไลน์มักพบคือ{' '}
            <strong className="text-ink">&ldquo;สั่งซื้อมาแล้วแต่ใส่กับประตูไม่ได้&rdquo;</strong>{' '}
            เนื่องจากระยะบังใบแคบเกินไป ความหนาประตูไม่ถึงเกณฑ์ หรือตลับกุญแจเดิมในบานประตูมีขนาดใหญ่กว่ากลอนใหม่
          </p>
          <p>
            ในคู่มือนี้ เราจึงรวบรวมและสรุปเฉพาะรุ่นยอดนิยมบน Shopee Mall ที่มีศูนย์บริการในไทย มีบริการช่างติดตั้ง และผ่านเกณฑ์สเปกโครงสร้างประตู พร้อมระบุความหนาประตูขั้นต่ำและข้อควรเช็คก่อนสั่งซื้อไว้อย่างโปร่งใส
          </p>
        </div>
      </section>

      {/* 2. Quick Top 3 Skim Summary */}
      <QuickTopPicks products={products} />

      <GoogleFollowSlot
        placement="guide_article"
        position="middle"
        settings={googleSettings}
        className="my-8"
      />
      <AdSlot placement="article_mid" className="my-8" />

      {/* 3 & 4. Interactive Spec Filter & Ranked Product Cards */}
      <DoorCompatibilitySection products={products} />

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
          href="/brands/conlock"
          className="p-4 bg-white rounded-lg border border-hairline hover:border-ink transition-colors"
        >
          <span className="font-mono text-sm text-shopee font-semibold uppercase block mb-1">
            SILO 3 / BRANDS
          </span>
          <strong className="block text-ink text-base mb-0.5">เจาะลึกแบรนด์ Conlock</strong>
          <span className="text-slate-muted">รวม 25 รุ่นแท้จาก Shopee Mall ประกันศูนย์ไทย</span>
        </Link>
        <Link
          href="/compare/conlock-cl-x1-vs-conlock-cl-x30"
          className="p-4 bg-white rounded-lg border border-hairline hover:border-ink transition-colors"
        >
          <span className="font-mono text-sm text-shopee font-semibold uppercase block mb-1">
            SILO 4 / COMPARE
          </span>
          <strong className="block text-ink text-base mb-0.5">เทียบรุ่นชนรุ่น</strong>
          <span className="text-slate-muted">สเปกชนสเปก Conlock CL-X1 vs CL-X30</span>
        </Link>
      </nav>
    </div>
  );
}
