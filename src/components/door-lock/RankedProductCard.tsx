import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ProductWithBrand } from '@/types/database';
import { Badge } from '@/components/ui/Badge';
import {
  DOOR_TYPE_LABELS,
  UNLOCK_METHOD_LABELS,
  getInstallSurcharge,
  getLabScore,
} from '@/lib/doorLockLabels';
import { LabScoreBar } from './LabScoreBar';

interface RankedProductCardProps {
  product: ProductWithBrand;
  rank: number;
  highlightTitle?: string;
  className?: string;
}

/**
 * 🔒 PROJECT RULE COMPLIANCE:
 * - ทุกลิงก์ Affiliate ต้องใส่ rel="sponsored nofollow noopener" และ target="_blank"
 * - ดีไซน์อ้างอิง Stitch Screen: 10 กลอนล็อคประตูอัตโนมัติ (Editorial Wirecutter Card)
 */
export function RankedProductCard({
  product,
  rank,
  highlightTitle,
  className = '',
}: RankedProductCardProps) {
  const labScore = getLabScore(product.slug);
  const installSurcharge = getInstallSurcharge(product.price_min, product.price_with_install);

  return (
    <article
      id={`rank-${rank}`}
      className={`bg-white border border-hairline rounded-lg overflow-hidden ${className}`}
    >
      {/* 1. Architectural Top Header Band */}
      <div className="bg-alabaster border-b border-hairline px-5 py-4 md:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div
            className={`w-11 h-11 rounded font-mono font-bold text-lg flex items-center justify-center shrink-0 ${
              rank === 1 ? 'bg-ink text-white' : 'bg-sand text-ink border border-hairline'
            }`}
          >
            #{rank}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="font-mono text-sm font-semibold text-slate-muted uppercase tracking-wider">
                {product.brand?.name || 'Smart Lock'}
              </span>
              {highlightTitle && (
                <Badge variant={rank === 1 ? 'shopee' : 'ink'}>{highlightTitle}</Badge>
              )}
              {product.promo_badge && <Badge variant="neutral">{product.promo_badge}</Badge>}
            </div>
            <h3 className="text-lg md:text-2xl font-bold text-ink leading-snug">
              <Link href={`/products/${product.slug}`} className="hover:text-shopee transition-colors">
                {product.model_name}
              </Link>
            </h3>
          </div>
        </div>

        <div className="flex items-baseline lg:flex-col lg:items-end justify-between shrink-0">
          <span className="font-mono text-sm uppercase tracking-wider text-slate-muted">
            {product.price_with_install ? 'กทม.ฟรีติดตั้ง / ต่างจังหวัด' : 'ราคาเฉพาะสินค้า'}
          </span>
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-shopee">
              ฿{product.price_min.toLocaleString()}
            </span>
            {installSurcharge !== null && (
              <span className="font-mono text-[15px] text-slate-muted">
                (ตจว. +ช่าง ฿{installSurcharge.toLocaleString()})
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 2. Two-Column Spec & Visual Breakdown */}
      <div className="p-5 md:p-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Product Photo & 10-Tick Lab Score */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            <Link
              href={`/products/${product.slug}`}
              className="relative w-full aspect-square bg-alabaster rounded border border-hairline overflow-hidden flex items-center justify-center group"
            >
              {product.image_url ? (
                <Image
                  src={product.image_url}
                  alt={`กลอนประตูดิจิตอล ${product.model_name}`}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                  sizes="(max-width: 768px) 100vw, 380px"
                />
              ) : (
                <span className="text-slate-muted text-[15px]">ไม่มีรูปสินค้า</span>
              )}
            </Link>

            <LabScoreBar
              score={labScore}
              caption="คะแนนประเมินจากสเปกเครื่อง ความรองรับประตูไทย และยอดนิยมบน Shopee Mall"
            />

            <div className="flex flex-wrap gap-1.5">
              {product.has_shopee_install ? (
                <Badge variant="success">✓ มีช่างติดตั้ง Shopee</Badge>
              ) : (
                <Badge variant="neutral">เฉพาะตัวเครื่อง (หาช่างเอง)</Badge>
              )}
              <Badge variant="brand">ประกันศูนย์ไทย</Badge>
            </div>
          </div>

          {/* Right: Laboratory Specifications Table */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-4">
            <div>
              <h4 className="font-mono text-[15px] uppercase tracking-wider text-ink font-bold mb-3">
                ตารางสเปกทางวิศวกรรม (Laboratory Specifications)
              </h4>

              <div className="rounded border border-hairline overflow-hidden divide-y divide-hairline text-[15px] sm:text-base">
                <div className="py-2.5 px-4 flex flex-col sm:flex-row sm:justify-between sm:items-center bg-alabaster gap-1">
                  <span className="font-mono text-[15px] text-slate-muted">ประเภทประตูที่รองรับ</span>
                  <span className="font-semibold text-ink">
                    {product.door_types.map((dt) => DOOR_TYPE_LABELS[dt] || dt).join(', ')}
                  </span>
                </div>
                <div className="py-2.5 px-4 flex flex-col sm:flex-row sm:justify-between sm:items-center bg-white gap-1">
                  <span className="font-mono text-[15px] text-slate-muted">ความหนาประตูขั้นต่ำ</span>
                  <span className="font-mono font-semibold text-ink">
                    ≥ {product.min_door_thickness_mm} มม.
                  </span>
                </div>
                <div className="py-2.5 px-4 flex flex-col sm:flex-row sm:justify-between sm:items-center bg-alabaster gap-1">
                  <span className="font-mono text-[15px] text-slate-muted">ระยะขอบบังใบ (Stile Width)</span>
                  <span className="font-mono font-semibold text-ink">
                    {product.min_stile_width_mm > 0
                      ? `≥ ${product.min_stile_width_mm} มม.`
                      : 'ไม่ต้องเจาะ (หนีบกระจก)'}
                  </span>
                </div>
                <div className="py-2.5 px-4 flex flex-col sm:flex-row sm:justify-between sm:items-center bg-white gap-1">
                  <span className="font-mono text-[15px] text-slate-muted">วิธีการปลดล็อค</span>
                  <span className="font-medium text-ink">
                    {product.unlock_methods.map((m) => UNLOCK_METHOD_LABELS[m] || m).join(' / ')}
                  </span>
                </div>
                <div className="py-2.5 px-4 flex flex-col sm:flex-row sm:justify-between sm:items-center bg-alabaster gap-1">
                  <span className="font-mono text-[15px] text-slate-muted">ระบบพลังงาน</span>
                  <span className="font-medium text-ink">{product.battery_type}</span>
                </div>
              </div>
            </div>

            {/* Pros & Buyer Precautions Side-by-Side */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {product.pros?.length > 0 && (
                <div className="bg-[#F0FDF4] border border-[#BBF7D0] p-4 rounded">
                  <span className="font-bold text-[#166534] text-[15px] block mb-2">
                    ✓ จุดเด่นจากการทดสอบจริง
                  </span>
                  <ul className="space-y-1.5 text-[15px] text-[#14532D]">
                    {product.pros.map((pro, i) => (
                      <li key={i} className="leading-relaxed flex items-start gap-1.5">
                        <span className="text-[#16A34A] font-bold shrink-0">✓</span>
                        <span>{pro}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {product.cons_from_reviews?.length > 0 && (
                <div className="bg-[#FFFBEB] border border-[#FDE68A] p-4 rounded">
                  <span className="font-bold text-[#92400E] text-[15px] block mb-2">
                    ! ข้อควรระวังก่อนสั่งซื้อ (รีวิวจริง)
                  </span>
                  <ul className="space-y-1.5 text-[15px] text-[#78350F]">
                    {product.cons_from_reviews.map((con, i) => (
                      <li key={i} className="leading-relaxed flex items-start gap-1.5">
                        <span className="text-[#D97706] font-bold shrink-0">!</span>
                        <span>{con}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Dual Action Conversion Footer */}
      <div className="bg-alabaster border-t border-hairline px-5 py-4 md:px-6 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4 text-[15px]">
          <Link
            href={`/products/${product.slug}`}
            className="font-semibold text-ink hover:text-shopee underline underline-offset-4 transition-colors"
          >
            อ่านรายงานผลทดสอบฉบับเต็ม &rarr;
          </Link>
          <Link
            href="/wiki/door-measurement-guide"
            className="text-slate-muted hover:text-ink transition-colors"
          >
            📏 เช็ก 4 จุดวัดขนาดประตู
          </Link>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto">
          <a
            href={product.shopee_aff_url}
            target="_blank"
            rel="sponsored nofollow noopener"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded border border-ink bg-white hover:bg-ink hover:text-white text-ink transition-colors text-[15px] font-semibold text-center"
          >
            <span>กทม.ติดตั้งฟรี ฿{product.price_min.toLocaleString()}</span>
          </a>

          <a
            href={product.shopee_aff_url}
            target="_blank"
            rel="sponsored nofollow noopener"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-shopee hover:bg-shopee-hover text-white transition-colors text-[15px] sm:text-base font-semibold active:translate-y-px text-center"
          >
            <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
              <path d="M19.5 7.05h-2.58A4.92 4.92 0 0 0 12 2.5a4.92 4.92 0 0 0-4.92 4.55H4.5A2.5 2.5 0 0 0 2 9.55v10A2.5 2.5 0 0 0 4.5 22h15a2.5 2.5 0 0 0 2.5-2.45v-10a2.5 2.5 0 0 0-2.5-2.5zM12 4.5a2.92 2.92 0 0 1 2.9 2.55H9.1A2.92 2.92 0 0 1 12 4.5zm8 15a.5.5 0 0 1-.5.5h-15a.5.5 0 0 1-.5-.5v-10a.5.5 0 0 1 .5-.5h15a.5.5 0 0 1 .5.5z" />
            </svg>
            <span>
              {installSurcharge !== null
                ? `ติดตั้งต่างจังหวัด +฿${installSurcharge.toLocaleString()} (Shopee)`
                : 'เช็คราคาบน Shopee Mall'}
            </span>
          </a>
        </div>
      </div>
    </article>
  );
}
