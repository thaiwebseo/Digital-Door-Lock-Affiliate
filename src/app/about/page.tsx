import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE_NAME, buildPageMetadata, buildSiteUrl } from '@/lib/site';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { JsonLd, buildOrganizationSchema } from '@/components/seo/JsonLd';
import { Badge } from '@/components/ui/Badge';

export const metadata: Metadata = buildPageMetadata({
  title: 'เกี่ยวกับเรา เกณฑ์ประเมิน Spec Score และนโยบายความโปร่งใส | DoorLockSpec',
  description:
    'ทำความรู้จัก DoorLockSpec Thailand เกณฑ์สรุปผลการประเมินเชิงเทคนิค (Spec Score) จากสเปกเครื่องจริง ความเข้ากันได้ของประตูไทย และความนิยมบน Shopee Mall พร้อมนโยบาย Affiliate',
  path: '/about',
});

const LAB_CRITERIA = [
  {
    code: '01',
    title: 'สเปกโครงสร้างตลับกลไกและความปลอดภัย (30%)',
    detail:
      'สรุปจากสเปกโรงงานด้านชนิดตลับกุญแจ (Mortise 6068, Claw Hook สำหรับบานเลื่อน, Rim Lock), วัสดุตัวเรือน, ระบบล็อคอัตโนมัติ และมาตรฐานกันน้ำ (เช่น IP55 / IP65)',
  },
  {
    code: '02',
    title: 'ความเข้ากันได้กับบานประตูมาตรฐานไทย (30%)',
    detail:
      'เทียบสเปกความหนาบานประตูขั้นต่ำ (มม.), ระยะขอบบังใบ (Stile Width), ช่องว่างมุ้งลวด และรูปแบบการติดตั้ง (แทนลูกบิดเดิม / ติดเสริม / ฝังตลับ)',
  },
  {
    code: '03',
    title: 'ความครบครันของระบบปลดล็อคและไฟสำรอง (20%)',
    detail:
      'เปรียบเทียบฟังก์ชันปลดล็อคที่มีในแต่ละรุ่น (สแกนใบหน้า 3D, เส้นเลือดฝ่ามือ, ลายนิ้วมือ, แอป, รหัส OTP, NFC) ชนิดแบตเตอรี่ และช่องจ่ายไฟฉุกเฉิน USB Type-C / 9V',
  },
  {
    code: '04',
    title: 'ความนิยมบน Shopee Mall ประกันศูนย์ และความคุ้มค่า (20%)',
    detail:
      'พิจารณาจากยอดขายจริงและรีวิวผู้ซื้อบนร้านทางการ Shopee Mall ความชัดเจนของราคาเฉพาะเครื่องเทียบกับราคาพร้อมช่างติดตั้ง กทม./ตจว. และเงื่อนไขประกันศูนย์ไทย',
  },
];

export default function AboutPage() {
  const aboutSchema = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: `เกี่ยวกับ ${SITE_NAME}`,
    url: buildSiteUrl('/about'),
    inLanguage: 'th-TH',
    mainEntity: {
      '@id': buildSiteUrl('/#organization'),
    },
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10 space-y-8">
      <Breadcrumbs items={[{ label: 'เกี่ยวกับเรา & เกณฑ์การทดสอบ', href: '/about' }]} />

      <JsonLd data={[buildOrganizationSchema(), aboutSchema]} />

      <header className="bg-white border border-hairline rounded-lg p-6 md:p-8 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="ink">About &amp; Editorial Methodology</Badge>
          <Badge variant="shopee">E-E-A-T Transparency</Badge>
        </div>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-ink tracking-tight">
          เกี่ยวกับ DoorLockSpec Thailand
        </h1>
        <p className="text-base text-slate-muted leading-relaxed">
          เราจัดทำฐานข้อมูลและคู่มือเลือกซื้อกลอนประตูดิจิตอล (Digital Door Lock) เชิงวิศวกรรมสำหรับบ้านและคอนโดในประเทศไทย เพื่อแก้ปัญหาหลักที่ผู้ซื้อมักพบคือ &ldquo;สั่งซื้อมาแล้วติดตั้งกับบานประตูเดิมไม่ได้&rdquo;
        </p>
      </header>

      <section className="bg-white border border-hairline rounded-lg p-6 md:p-8 space-y-5">
        <div>
          <span className="font-mono text-sm font-bold text-shopee uppercase tracking-wider block">
            SPEC SCORE METHODOLOGY
          </span>
          <h2 className="text-xl md:text-2xl font-bold text-ink mt-1">
            เกณฑ์สรุปผลการประเมินเชิงเทคนิค (Spec Score 10 คะแนน)
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {LAB_CRITERIA.map((item) => (
            <div
              key={item.code}
              className="p-4 rounded-lg bg-alabaster border border-hairline space-y-2"
            >
              <span className="font-mono text-sm font-bold text-shopee">{item.code}</span>
              <h3 className="text-base font-bold text-ink">{item.title}</h3>
              <p className="text-[15px] text-slate-muted leading-relaxed">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white border border-hairline rounded-lg p-6 md:p-8 space-y-4">
        <h2 className="text-xl md:text-2xl font-bold text-ink">
          นโยบายความเป็นอิสระและความโปร่งใส (Editorial &amp; Affiliate Policy)
        </h2>
        <p className="text-base text-slate-muted leading-relaxed">
          ข้อมูลสเปกความหนาประตู ระยะขอบบังใบ ข้อดี และข้อควรระวังหน้างานบนเว็บไซต์นี้ จัดทำขึ้นโดยอิงจากข้อมูลเชิงเทคนิคและเงื่อนไขการติดตั้งจริงในประเทศไทย โดยไม่รับการว่าจ้างเพื่อบิดเบือนผลการวิเคราะห์หรือคะแนนสเปก
        </p>
        <p className="text-base text-slate-muted leading-relaxed">
          เว็บไซต์นี้เข้าร่วมโปรแกรม <strong>Shopee Affiliate</strong> ลิงก์ไปยังร้านค้าทางการบน Shopee Mall ที่ปรากฏในหน้าเว็บอาจสร้างรายได้ค่าคอมมิชชั่นให้ทีมงานเมื่อมีการสั่งซื้อ โดยไม่มีค่าใช้จ่ายเพิ่มเติมแก่ผู้ซื้อ และราคาสินค้าจะยึดตามหน้าร้านทางการ ณ เวลาที่ตรวจสอบ
        </p>
      </section>

      <section className="p-6 bg-ink text-white rounded-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold">พร้อมเริ่มเช็คสเปกประตูของคุณแล้วหรือยัง?</h3>
          <p className="text-[15px] text-white/80 mt-1">
            เริ่มจากคู่มือวัดขนาดประตู 4 จุด หรือเปรียบเทียบรุ่นที่สนใจแบบจุดต่อจุดได้ทันที
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link
            href="/wiki/door-measurement-guide"
            className="bg-shopee hover:bg-shopee-hover text-white font-semibold text-[15px] px-4 py-2.5 rounded transition-colors"
          >
            คู่มือวัดขนาดประตู &rarr;
          </Link>
          <Link
            href="/compare"
            className="bg-white/10 hover:bg-white/20 text-white font-semibold text-[15px] px-4 py-2.5 rounded border border-white/20 transition-colors"
          >
            เปรียบเทียบรุ่น
          </Link>
        </div>
      </section>
    </div>
  );
}
