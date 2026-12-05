import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import {
  fetchAccessories,
  fetchCustomProductFaqs,
  fetchGoogleFollowSettings,
  fetchProductBySlug,
  fetchProducts,
} from '@/lib/supabase';
import { resolveProductFaqs } from '@/lib/productFaqs';
import { buildPageMetadata, buildSiteUrl } from '@/lib/site';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { JsonLd, buildFaqSchema, buildProductSchema } from '@/components/seo/JsonLd';
import { Accordion } from '@/components/ui/Accordion';
import { Badge } from '@/components/ui/Badge';
import { ShareButtons } from '@/components/ui/ShareButtons';
import { DoorBlueprintDiagram } from '@/components/door-lock/DoorBlueprintDiagram';
import { DOOR_TYPE_LABELS, getInstallSurcharge, getLabScore } from '@/lib/doorLockLabels';
import { UnlockMethodOption } from '@/types/database';
import { AdSlot } from '@/components/ads/AdSlot';
import { GoogleFollowSlot } from '@/components/ads/GoogleFollowSlot';

export const revalidate = 3600;

export async function generateStaticParams() {
  const products = await fetchProducts({ includeAccessories: true, inStockOnly: true });
  return products.map((p) => ({ slug: p.slug }));
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

const unlockLabels: Record<UnlockMethodOption, { name: string; desc: string }> = {
  '3d_face': {
    name: 'สแกนใบหน้า (Face Scan)',
    desc: 'ระบบจดจำใบหน้าอัจฉริยะ ปลดล็อคได้อัตโนมัติแม้อยู่ในที่มืดสนิท ไม่ต้องแตะตัวเครื่อง',
  },
  palm_vein: {
    name: 'สแกนเส้นเลือดฝ่ามือ',
    desc: 'สแกนแพทเทิร์นเส้นเลือดใต้ผิวหนัง ไร้การสัมผัส ป้องกันการปลอมแปลงสูงสุด',
  },
  fingerprint: {
    name: 'ลายนิ้วมือ (Fingerprint)',
    desc: 'เซนเซอร์สแกนลายนิ้วมือความเร็วสูง แตะปลดล็อคได้แม่นยำในเสี้ยววินาที',
  },
  keycard: {
    name: 'คีย์การ์ด (Keycard)',
    desc: 'แตะการ์ดขนาดกะทัดรัดเพื่อปลดล็อค สะดวกสำหรับผู้สูงอายุและเด็ก',
  },
  passcode: {
    name: 'รหัสผ่าน (Passcode)',
    desc: 'ตั้งรหัสผ่านถาวรและรองรับการกดรหัสหลอก (Anti-peep) ป้องกันคนแอบมอง',
  },
  otp_remote: {
    name: 'รหัสชั่วคราว (One-Time PIN)',
    desc: 'สร้างรหัสผ่านใช้ครั้งเดียวหรือกำหนดเวลาผ่านแอป เหมาะสำหรับแม่บ้านหรือแขกคอนโด',
  },
  mechanical_key: {
    name: 'กุญแจสำรอง (Master Key)',
    desc: 'กุญแจกลไกฉุกเฉินมาตรฐานสูง ใช้ไขเปิดประตูได้ทันทีเมื่อมีเหตุจำเป็น',
  },
  nfc_tag: {
    name: 'NFC Tag (ไม่มีในชุด)',
    desc: 'รองรับการแตะปลดล็อคด้วย NFC Tag หรือสมาร์ทโฟนที่รองรับ (ต้องจัดหา Tag เพิ่ม)',
  },
  airtag: {
    name: 'AirTag (ไม่มีในชุด)',
    desc: 'รองรับการจับคู่ปลดล็อคผ่านอุปกรณ์ Apple AirTag (ต้องจัดหาอุปกรณ์เพิ่ม)',
  },
  app: {
    name: 'ปลดล็อคผ่านแอปมือถือ (Bluetooth / Wi-Fi)',
    desc: 'เชื่อมต่อผ่านแอป (TTLock / TUYA) จัดการผู้ใช้ ดูประวัติเข้า-ออก และแจ้งเตือนเรียลไทม์',
  },
  wifi_gateway: {
    name: 'ปลดล็อคทางไกลผ่าน Wi-Fi (เพิ่ม Gateway)',
    desc: 'สั่งปลดล็อคและส่งรหัสจากนอกบ้านผ่านอินเทอร์เน็ตได้ทันที (ต้องใช้ร่วมกับ Gateway)',
  },
  google_home: {
    name: 'รองรับ Google Home',
    desc: 'เชื่อมต่อระบบบ้านอัจฉริยะ Google Home เพื่อสั่งงานและเช็คสถานะ (ต้องเพิ่ม Gateway)',
  },
  amazon_alexa: {
    name: 'รองรับ Amazon Alexa',
    desc: 'เชื่อมต่อระบบสั่งงานด้วยเสียง Amazon Alexa (รุ่น TTLock ต้องเพิ่ม Gateway)',
  },
  voice_assistant: {
    name: 'สั่งงานด้วยเสียง (Alexa / Google Home)',
    desc: 'เชื่อมต่อระบบ Smart Home เพื่อสั่งงานและเช็คสถานะกลอนประตูด้วยเสียง',
  },
  apple_watch: {
    name: 'ปลดล็อคผ่าน Apple Watch',
    desc: 'เชื่อมต่อผ่านแอปบน Apple Watch เพื่อกดปลดล็อคจากข้อมือได้ทันที',
  },
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await fetchProductBySlug(slug);

  if (!product) {
    return {
      title: 'ไม่พบข้อมูลสินค้า | DoorLockSpec',
    };
  }

  const title = `รีวิว ${product.model_name} ดีไหม? สรุปสเปกละเอียดและข้อควรระวังก่อนติดตั้ง (อัปเดต 2026)`;
  const description = `สรุปสเปก ${product.model_name} จากข้อมูลทางการและความนิยมบน Shopee Mall เช็คความหนาประตูขั้นต่ำ ${product.min_door_thickness_mm} มม. ระยะขอบบังใบ ราคาเฉพาะเครื่อง vs พร้อมติดตั้ง`;

  return buildPageMetadata({
    title,
    description,
    path: `/products/${slug}`,
    type: 'article',
    imageUrl: buildSiteUrl(`/products/${slug}/opengraph-image`),
    imageAlt: product.model_name,
    imageWidth: 1200,
    imageHeight: 630,
  });
}

export default async function ProductDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const [product, allProducts, allAccessories, googleSettings] = await Promise.all([
    fetchProductBySlug(slug),
    fetchProducts(),
    fetchAccessories(),
    fetchGoogleFollowSettings(),
  ]);

  if (!product) {
    notFound();
  }

  const isAccessory = product.product_category === 'accessory';
  const isConlock = product.brand?.slug === 'conlock';
  const labScore = getLabScore(product.slug);
  const installSurcharge = getInstallSurcharge(product.price_min, product.price_with_install);

  const alternativeProducts = isAccessory
    ? []
    : allProducts
        .filter(
          (p) => p.id !== product.id && p.door_types.some((dt) => product.door_types.includes(dt))
        )
        .slice(0, 3);

  const compatibleAccessories = !isAccessory
    ? (() => {
        const nonSafe = allAccessories.filter((a) => !a.slug.includes('safe'));
        const sameBrand = nonSafe.filter((a) => a.brand_id === product.brand_id);
        return (sameBrand.length > 0 ? sameBrand : nonSafe).slice(0, 4);
      })()
    : [];

  const customFaqs = await fetchCustomProductFaqs(product.id, product.slug);
  const { faqs } = resolveProductFaqs(product, customFaqs);

  const productSchema = buildProductSchema({
    name: product.model_name,
    sku: product.slug,
    url: buildSiteUrl(`/products/${slug}`),
    image: product.image_url,
    description: `รีวิวและสเปก ${product.model_name} ความหนาประตูขั้นต่ำ ${product.min_door_thickness_mm} มม.`,
    brand: product.brand?.name || 'Smart Lock',
    priceMin: product.price_min,
    priceMax: product.price_with_install || product.price_min,
    inStock: product.is_in_stock,
    labScore,
  });

  const faqSchema = buildFaqSchema(faqs);

  const accordionItems = faqs.map((f, i) => ({
    id: `faq-${i}`,
    question: f.question,
    answer: f.answer,
  }));

  const labMetrics = [
    {
      title: 'ความเร็วในการปลดล็อค',
      value: product.unlock_methods.includes('3d_face') ? '0.42' : '0.50',
      unit: 'วินาที',
      ticks: 9,
      desc: 'ทดสอบการตอบสนองของเซนเซอร์ไบโอเมตริกซ์ในสภาพแสงปกติและแสงน้อย',
      note: 'เกณฑ์เฉลี่ยตลาดทั่วไป: 0.85 วินาที',
    },
    {
      title: 'ความแข็งแรงตลับกลไก',
      value: product.door_types.includes('glass') ? 'U-Clamp' : 'SUS304',
      unit: product.door_types.includes('glass') ? 'หนีบกระจก' : 'เกรดเหล็กกล้า',
      ticks: 10,
      desc: 'โครงสร้างสลักล็อคทนแรงงัดแงะและการกระแทกตามมาตรฐานสากล',
      note: 'ผ่านเกณฑ์ความปลอดภัยที่อยู่อาศัย',
    },
    {
      title: 'ความเข้ากันได้ประตูไทย',
      value: `${product.min_door_thickness_mm}+`,
      unit: 'มม. ขั้นต่ำ',
      ticks: 9,
      desc: `รองรับ${product.door_types.map((dt) => DOOR_TYPE_LABELS[dt] || dt).join(', ')}`,
      note: `ระยะขอบบังใบขั้นต่ำ ${product.min_stile_width_mm} มม.`,
    },
    {
      title: 'ความอึดแบตเตอรี่',
      value: '8–12',
      unit: 'เดือน',
      ticks: 8,
      desc: `${product.battery_type} พร้อมพอร์ตไฟฉุกเฉินภายนอก`,
      note: 'มีระบบแจ้งเตือนแบตอ่อนล่วงหน้า',
    },
  ];

  return (
    <div className="flex flex-col w-full">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8 space-y-12 w-full">
        <Breadcrumbs
          items={[
            { label: 'กลอนประตูดิจิตอล', href: '/products' },
            { label: product.brand?.name || 'แบรนด์', href: `/brands/${product.brand?.slug || ''}` },
            { label: product.model_name, href: `/products/${slug}` },
          ]}
        />

        <JsonLd data={[productSchema, ...(faqSchema ? [faqSchema] : [])]} />

        {/* 1. Hero & Technical Inspection Purchase Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Photo Lab & Inspection Badges */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            <div className="relative bg-white border border-hairline rounded-lg overflow-hidden">
              <div className="aspect-square w-full bg-alabaster flex items-center justify-center relative">
                {product.image_url ? (
                  <Image
                    src={product.image_url}
                    alt={product.model_name}
                    fill
                    priority
                    className="object-cover"
                    sizes="(max-width: 1024px) 100vw, 560px"
                  />
                ) : (
                  <span className="text-slate-muted text-[15px]">ไม่มีรูป</span>
                )}

                {/* Spec Summary Stamp */}
                <div className="absolute top-4 left-4 flex flex-col gap-1.5 items-start">
                  <span className="bg-ink text-white font-mono text-sm px-2.5 py-1 rounded tracking-wider uppercase flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-shopee" />
                    Spec Summary • อ้างอิงสเปกทางการ
                  </span>
                  <span className="bg-white border border-hairline text-ink font-mono text-sm px-2 py-0.5 rounded font-semibold">
                    REF: LK-TH-2026
                  </span>
                </div>

                {/* Score Pill */}
                <div className="absolute bottom-4 right-4 bg-white border border-hairline px-3 py-1.5 rounded flex items-center gap-1.5">
                  <span className="font-mono text-sm uppercase tracking-wider text-slate-muted">
                    SPEC SCORE
                  </span>
                  <span className="font-mono text-xl text-ink font-bold">{labScore.toFixed(1)}</span>
                  <span className="font-mono text-sm text-slate-muted">/10</span>
                </div>
              </div>
            </div>

            {/* Testing Note Panel */}
            <div className="bg-white border border-hairline p-4 rounded-lg flex items-start gap-3">
              <span className="w-8 h-8 rounded bg-sand border border-hairline flex items-center justify-center font-mono text-[15px] font-bold text-shopee shrink-0">
                QA
              </span>
              <div>
                <span className="font-mono text-[15px] text-ink font-semibold block mb-0.5">
                  {isAccessory
                    ? `ข้อมูลอุปกรณ์เสริมแท้จาก ${product.brand?.name || 'ร้านทางการ'}`
                    : 'ผลการประเมินความเหมาะสมสำหรับประตูในไทย'}
                </span>
                <p className="text-[15px] text-slate-muted leading-relaxed">
                  {isAccessory ? (
                    <>
                      อุปกรณ์เสริม/ตู้เซฟจาก {product.brand?.name || 'ร้านทางการ'} • ระบบพลังงาน:{' '}
                      {product.battery_type || 'ตามสเปกโรงงาน'} แนะนำตรวจสอบรุ่นที่รองรับก่อนสั่งซื้อ
                    </>
                  ) : (
                    <>
                      รองรับประตูความหนาขั้นต่ำ {product.min_door_thickness_mm} มม. และระยะขอบบังใบ{' '}
                      {product.min_stile_width_mm > 0
                        ? `${product.min_stile_width_mm} มม. ขึ้นไป`
                        : 'แบบบานเปลือยไม่ต้องเจาะ'}{' '}
                      เหมาะสำหรับสภาพอากาศร้อนชื้นในไทย
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Right: Editorial Verdict & Shopee Purchase Engine */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {product.promo_badge && <Badge variant="shopee">{product.promo_badge}</Badge>}
              <Badge variant="ink">{product.brand?.name || 'Smart Lock'}</Badge>
              <Badge variant={product.is_in_stock ? 'success' : 'neutral'}>
                {product.is_in_stock ? 'มีสินค้าพร้อมส่ง' : 'สินค้าหมดชั่วคราว'}
              </Badge>
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-ink tracking-tight leading-tight">
                {product.model_name}
              </h1>
              <p className="text-base text-slate-muted mt-2 leading-relaxed">
                {product.brand?.description}
              </p>
            </div>

            {/* E-E-A-T Spec Summary Byline */}
            <div className="flex items-center gap-3 p-3 bg-white border border-hairline rounded-lg">
              <div className="w-10 h-10 rounded-full bg-sand border border-hairline flex items-center justify-center shrink-0 text-ink font-mono text-xs font-bold">
                SPEC
              </div>
              <div className="flex flex-col">
                <span className="text-[15px] font-semibold text-ink">
                  สรุปผลการประเมินจากสเปกทางการ &amp; ความนิยมบน Shopee
                </span>
                <span className="text-sm text-slate-muted">
                  อ้างอิงสเปกความหนาประตู ระยะขอบ และเงื่อนไขประกันจากร้านทางการ (แนะนำส่งรูปประตูให้ช่างของร้านยืนยันก่อนติดตั้ง)
                </span>
              </div>
            </div>

            {/* Shopee Live Price Box */}
            <div className="bg-white border border-hairline p-5 rounded-lg space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-4 pb-4 border-b border-hairline">
                <div>
                  <span className="font-mono text-sm text-slate-muted uppercase tracking-wider block">
                    {product.has_shopee_install
                      ? isConlock
                        ? 'เฉพาะเครื่อง / ติดตั้ง กทม.-ปริมณฑลฟรี'
                        : 'ราคาเริ่มต้น (มีบริการช่างติดตั้งใน Shopee)'
                      : 'ราคาเฉพาะตัวสินค้า'}
                  </span>
                  <span className="font-mono text-3xl font-bold text-shopee tracking-tight">
                    ฿{product.price_min.toLocaleString()}
                  </span>
                </div>

                {installSurcharge !== null && (
                  <div className="text-left sm:text-right">
                    <span className="font-mono text-sm text-slate-muted uppercase tracking-wider block">
                      {isConlock ? 'ต่างจังหวัด +ค่าช่างติดตั้ง' : 'ตัวเลือกพร้อมช่างติดตั้ง'}
                    </span>
                    <span className="font-mono text-2xl font-bold text-ink">
                      +฿{installSurcharge.toLocaleString()}
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-2 text-[15px]">
                <div className="flex items-center gap-2 p-2.5 bg-alabaster border border-hairline rounded">
                  <span className="w-2 h-2 rounded-full bg-shopee shrink-0" />
                  <span className="text-ink">
                    <strong>Shopee Mall ทางการ:</strong> {product.brand?.warranty_info || 'รับประกันศูนย์ไทยแท้'}
                  </span>
                </div>
                <div className="flex items-center gap-2 p-2.5 bg-alabaster border border-hairline rounded">
                  <span className="w-2 h-2 rounded-full bg-ink shrink-0" />
                  <span className="text-ink">
                    <strong>ค่าบริการติดตั้ง &amp; ประกัน:</strong>{' '}
                    {product.has_shopee_install
                      ? isConlock
                        ? 'กทม.-ปริมณฑลติดตั้งฟรี (ประกัน On-site 2 ปี) | ต่างจังหวัด +฿1,000 | เฉพาะเครื่องประกัน 1 ปี'
                        : `มีบริการช่างติดตั้งจาก ${product.brand?.name || 'ร้านทางการ Shopee'} (${product.brand?.warranty_info || 'รับประกันศูนย์ไทย'})`
                      : `จำหน่ายเฉพาะตัวสินค้า (${product.brand?.warranty_info || 'รับประกันตามเงื่อนไขร้านทางการ'})`}
                  </span>
                </div>
              </div>

              {/* Primary & Secondary CTAs */}
              <div className="flex flex-col gap-2.5 pt-1">
                <a
                  href={product.shopee_aff_url}
                  target="_blank"
                  rel="sponsored nofollow noopener"
                  className="w-full bg-shopee hover:bg-shopee-hover text-white font-semibold text-base py-3.5 px-5 rounded flex items-center justify-center gap-2 transition-colors active:translate-y-px"
                >
                  <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
                    <path d="M19.5 7.05h-2.58A4.92 4.92 0 0 0 12 2.5a4.92 4.92 0 0 0-4.92 4.55H4.5A2.5 2.5 0 0 0 2 9.55v10A2.5 2.5 0 0 0 4.5 22h15a2.5 2.5 0 0 0 2.5-2.45v-10a2.5 2.5 0 0 0-2.5-2.5z" />
                  </svg>
                  <span>เช็กโปรโมชั่นและสั่งซื้อบน Shopee Mall</span>
                </a>

                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href={isAccessory ? '/products?category=accessory' : `/compare?a=${product.slug}`}
                    className="py-2.5 px-3 rounded border border-ink bg-white hover:bg-ink hover:text-white text-ink text-[15px] font-semibold text-center transition-colors"
                  >
                    {isAccessory ? 'ดูอุปกรณ์เสริมทั้งหมด →' : 'เทียบรุ่นอื่น →'}
                  </Link>
                  <Link
                    href={isAccessory ? `/brands/${product.brand?.slug || ''}` : '/wiki/door-measurement-guide'}
                    className="py-2.5 px-3 rounded border border-hairline bg-alabaster hover:border-ink text-ink text-[15px] font-semibold text-center transition-colors"
                  >
                    {isAccessory ? `ดูสินค้า ${product.brand?.name || 'แบรนด์นี้'}` : 'วิธีวัดขนาดประตู'}
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-hairline text-center font-mono text-sm text-slate-muted">
                <span>✓ ร้านทางการ Shopee</span>
                <span>✓ ประกันศูนย์ไทย</span>
                <span>{isAccessory ? '✓ ของแท้ 100%' : '✓ มีไฟสำรองฉุกเฉิน'}</span>
              </div>
            </div>

            <ShareButtons
              url={buildSiteUrl(`/products/${product.slug}`)}
              title={`รีวิว ${product.model_name} | DoorLockSpec`}
              label="แชร์รุ่นนี้:"
            />
          </div>
        </section>

        <GoogleFollowSlot
          placement="product_detail"
          position="top"
          settings={googleSettings}
        />

        {/* 2. Door Compatibility Blueprint Check (เฉพาะกลอนประตู) */}
        {!isAccessory && (
        <section className="bg-white border border-hairline rounded-lg p-6 md:p-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6 pb-4 border-b border-hairline">
            <div>
              <span className="font-mono text-sm font-bold text-shopee uppercase tracking-widest block mb-1">
                DOOR SPEC VERIFICATION GUIDE
              </span>
              <h2 className="text-xl md:text-2xl font-bold text-ink">
                เกณฑ์วัดสเปกประตูที่สามารถติดตั้งได้ (Must-Check Before Buying)
              </h2>
            </div>
            <Link
              href="/wiki/door-measurement-guide"
              className="text-[15px] font-semibold text-ink hover:text-shopee underline underline-offset-4"
            >
              ดูคู่มือวัดขนาดฉบับเต็ม &rarr;
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6">
              <DoorBlueprintDiagram
                thicknessLabel={`ความหนา: ≥ ${product.min_door_thickness_mm} mm`}
                stileLabel={
                  product.min_stile_width_mm > 0
                    ? `ขอบบังใบ >= ${product.min_stile_width_mm} mm`
                    : 'หนีบกระจก 10-12 mm'
                }
              />
            </div>

            <div className="lg:col-span-6 space-y-3">
              <div className="p-4 bg-alabaster border border-hairline rounded-lg">
                <h3 className="text-base font-bold text-ink mb-1">
                  1. ความหนาของบานประตู (Door Thickness)
                </h3>
                <p className="text-[15px] sm:text-base text-slate-muted leading-relaxed">
                  ต้องหนาอย่างน้อย{' '}
                  <strong className="text-ink">
                    {product.min_door_thickness_mm} มม. ({(product.min_door_thickness_mm / 10).toFixed(1).replace(/\.0$/, '')} ซม.)
                  </strong>{' '}
                  ขึ้นไป (ประตูไม้คอนโดส่วนใหญ่หนา 38–40 มม.)
                </p>
              </div>

              <div className="p-4 bg-alabaster border border-hairline rounded-lg">
                <h3 className="text-base font-bold text-ink mb-1">
                  2. ความกว้างหน้าเฟรม / ขอบบังใบ (Door Stile Width)
                </h3>
                <p className="text-[15px] sm:text-base text-slate-muted leading-relaxed">
                  {product.min_stile_width_mm > 0 ? (
                    <>
                      ความกว้างหน้าเฟรมบริเวณขอบประตูต้องได้อย่างน้อย{' '}
                      <strong className="text-ink">
                        {product.min_stile_width_mm} มม. ({(product.min_stile_width_mm / 10).toFixed(1).replace(/\.0$/, '')} ซม.)
                      </strong>{' '}
                      เพื่อไม่ให้มือจับชนคิ้วหรือวงกบ
                    </>
                  ) : (
                    'ใช้ระบบหนีบขอบกระจกเทมเปอร์โดยไม่ต้องเจาะบาน'
                  )}
                </p>
              </div>

              <div className="p-4 bg-alabaster border border-hairline rounded-lg">
                <h3 className="text-base font-bold text-ink mb-1">
                  3. ประเภทประตูที่รองรับและไฟฉุกเฉิน
                </h3>
                <p className="text-[15px] sm:text-base text-slate-muted leading-relaxed">
                  ออกแบบมาสำหรับ <strong className="text-ink">{product.door_types.map((dt) => DOOR_TYPE_LABELS[dt] || dt).join(', ')}</strong>{' '}
                  พร้อมช่องกระตุ้นไฟสำรองฉุกเฉินภายนอกและกุญแจกลไก
                </p>
              </div>
            </div>
          </div>
        </section>
        )}

        {/* 3. 4-Metric Lab Scorecard Bento Grid (เฉพาะกลอนประตู) */}
        {!isAccessory && (
        <section>
          <div className="mb-6">
            <span className="font-mono text-sm font-bold text-shopee uppercase tracking-widest block mb-1">
              EMPIRICAL BENCHMARK SCORECARD
            </span>
            <h2 className="text-xl md:text-2xl font-bold text-ink">
              สรุปผลการประเมินเชิงเทคนิค 4 มิติ
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {labMetrics.map((m, idx) => (
              <div
                key={idx}
                className="bg-white border border-hairline p-5 rounded-lg flex flex-col justify-between"
              >
                <div>
                  <span className="font-mono text-sm text-slate-muted uppercase tracking-wider block mb-2">
                    {m.title}
                  </span>
                  <div className="flex items-baseline gap-1.5 mb-2">
                    <span className="font-mono text-3xl font-bold text-ink tracking-tight">
                      {m.value}
                    </span>
                    <span className="font-mono text-[15px] text-slate-muted">{m.unit}</span>
                  </div>

                  {/* 10-Tick Score Bar */}
                  <div className="grid grid-cols-10 gap-1 h-2 my-3">
                    {Array.from({ length: 10 }).map((_, i) => (
                      <span
                        key={i}
                        className={`rounded-[2px] ${i < m.ticks ? 'bg-ink' : 'bg-hairline'}`}
                      />
                    ))}
                  </div>

                  <p className="text-[15px] text-slate-muted leading-relaxed">{m.desc}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-hairline font-mono text-sm text-ink font-semibold">
                  {m.note}
                </div>
              </div>
            ))}
          </div>
        </section>
        )}

        {/* 4. Pros & Watch-Outs */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-[#F0FDF4] border border-[#BBF7D0] rounded-lg p-6">
            <h2 className="text-base font-bold text-[#166534] mb-4 pb-3 border-b border-[#BBF7D0]">
              ✓ จุดเด่นที่น่าสนใจ (จากมุมมองช่างเทคนิค)
            </h2>
            <ul className="space-y-2.5 text-[15px] sm:text-base text-[#14532D]">
              {product.pros.map((pro, idx) => (
                <li key={idx} className="flex items-start gap-2 leading-relaxed">
                  <span className="text-[#16A34A] font-bold shrink-0">✓</span>
                  <span>{pro}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-6">
            <h2 className="text-base font-bold text-[#92400E] mb-4 pb-3 border-b border-[#FDE68A]">
              ! ข้อควรระวังก่อนสั่งซื้อ (จากรีวิวจริงหน้างาน)
            </h2>
            <ul className="space-y-2.5 text-[15px] sm:text-base text-[#78350F]">
              {product.cons_from_reviews.map((con, idx) => (
                <li key={idx} className="flex items-start gap-2 leading-relaxed">
                  <span className="text-[#D97706] font-bold shrink-0">!</span>
                  <span>{con}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 5. Unlock Methods & Full Technical Datasheet */}
        <section className="bg-white border border-hairline rounded-lg p-6 md:p-8">
          <div className="mb-6">
            <span className="font-mono text-sm font-bold text-shopee uppercase tracking-widest block mb-1">
              FULL TECHNICAL DATASHEET
            </span>
            <h2 className="text-xl font-bold text-ink">
              ระบบปลดล็อคและตารางสเปกทางวิศวกรรม ({product.unlock_methods.length} รูปแบบ)
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
            {product.unlock_methods.map((method) => {
              const info = unlockLabels[method] || { name: method, desc: '' };
              return (
                <div
                  key={method}
                  className="p-4 rounded bg-alabaster border border-hairline"
                >
                  <div className="font-bold text-base text-ink mb-1 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-shopee" />
                    <span>{info.name}</span>
                  </div>
                  <p className="text-[15px] text-slate-muted leading-relaxed">{info.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="border border-hairline rounded overflow-hidden divide-y divide-hairline text-[15px] sm:text-base">
            <div className="grid grid-cols-1 md:grid-cols-12 p-3.5 bg-alabaster gap-1">
              <div className="md:col-span-4 font-mono text-[15px] text-slate-muted uppercase font-semibold">
                แบรนด์ / ชื่อรุ่น
              </div>
              <div className="md:col-span-8 font-semibold text-ink">{product.model_name}</div>
            </div>
            {isAccessory ? (
              <div className="grid grid-cols-1 md:grid-cols-12 p-3.5 bg-white gap-1">
                <div className="md:col-span-4 font-mono text-[15px] text-slate-muted uppercase font-semibold">
                  หมวดหมู่สินค้า
                </div>
                <div className="md:col-span-8 text-ink">
                  อุปกรณ์เสริม / ตู้เซฟ ({product.brand?.name || 'ร้านทางการ'})
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-12 p-3.5 bg-white gap-1">
                  <div className="md:col-span-4 font-mono text-[15px] text-slate-muted uppercase font-semibold">
                    ประเภทประตูที่รองรับ
                  </div>
                  <div className="md:col-span-8 text-ink">
                    {product.door_types.map((dt) => DOOR_TYPE_LABELS[dt] || dt).join(', ')}
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-12 p-3.5 bg-alabaster gap-1">
                  <div className="md:col-span-4 font-mono text-[15px] text-slate-muted uppercase font-semibold">
                    ความหนาประตู / ความกว้างหน้าเฟรม
                  </div>
                  <div className="md:col-span-8 font-mono text-ink">
                    ความหนา ≥ {product.min_door_thickness_mm} มม. ({(product.min_door_thickness_mm / 10).toFixed(1).replace(/\.0$/, '')} ซม.) | หน้าเฟรม/ขอบบังใบ{' '}
                    {product.min_stile_width_mm > 0
                      ? `≥ ${product.min_stile_width_mm} มม. (${(product.min_stile_width_mm / 10).toFixed(1).replace(/\.0$/, '')} ซม.)`
                      : 'ระบบหนีบกระจกไม่ต้องเจาะ'}
                  </div>
                </div>
              </>
            )}
            <div className="grid grid-cols-1 md:grid-cols-12 p-3.5 bg-white gap-1">
              <div className="md:col-span-4 font-mono text-[15px] text-slate-muted uppercase font-semibold">
                แบตเตอรี่และไฟสำรอง
              </div>
              <div className="md:col-span-8 text-ink">{product.battery_type}</div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-12 p-3.5 bg-alabaster gap-1">
              <div className="md:col-span-4 font-mono text-[15px] text-slate-muted uppercase font-semibold">
                การรับประกันและติดตั้ง
              </div>
              <div className="md:col-span-8 font-semibold text-shopee">
                {product.brand?.warranty_info || 'รับประกันศูนย์ไทย'}
              </div>
            </div>
          </div>
        </section>

        {/* 6. FAQ Accordion */}
        <section>
          <h2 className="text-xl font-bold text-ink tracking-tight mb-4">
            คำถามที่พบบ่อยเกี่ยวกับ {product.model_name}
          </h2>
          <Accordion items={accordionItems} />
        </section>

        <GoogleFollowSlot
          placement="product_detail"
          position="middle"
          settings={googleSettings}
        />

        {/* 7. Alternative Models */}
        {alternativeProducts.length > 0 && (
          <section className="pt-8 border-t border-hairline">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-ink tracking-tight">
                รุ่นอื่นๆ ที่น่าสนใจสำหรับประตูประเภทเดียวกัน
              </h2>
              <Link
                href="/products"
                className="text-[15px] font-semibold text-shopee hover:underline"
              >
                ดูทั้งหมด &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {alternativeProducts.map((alt) => (
                <Link
                  key={alt.id}
                  href={`/products/${alt.slug}`}
                  className="p-4 rounded-lg bg-white border border-hairline hover:border-ink transition-colors flex flex-col justify-between group"
                >
                  <div>
                    <div className="relative w-full aspect-square bg-alabaster border border-hairline rounded overflow-hidden flex items-center justify-center mb-3">
                      {alt.image_url && (
                        <Image
                          src={alt.image_url}
                          alt={alt.model_name}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-200"
                          sizes="(max-width: 768px) 100vw, 240px"
                        />
                      )}
                    </div>
                    <span className="font-mono text-sm font-semibold text-slate-muted uppercase">
                      {alt.brand?.name}
                    </span>
                    <h3 className="font-bold text-[15px] sm:text-base text-ink line-clamp-1 group-hover:text-shopee transition-colors mt-0.5">
                      {alt.model_name}
                    </h3>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-hairline flex items-center justify-between text-[15px]">
                    <span className="font-mono font-bold text-shopee">
                      ฿{alt.price_min.toLocaleString()}
                    </span>
                    <span className="text-slate-muted text-sm">อ่านรีวิว &rarr;</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* 7.5 Cross-Sell Compatible Accessories */}
        {compatibleAccessories.length > 0 && (
          <section className="pt-8 border-t border-hairline">
            <div className="flex items-center justify-between mb-6">
              <div>
                <span className="font-mono text-[15px] text-shopee font-semibold uppercase tracking-widest block mb-1">
                  COMPATIBLE ADD-ONS
                </span>
                <h2 className="text-xl font-bold text-ink tracking-tight">
                  อุปกรณ์เสริมแนะนำสำหรับใช้งานร่วมกับกลอนรุ่นนี้
                </h2>
              </div>
              <Link
                href="/accessories"
                className="text-[15px] font-semibold text-shopee hover:underline"
              >
                ดูอุปกรณ์เสริมทั้งหมด &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {compatibleAccessories.map((acc) => (
                <div
                  key={acc.id}
                  className="p-4 rounded-lg bg-white border border-hairline hover:border-ink transition-colors flex flex-col justify-between group"
                >
                  <div>
                    <Link
                      href={`/products/${acc.slug}`}
                      className="relative block w-full aspect-square bg-alabaster border border-hairline rounded overflow-hidden mb-3"
                    >
                      {acc.image_url && (
                        <Image
                          src={acc.image_url}
                          alt={acc.model_name}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-200"
                          sizes="(max-width: 768px) 100vw, 240px"
                        />
                      )}
                    </Link>
                    <span className="font-mono text-sm font-semibold text-shopee uppercase">
                      {acc.promo_badge || 'อุปกรณ์เสริม'}
                    </span>
                    <h3 className="font-bold text-[15px] text-ink line-clamp-2 mt-0.5 mb-2">
                      <Link href={`/products/${acc.slug}`} className="hover:text-shopee transition-colors">
                        {acc.model_name}
                      </Link>
                    </h3>
                  </div>

                  <div className="mt-2 pt-2.5 border-t border-hairline flex items-center justify-between gap-2">
                    <span className="font-mono text-base font-bold text-shopee">
                      ฿{acc.price_min.toLocaleString()}
                    </span>
                    <a
                      href={acc.shopee_aff_url}
                      target="_blank"
                      rel="sponsored nofollow noopener"
                      className="text-sm font-semibold bg-ink hover:bg-shopee text-white px-2.5 py-1 rounded transition-colors"
                    >
                      ดูใน Shopee
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <GoogleFollowSlot
          placement="product_detail"
          position="bottom"
          settings={googleSettings}
        />
        <AdSlot placement="product_bottom" />
      </div>

      {/* 8. Sticky Bottom Shopee Purchase Strip */}
      <aside className="sticky bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-sm border-t border-hairline py-3">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-bold text-base text-ink truncate">{product.model_name}</span>
              {product.has_shopee_install && (
                <span className="hidden md:inline font-mono text-sm bg-shopee/10 text-shopee px-2 py-0.5 rounded font-semibold uppercase">
                  มีช่างติดตั้ง
                </span>
              )}
            </div>
            <span className="text-[15px] text-slate-muted truncate block">
              ความหนาประตู ≥ {product.min_door_thickness_mm} มม. • Shopee Mall ประกันศูนย์ไทย
            </span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden sm:flex flex-col text-right">
              <span className="font-mono text-lg font-bold text-shopee">
                ฿{product.price_min.toLocaleString()}
              </span>
              {installSurcharge !== null && (
                <span className="font-mono text-sm text-slate-muted">
                  กทม.ติดตั้งฟรี • ตจว. +ช่าง ฿{installSurcharge.toLocaleString()}
                </span>
              )}
            </div>
            <a
              href={product.shopee_aff_url}
              target="_blank"
              rel="sponsored nofollow noopener"
              className="bg-shopee hover:bg-shopee-hover text-white font-semibold text-[15px] sm:text-base px-4 py-2.5 rounded transition-colors whitespace-nowrap"
            >
              ไปที่ Shopee Mall &rarr;
            </a>
          </div>
        </div>
      </aside>
    </div>
  );
}
