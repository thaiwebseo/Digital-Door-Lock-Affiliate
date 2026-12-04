import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { SAMPLE_DOOR_TYPES } from '@/lib/data';
import { productMatchesDoorType } from '@/lib/doorLockLabels';
import { fetchProducts } from '@/lib/supabase';
import { buildPageMetadata } from '@/lib/site';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { Badge } from '@/components/ui/Badge';

export const revalidate = 3600;

export const metadata: Metadata = buildPageMetadata({
  title: `เลือกกลอนประตูดิจิตอลตามประเภทประตู (${SAMPLE_DOOR_TYPES.length} ประเภท) | DoorLockSpec`,
  description:
    'เลือก Digital Door Lock ให้เหมาะกับบานประตูของคุณ: บานเปิดทุกประเภท, บานเลื่อนคู่ (ชนกลาง), บานเลื่อนเดี่ยว (ชนริม), บานสวิง, กระจกบานเปลือย และประตูรั้วภายนอกกันน้ำ',
  path: '/door-type',
});

export default async function DoorTypeIndexPage() {
  const locks = await fetchProducts({ includeAccessories: false, inStockOnly: true });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10 space-y-8">
      <Breadcrumbs items={[{ label: 'แบ่งตามประเภทประตู', href: '/door-type' }]} />

      <header className="bg-white border border-hairline rounded-lg p-6 md:p-8 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="ink">Silo 1: Door Architectures</Badge>
          <Badge variant="shopee">เลือกตรงสเปกบานประตู {SAMPLE_DOOR_TYPES.length} ประเภท</Badge>
        </div>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-ink tracking-tight">
          เลือก Digital Door Lock ตามประเภทบานประตู
        </h1>
        <p className="text-base text-slate-muted leading-relaxed max-w-3xl">
          ประตูแต่ละชนิดใช้ตลับกุญแจ (Mortise) และขนาดหน้าเฟรมต่างกัน กดเลือกประเภทประตูของคุณด้านล่างเพื่อดูเฉพาะรุ่นที่รองรับตามสเปกจริง
        </p>
      </header>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {SAMPLE_DOOR_TYPES.map((dt, idx) => {
          const matchingCount = locks.filter((p) =>
            productMatchesDoorType(p.door_types, dt.slug)
          ).length;

          return (
            <article
              key={dt.id}
              className="bg-white border border-hairline rounded-lg p-6 flex flex-col justify-between gap-5 hover:border-ink transition-colors"
            >
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-sm font-bold text-shopee uppercase tracking-wider">
                    0{idx + 1} • {dt.name_en}
                  </span>
                  <Badge variant="brand">รองรับ {matchingCount} รุ่น</Badge>
                </div>

                <h2 className="text-xl font-bold text-ink">
                  <Link href={`/door-type/${dt.slug}`} className="hover:text-shopee transition-colors">
                    {dt.name_th}
                  </Link>
                </h2>

                <p className="text-[15px] text-slate-muted leading-relaxed">{dt.description}</p>

                <div className="grid grid-cols-2 gap-3 bg-alabaster border border-hairline rounded p-3.5 text-[15px]">
                  <div>
                    <span className="text-sm text-slate-muted block">ความหนาประตูขั้นต่ำ</span>
                    <strong className="font-mono text-ink">≥ {dt.min_door_thickness_mm} มม.</strong>
                  </div>
                  <div>
                    <span className="text-sm text-slate-muted block">ความกว้างหน้าเฟรม</span>
                    <strong className="font-mono text-ink">≥ {dt.min_frame_width_mm} มม.</strong>
                  </div>
                </div>

                {dt.key_cautions.length > 0 && (
                  <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded p-3.5 text-[15px] text-[#78350F]">
                    <strong className="text-[#92400E] block mb-1">ข้อควรเช็กหน้างาน:</strong>
                    <p>• {dt.key_cautions[0]}</p>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-hairline flex items-center justify-between gap-3">
                <span className="text-sm text-slate-muted font-mono">
                  {dt.recommended_mortise[0]}
                </span>
                <Link
                  href={`/door-type/${dt.slug}`}
                  className="bg-shopee hover:bg-shopee-hover text-white text-[15px] font-semibold px-4 py-2 rounded transition-colors shrink-0"
                >
                  ดูรุ่นที่รองรับ ({matchingCount}) &rarr;
                </Link>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
