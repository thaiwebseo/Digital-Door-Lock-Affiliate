import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Product, ProductWithBrand } from '@/types/database';
import { AffiliateButton } from '@/components/ui/AffiliateButton';
import { Badge } from '@/components/ui/Badge';
import {
  DOOR_TYPE_LABELS,
  UNLOCK_METHOD_LABELS,
  getInstallSurcharge,
  getLabScore,
} from '@/lib/doorLockLabels';
import { LabScoreBar } from './LabScoreBar';

interface ProductCardProps {
  product: Product | ProductWithBrand;
  rankNumber?: number;
  highlightText?: string;
  className?: string;
}

export function ProductCard({
  product,
  rankNumber,
  highlightText,
  className = '',
}: ProductCardProps) {
  const labScore = getLabScore(product.slug);
  const installSurcharge = getInstallSurcharge(product.price_min, product.price_with_install);

  return (
    <article
      id={product.slug}
      className={`bg-white border border-hairline rounded-lg overflow-hidden ${className}`}
    >
      {/* Top Architectural Strip */}
      {rankNumber !== undefined && (
        <div
          className={`px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-hairline ${
            rankNumber === 1 ? 'bg-ink text-white' : 'bg-sand text-ink'
          }`}
        >
          <div className="flex items-center gap-2.5 font-mono text-[15px]">
            <span className="font-bold uppercase tracking-wider">RANK #{rankNumber}</span>
            {highlightText && (
              <>
                <span className="opacity-40">|</span>
                <span className="font-medium">{highlightText}</span>
              </>
            )}
          </div>
          <span
            className={`font-mono text-sm font-semibold px-2 py-0.5 rounded ${
              rankNumber === 1 ? 'bg-white/15 text-white' : 'bg-white border border-hairline text-ink'
            }`}
          >
            SPEC SCORE: {labScore.toFixed(1)} / 10
          </span>
        </div>
      )}

      <div className="p-5 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Product Visual & Lab Score */}
        <div className="lg:col-span-4 flex flex-col gap-3">
          <Link
            href={`/products/${product.slug}`}
            className="relative w-full aspect-square bg-alabaster rounded border border-hairline overflow-hidden flex items-center justify-center group"
          >
            {product.image_url ? (
              <Image
                src={product.image_url}
                alt={`กลอนประตูดิจิตอล ${product.model_name}`}
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-200"
                sizes="(max-width: 768px) 100vw, 280px"
              />
            ) : (
              <span className="text-slate-muted text-[15px]">ไม่มีรูปภาพสินค้า</span>
            )}
          </Link>

          <LabScoreBar
            score={labScore}
            label="ความเสถียรและความเข้ากันได้"
          />

          <div className="flex flex-wrap gap-1.5">
            {product.promo_badge && <Badge variant="shopee">{product.promo_badge}</Badge>}
            {product.has_shopee_install && (
              <Badge variant="success">มีช่างติดตั้ง Shopee</Badge>
            )}
          </div>
        </div>

        {/* Right: Specs, Pros/Cons, and CTAs */}
        <div className="lg:col-span-8 flex flex-col justify-between gap-4">
          <div>
            {/* Title & Pricing */}
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-3 pb-4 border-b border-hairline">
              <div>
                <h3 className="text-lg md:text-xl font-bold text-ink">
                  <Link href={`/products/${product.slug}`} className="hover:text-shopee transition-colors">
                    {product.model_name}
                  </Link>
                </h3>
                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  {product.door_types.map((dt) => (
                    <span
                      key={dt}
                      className="text-sm font-mono font-medium bg-sand border border-hairline px-2 py-0.5 rounded text-ink"
                    >
                      {DOOR_TYPE_LABELS[dt] || dt}
                    </span>
                  ))}
                </div>
              </div>

              <div className="text-left sm:text-right shrink-0">
                <span className="font-mono text-sm uppercase tracking-wider text-slate-muted block">
                  {product.price_with_install ? 'เครื่อง / ติดตั้ง กทม.ฟรี' : 'ราคา Shopee Mall'}
                </span>
                <span className="font-mono text-2xl font-bold text-shopee">
                  ฿{product.price_min.toLocaleString()}
                </span>
                {installSurcharge !== null && (
                  <span className="text-[15px] text-slate-muted block">
                    ต่างจังหวัด +ช่าง ฿{installSurcharge.toLocaleString()}
                  </span>
                )}
              </div>
            </div>

            {/* 4-Point Engineering Spec Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 my-4">
              <div className="bg-alabaster p-3 rounded border border-hairline">
                <span className="font-mono text-sm text-slate-muted uppercase block mb-0.5">
                  ความหนาประตู
                </span>
                <span className="text-[15px] sm:text-base font-semibold text-ink">
                  ≥ {product.min_door_thickness_mm} มม.
                </span>
              </div>
              <div className="bg-alabaster p-3 rounded border border-hairline">
                <span className="font-mono text-sm text-slate-muted uppercase block mb-0.5">
                  ขอบบังใบขั้นต่ำ
                </span>
                <span className="text-[15px] sm:text-base font-semibold text-ink">
                  {product.min_stile_width_mm > 0 ? `≥ ${product.min_stile_width_mm} มม.` : 'บานเปลือย'}
                </span>
              </div>
              <div className="col-span-2 bg-alabaster p-3 rounded border border-hairline">
                <span className="font-mono text-sm text-slate-muted uppercase block mb-0.5">
                  ระบบพลังงาน
                </span>
                <span className="text-[15px] font-semibold text-ink truncate block" title={product.battery_type}>
                  {product.battery_type}
                </span>
              </div>
            </div>

            {/* Unlock Methods */}
            <div className="flex flex-wrap gap-1.5 mb-4">
              {product.unlock_methods.map((method) => (
                <span
                  key={method}
                  className="bg-sand border border-hairline text-ink text-sm px-2.5 py-0.5 rounded-full font-medium"
                >
                  {UNLOCK_METHOD_LABELS[method] || method}
                </span>
              ))}
            </div>

            {/* Pros & Real-world Cons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[15px]">
              {product.pros?.length > 0 && (
                <div className="bg-[#F0FDF4] border border-[#BBF7D0] p-3.5 rounded">
                  <span className="font-bold text-[#166534] block mb-1.5">
                    ✓ จุดเด่นจากการทดสอบ
                  </span>
                  <ul className="space-y-1 text-[#14532D]">
                    {product.pros.slice(0, 3).map((pro, i) => (
                      <li key={i} className="leading-relaxed">• {pro}</li>
                    ))}
                  </ul>
                </div>
              )}
              {product.cons_from_reviews?.length > 0 && (
                <div className="bg-[#FFFBEB] border border-[#FDE68A] p-3.5 rounded">
                  <span className="font-bold text-[#92400E] block mb-1.5">
                    ! ข้อควรระวังหน้างาน
                  </span>
                  <ul className="space-y-1 text-[#78350F]">
                    {product.cons_from_reviews.slice(0, 3).map((con, i) => (
                      <li key={i} className="leading-relaxed">• {con}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Action Footer */}
          <div className="pt-4 border-t border-hairline flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-4 text-[15px]">
              <Link
                href={`/products/${product.slug}`}
                className="font-semibold text-ink hover:text-shopee transition-colors underline underline-offset-4"
              >
                อ่านรีวิวเจาะลึก
              </Link>
              <Link
                href="/wiki/door-measurement-guide"
                className="text-slate-muted hover:text-ink transition-colors"
              >
                📏 วิธีวัดขนาดประตู
              </Link>
            </div>
            <AffiliateButton href={product.shopee_aff_url} size="md" className="w-full sm:w-auto">
              เช็คราคาโปรโมชั่นบน Shopee
            </AffiliateButton>
          </div>
        </div>
      </div>
    </article>
  );
}
