import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { fetchBrands, fetchProducts } from '@/lib/supabase';
import { buildPageMetadata, buildSiteUrl } from '@/lib/site';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { JsonLd, buildItemListSchema } from '@/components/seo/JsonLd';
import { Badge } from '@/components/ui/Badge';
import { ProductsCatalogClient } from '@/components/products/ProductsCatalogClient';

export const revalidate = 3600;

export const metadata: Metadata = buildPageMetadata({
  title: 'รวมกลอนประตูดิจิตอลและอุปกรณ์เสริมทั้งหมด 2026 | ค้นหาและกรองสเปกละเอียด',
  description:
    'แค็ตตาล็อกกลอนประตูดิจิตอล (Digital Door Lock) และอุปกรณ์เสริมทั้งหมดจากร้านทางการ Shopee Mall กรองละเอียดได้ตามแบรนด์ ประเภทประตู รูปทรงกลอน ระบบปลดล็อค ช่วงราคา และขนาดความหนาประตูของคุณ',
  path: '/products',
});

export default async function ProductsIndexPage() {
  const [allProducts, brands] = await Promise.all([
    fetchProducts({ includeAccessories: true, inStockOnly: false }),
    fetchBrands(),
  ]);

  const lockCount = allProducts.filter((p) => p.product_category !== 'accessory' && p.is_in_stock).length;
  const accessoryCount = allProducts.filter((p) => p.product_category === 'accessory' && p.is_in_stock).length;

  const itemListSchema = buildItemListSchema(
    'รวมกลอนประตูดิจิตอลและอุปกรณ์เสริมทั้งหมด (DoorLockSpec)',
    allProducts.slice(0, 50).map((p, idx) => ({
      position: idx + 1,
      name: p.model_name,
      url: buildSiteUrl(`/products/${p.slug}`),
    }))
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10 space-y-8 w-full">
      <JsonLd data={itemListSchema} />

      <Breadcrumbs items={[{ label: 'กลอนประตูดิจิตอล & สินค้าทั้งหมด', href: '/products' }]} />

      {/* Header Band */}
      <header className="bg-white border border-hairline rounded-lg p-6 md:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-3 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="ink">FULL PRODUCT CATALOG</Badge>
            <Badge variant="shopee">กรองละเอียดครบ 8 มิติ</Badge>
            <Badge variant="neutral">อัปเดตสเปก &amp; ราคา 2026</Badge>
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-ink tracking-tight">
            รวมกลอนประตูดิจิตอล &amp; อุปกรณ์เสริมทั้งหมด
          </h1>
          <p className="text-base text-slate-muted leading-relaxed">
            คัดกรองรุ่นที่ตรงกับบานประตูบ้านคุณได้ละเอียดที่สุด ทั้งแบรนด์ หมวดหมู่ ประเภทประตูทั้ง 7 แบบ รูปทรงกลอน ระบบปลดล็อค ช่วงราคา ไปจนถึงกรอกความหนาและขอบบังใบประตูของคุณเอง
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 shrink-0">
          <div className="bg-alabaster border border-hairline rounded-lg px-4 py-3 text-center">
            <span className="font-mono text-2xl font-bold text-ink block">{lockCount}</span>
            <span className="text-xs text-slate-muted">กลอนประตู</span>
          </div>
          <div className="bg-alabaster border border-hairline rounded-lg px-4 py-3 text-center">
            <span className="font-mono text-2xl font-bold text-ink block">{accessoryCount}</span>
            <span className="text-xs text-slate-muted">อุปกรณ์เสริม</span>
          </div>
          <div className="bg-alabaster border border-hairline rounded-lg px-4 py-3 text-center">
            <span className="font-mono text-2xl font-bold text-shopee block">{brands.length}</span>
            <span className="text-xs text-slate-muted">แบรนด์แท้</span>
          </div>
        </div>
      </header>

      {/* Full Interactive Filterable Catalog */}
      <Suspense
        fallback={
          <div className="bg-white border border-hairline rounded-lg p-12 text-center text-slate-muted">
            กำลังโหลดรายการสินค้าและตัวกรอง...
          </div>
        }
      >
        <ProductsCatalogClient products={allProducts} brands={brands} />
      </Suspense>

      {/* Bottom Helper Links */}
      <section className="bg-white border border-hairline rounded-lg p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-ink">ยังไม่แน่ใจว่ารุ่นไหนเหมาะกับประตูบ้านคุณ?</h2>
          <p className="text-sm text-slate-muted mt-0.5">
            ลองดูคู่มือวัดขนาดประตู 4 จุด หรือเปรียบเทียบสเปก 2–3 รุ่นแบบเทียบช่องต่อช่องได้เลย
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            href="/wiki/door-measurement-guide"
            className="px-4 py-2 rounded border border-hairline bg-alabaster hover:bg-sand text-ink text-sm font-semibold transition-colors"
          >
            คู่มือวัดขนาดประตู 4 จุด
          </Link>
          <Link
            href="/compare"
            className="px-4 py-2 rounded bg-ink hover:bg-shopee text-white text-sm font-semibold transition-colors"
          >
            เปรียบเทียบรุ่นชนรุ่น &rarr;
          </Link>
        </div>
      </section>
    </div>
  );
}
