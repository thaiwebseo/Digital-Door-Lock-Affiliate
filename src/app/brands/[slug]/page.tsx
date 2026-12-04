import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
  fetchBrandWithProducts,
  fetchBrands,
  fetchGoogleFollowSettings,
} from '@/lib/supabase';
import { buildPageMetadata, buildSiteUrl } from '@/lib/site';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { JsonLd, buildItemListSchema } from '@/components/seo/JsonLd';
import { ProductCard } from '@/components/door-lock/ProductCard';
import { AffiliateButton } from '@/components/ui/AffiliateButton';
import { Badge } from '@/components/ui/Badge';
import { GoogleFollowSlot } from '@/components/ads/GoogleFollowSlot';

export const revalidate = 3600;

export async function generateStaticParams() {
  const brands = await fetchBrands();
  return brands.map((b) => ({ slug: b.slug }));
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const { brand } = await fetchBrandWithProducts(slug);

  if (!brand) {
    return {
      title: 'ไม่พบแบรนด์ที่ค้นหา | Digital Door Lock Specialist',
    };
  }

  const title = `รีวิวกลอนประตูดิจิตอล ${brand.name} ดีไหม? รวมรุ่นยอดนิยมและร้านทางการ Shopee Mall`;
  const description = `เจาะลึกแบรนด์ ${brand.name} ${brand.warranty_info || ''} รีวิวสเปก จุดเด่นและข้อสังเกตจากช่างระบบล็อค พร้อมลิงก์ร้านค้าทางการ Shopee`;

  return buildPageMetadata({
    title,
    description,
    path: `/brands/${slug}`,
    type: 'article',
    imageUrl: brand.banner_url,
    imageAlt: `กลอนประตูดิจิตอล ${brand.name}`,
  });
}

export default async function BrandPage({ params }: PageProps) {
  const { slug } = await params;
  const [{ brand, products: brandProducts }, googleSettings] = await Promise.all([
    fetchBrandWithProducts(slug),
    fetchGoogleFollowSettings(),
  ]);

  if (!brand) {
    notFound();
  }

  const brandLocks = brandProducts.filter((p) => p.product_category !== 'accessory');
  const brandAccessories = brandProducts.filter((p) => p.product_category === 'accessory');

  const itemListSchema = buildItemListSchema(
    `กลอนประตูดิจิตอล ${brand.name}`,
    brandLocks.map((p, idx) => ({
      position: idx + 1,
      name: p.model_name,
      url: buildSiteUrl(`/products/${p.slug}`),
    }))
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10 space-y-10">
      <Breadcrumbs
        items={[
          { label: 'แบรนด์กลอนดิจิตอล', href: '/brands' },
          { label: brand.name, href: `/brands/${slug}` },
        ]}
      />

      <JsonLd data={itemListSchema} />

      {/* Brand Banner */}
      {brand.banner_url && (
        <div className="bg-white border border-hairline rounded-lg overflow-hidden">
          <img
            src={brand.banner_url}
            alt={`แบนเนอร์กลอนประตูดิจิตอล ${brand.name}`}
            className="w-full h-auto block"
          />
        </div>
      )}

      {/* Brand Header */}
      <header className="bg-white border border-hairline rounded-lg p-6 md:p-8">
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <Badge variant="ink">Silo 3: Brands Deep-Dive</Badge>
          {brand.warranty_info && <Badge variant="success">{brand.warranty_info}</Badge>}
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-ink tracking-tight">
              กลอนประตูดิจิตอล {brand.name}
            </h1>
            <p className="mt-3 text-base md:text-base text-slate-muted leading-relaxed max-w-2xl">
              {brand.description}
            </p>
          </div>

          <div className="shrink-0 flex flex-col gap-2">
            <AffiliateButton
              href={brand.official_store_url || 'https://shopee.co.th'}
              size="lg"
              variant="shopee"
            >
              ไปยัง Shopee Mall ทางการ
            </AffiliateButton>
            <span className="font-mono text-sm text-slate-muted text-center">
              สินค้าแท้ 100% ประกันศูนย์ไทย
            </span>
          </div>
        </div>
      </header>

      <GoogleFollowSlot
        placement="brand_detail"
        position="top"
        settings={googleSettings}
      />

      {/* Brand Models */}
      <section>
        <div className="mb-6">
          <span className="font-mono text-[15px] text-shopee font-semibold uppercase tracking-widest block mb-1">
            OFFICIAL LINEUP
          </span>
          <h2 className="text-xl md:text-2xl font-bold text-ink">
            กลอนประตูดิจิตอล {brand.name} บน Shopee ({brandLocks.length} รุ่น)
          </h2>
        </div>

        <div className="space-y-6">
          {brandLocks.length > 0 ? (
            brandLocks.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                rankNumber={index + 1}
                highlightText="รุ่นแนะนำของแบรนด์"
              />
            ))
          ) : (
            <div className="text-center py-12 bg-white border border-dashed border-hairline rounded-lg">
              <p className="text-slate-muted text-base">กำลังอัปเดตข้อมูลรุ่นเพิ่มเติม</p>
            </div>
          )}
        </div>
      </section>

      <GoogleFollowSlot
        placement="brand_detail"
        position="middle"
        settings={googleSettings}
      />

      {/* Brand Accessories & Safes */}
      {brandAccessories.length > 0 && (
        <section>
          <div className="flex items-end justify-between mb-6 gap-4">
            <div>
              <span className="font-mono text-[15px] text-shopee font-semibold uppercase tracking-widest block mb-1">
                ACCESSORIES &amp; SAFES
              </span>
              <h2 className="text-xl md:text-2xl font-bold text-ink">
                อุปกรณ์เสริมและตู้เซฟของ {brand.name} ({brandAccessories.length} รายการ)
              </h2>
            </div>
            <Link
              href="/accessories"
              className="text-[15px] font-semibold text-shopee hover:underline shrink-0"
            >
              ดูหมวดอุปกรณ์เสริมทั้งหมด &rarr;
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {brandAccessories.map((acc) => (
              <Link
                key={acc.id}
                href={`/products/${acc.slug}`}
                className="p-4 bg-white border border-hairline rounded-lg hover:border-ink transition-colors flex items-center gap-3.5 group"
              >
                <div className="relative w-20 h-20 rounded-md border border-hairline bg-alabaster overflow-hidden shrink-0 flex items-center justify-center">
                  {acc.image_url ? (
                    <Image
                      src={acc.image_url}
                      alt={acc.model_name}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-200"
                      sizes="80px"
                    />
                  ) : (
                    <span className="font-mono text-[10px] text-slate-muted">NO IMG</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <span className="font-mono text-xs text-shopee font-semibold uppercase block truncate">
                    {acc.promo_badge || 'อุปกรณ์เสริม'}
                  </span>
                  <h3 className="font-bold text-[15px] sm:text-base text-ink line-clamp-2 leading-snug mt-0.5 group-hover:text-shopee transition-colors">
                    {acc.model_name}
                  </h3>
                  <div className="flex items-center justify-between gap-2 mt-1.5">
                    <span className="font-mono text-[15px] font-bold text-shopee">
                      ฿{acc.price_min.toLocaleString()}
                    </span>
                    <span className="text-sm text-slate-muted group-hover:text-ink transition-colors shrink-0">
                      ดูรายละเอียด &rarr;
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Authenticity Notice */}
      <GoogleFollowSlot
        placement="brand_detail"
        position="bottom"
        settings={googleSettings}
      />
      <section className="p-6 bg-[#FFFBEB] border border-[#FDE68A] rounded-lg">
        <h3 className="text-base font-bold text-[#92400E] mb-2">
          ! ข้อสังเกตสำคัญเมื่อซื้อ {brand.name} บน Shopee
        </h3>
        <p className="text-[15px] md:text-base text-[#78350F] leading-relaxed mb-4">
          ควรสั่งซื้อจากร้านที่มีป้าย <strong>Shopee Mall</strong> หรือร้านที่เป็นตัวแทนแต่งตั้งอย่างเป็นทางการเท่านั้น ระวังสินค้าหิ้วจากต่างประเทศที่เมนูเป็นภาษาจีน หรือระบบ Cloud Server นอกประเทศที่ไม่รองรับการแจ้งเตือนในไทย และไม่มีประกันหากมอเตอร์ตลับกุญแจขัดข้อง
        </p>
        <div className="flex flex-wrap gap-4 text-[15px] font-semibold">
          <Link
            href="/compare/conlock-cl-x1-vs-conlock-cl-x30"
            className="text-ink hover:text-shopee underline underline-offset-4"
          >
            ดูการเปรียบเทียบสเปก {brand.name} รุ่นยอดนิยม &rarr;
          </Link>
        </div>
      </section>
    </div>
  );
}
