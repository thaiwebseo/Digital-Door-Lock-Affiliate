import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { fetchBrands, fetchProducts } from '@/lib/supabase';
import { buildPageMetadata } from '@/lib/site';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { Badge } from '@/components/ui/Badge';

export const revalidate = 3600;

export const metadata: Metadata = buildPageMetadata({
  title: 'รวมแบรนด์กลอนประตูดิจิตอลทางการบน Shopee Mall | DoorLockSpec',
  description:
    'เจาะลึกแบรนด์ Digital Door Lock ประกันศูนย์ไทยแท้ (Conlock, Kadonio และแบรนด์ชั้นนำ) พร้อมข้อมูลการรับประกัน ช่างติดตั้ง และรายการสินค้ารวมทุกรุ่น',
  path: '/brands',
});

export default async function BrandsIndexPage() {
  const [brands, allProducts] = await Promise.all([
    fetchBrands(),
    fetchProducts({ includeAccessories: true, inStockOnly: true }),
  ]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10 space-y-8">
      <Breadcrumbs items={[{ label: 'เจาะลึกแบรนด์', href: '/brands' }]} />

      <header className="bg-white border border-hairline rounded-lg p-6 md:p-8 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="ink">Silo 3: Official Brands Directory</Badge>
          <Badge variant="shopee">{brands.length} แบรนด์ศูนย์ไทยในระบบ</Badge>
        </div>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-ink tracking-tight">
          เจาะลึกแบรนด์กลอนประตูดิจิตอลร้านทางการ
        </h1>
        <p className="text-base text-slate-muted leading-relaxed max-w-3xl">
          รวมรายชื่อแบรนด์ที่มีประกันศูนย์ไทยและบริการช่างติดตั้งจริงบน Shopee Mall กดเลือกแบรนด์เพื่อดูสเปกทุกรุ่นและการรับประกันหลังการขาย
        </p>
      </header>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {brands.map((brand) => {
          const brandItems = allProducts.filter((p) => p.brand_id === brand.id);
          const locksCount = brandItems.filter((p) => p.product_category !== 'accessory').length;
          const accCount = brandItems.filter((p) => p.product_category === 'accessory').length;

          return (
            <article
              key={brand.id}
              className="bg-white border border-hairline rounded-lg overflow-hidden flex flex-col justify-between hover:border-ink transition-colors"
            >
              <Link
                href={`/brands/${brand.slug}`}
                className="block relative w-full aspect-[5/2] bg-alabaster border-b border-hairline overflow-hidden group"
              >
                {brand.banner_url ? (
                  <img
                    src={brand.banner_url}
                    alt={`แบนเนอร์แบรนด์ ${brand.name}`}
                    className="w-full h-full object-cover object-center group-hover:scale-[1.02] transition-transform duration-200 block"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-sand/60 text-slate-muted">
                    <span className="font-mono text-xs font-bold uppercase tracking-widest text-shopee">
                      OFFICIAL BRAND
                    </span>
                    <span className="text-lg font-bold text-ink mt-1">{brand.name}</span>
                  </div>
                )}
              </Link>

              <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold text-shopee uppercase">
                      OFFICIAL BRAND • {brand.slug}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="brand">กลอน {locksCount} รุ่น</Badge>
                      {accCount > 0 && <Badge variant="neutral">อุปกรณ์เสริม {accCount}</Badge>}
                    </div>
                  </div>

                  <h2 className="text-xl font-bold text-ink">
                    <Link href={`/brands/${brand.slug}`} className="hover:text-shopee transition-colors">
                      {brand.name}
                    </Link>
                  </h2>

                  {brand.warranty_info && (
                    <div className="inline-block bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534] text-sm font-medium px-3 py-1 rounded">
                      {brand.warranty_info}
                    </div>
                  )}

                  {brand.description && (
                    <p className="text-[15px] text-slate-muted leading-relaxed">
                      {brand.description}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-hairline flex items-center justify-between gap-3">
                  <Link
                    href="/compare"
                    className="text-[15px] font-semibold text-slate-muted hover:text-ink"
                  >
                    เทียบรุ่นในระบบ &rarr;
                  </Link>
                  <Link
                    href={`/brands/${brand.slug}`}
                    className="bg-shopee hover:bg-shopee-hover text-white text-[15px] font-semibold px-4 py-2 rounded transition-colors shrink-0"
                  >
                    ดูสินค้ารวมแบรนด์นี้ &rarr;
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
