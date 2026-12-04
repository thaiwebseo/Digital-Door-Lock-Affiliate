import React from 'react';
import { Metadata } from 'next';
import { fetchComparisonArticles, fetchProducts } from '@/lib/supabase';
import { buildPageMetadata } from '@/lib/site';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { Badge } from '@/components/ui/Badge';
import { InteractiveCompareTool } from '@/components/compare/InteractiveCompareTool';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({
  title: 'เครื่องมือเปรียบเทียบกลอนประตูดิจิตอลทุกรุ่น | DoorLockSpec',
  description:
    'เลือกกลอนประตูดิจิตอล 2–3 รุ่นมาเทียบสเปก ราคา กทม./ตจว. ความหนาประตู และฟังก์ชันปลดล็อคแบบจุดต่อจุดจากฐานข้อมูลจริง',
  path: '/compare',
});

interface CompareIndexPageProps {
  searchParams: Promise<{ models?: string }>;
}

export default async function CompareIndexPage({ searchParams }: CompareIndexPageProps) {
  const resolvedParams = await searchParams;
  const rawModels = resolvedParams?.models || '';
  const initialSlugs = rawModels
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const [products, comparisonArticles] = await Promise.all([
    fetchProducts({ includeAccessories: false, inStockOnly: true }),
    fetchComparisonArticles(),
  ]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10 space-y-8">
      <Breadcrumbs items={[{ label: 'เปรียบเทียบรุ่นชนรุ่น', href: '/compare' }]} />

      <header className="bg-white border border-hairline rounded-lg p-6 md:p-8 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="ink">Silo 4: Spec Comparison Tool</Badge>
          <Badge variant="shopee">เทียบได้ทุกรุ่น 2–3 รุ่นพร้อมกัน</Badge>
        </div>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-ink tracking-tight">
          เปรียบเทียบสเปกกลอนประตูดิจิตอลแบบรุ่นต่อรุ่น
        </h1>
        <p className="text-base text-slate-muted leading-relaxed max-w-3xl">
          เลือกรุ่นที่คุณสนใจได้เอง 2–3 รุ่น ระบบจะดึงข้อมูลราคา กทม./ต่างจังหวัด ขนาดประตูที่รองรับ และตารางเช็กฟังก์ชันปลดล็อคแต่ละระบบมาเทียบให้เห็นความต่างชัดเจน
        </p>
      </header>

      <InteractiveCompareTool
        products={products}
        initialSlugs={initialSlugs}
        comparisonArticles={comparisonArticles}
      />
    </div>
  );
}
