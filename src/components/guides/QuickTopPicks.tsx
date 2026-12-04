import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ProductWithBrand } from '@/types/database';
import { Badge } from '@/components/ui/Badge';

interface QuickTopPicksProps {
  products: ProductWithBrand[];
  productNotes?: Record<string, string>;
  className?: string;
}

const topPickBadges = [
  {
    ribbon: 'แนะนำอันดับ 1',
    ribbonClass: 'bg-shopee text-white',
  },
  {
    ribbon: 'แนะนำอันดับ 2',
    ribbonClass: 'bg-ink text-white',
  },
  {
    ribbon: 'แนะนำอันดับ 3',
    ribbonClass: 'bg-ink text-white',
  },
];

export function QuickTopPicks({
  products,
  productNotes,
  className = '',
}: QuickTopPicksProps) {
  const topThree = products.slice(0, 3);

  return (
    <section className={`my-8 ${className}`}>
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-5 gap-2">
        <div>
          <span className="font-mono text-sm font-semibold text-shopee uppercase tracking-widest block mb-1">
            QUICK SKIM SUMMARY
          </span>
          <h2 className="text-xl md:text-2xl font-bold text-ink tracking-tight">
            สรุป 3 อันดับแรกสำหรับคนต้องการรุ่นจบไว
          </h2>
        </div>
        <p className="text-[15px] text-slate-muted">เปรียบเทียบสเปกเด่นและโปรโมชันพร้อมช่างติดตั้ง</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {topThree.map((product, index) => {
          const meta = topPickBadges[index] || topPickBadges[0];
          return (
            <div
              key={product.id}
              className="bg-white border border-hairline rounded-lg p-5 flex flex-col justify-between relative overflow-hidden group"
            >
              <div
                className={`absolute top-0 right-0 px-3 py-1 font-mono text-sm font-bold tracking-wider rounded-bl z-10 ${meta.ribbonClass}`}
              >
                {meta.ribbon}
              </div>

              <div>
                <div className="mb-3 pt-1">
                  {product.promo_badge && (
                    <Badge variant={index === 0 ? 'shopee' : 'neutral'}>{product.promo_badge}</Badge>
                  )}
                </div>

                <Link
                  href={`/products/${product.slug}`}
                  className="relative w-full aspect-square bg-alabaster border border-hairline rounded overflow-hidden flex items-center justify-center mb-3 block"
                >
                  {product.image_url ? (
                    <Image
                      src={product.image_url}
                      alt={product.model_name}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-200"
                      sizes="(max-width: 768px) 100vw, 320px"
                    />
                  ) : (
                    <span className="text-slate-muted text-[15px]">ไม่มีรูป</span>
                  )}
                </Link>

                <h3 className="font-bold text-base md:text-base text-ink line-clamp-1 mb-1">
                  <Link href={`/products/${product.slug}`} className="hover:text-shopee transition-colors">
                    {product.model_name}
                  </Link>
                </h3>
                <p className="text-[15px] text-slate-muted line-clamp-2 leading-relaxed mb-4">
                  {productNotes?.[product.id] ||
                    product.pros?.[0] ||
                    `รองรับความหนาประตู ≥ ${product.min_door_thickness_mm} มม. • ${product.battery_type}`}
                </p>

                <div className="space-y-1.5 py-2.5 px-3 bg-alabaster border border-hairline rounded mb-4 text-[15px]">
                  <div className="flex justify-between">
                    <span className="text-slate-muted">ความหนาประตู:</span>
                    <span className="font-mono font-semibold text-ink">
                      ≥ {product.min_door_thickness_mm} มม.
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-muted">บริการช่าง:</span>
                    <span className="font-semibold text-shopee">
                      {product.has_shopee_install ? 'มีช่าง Shopee Mall' : 'เฉพาะตัวเครื่อง'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-[15px] text-slate-muted">ราคาเริ่มต้น</span>
                  <span className="font-mono text-xl font-bold text-ink">
                    ฿{product.price_min.toLocaleString()}
                  </span>
                </div>

                <a
                  href={product.shopee_aff_url}
                  target="_blank"
                  rel="sponsored nofollow noopener"
                  data-product-slug={product.slug}
                  className="w-full flex items-center justify-center gap-1.5 bg-shopee hover:bg-shopee-hover text-white text-[15px] font-semibold py-2.5 px-3 rounded transition-colors active:translate-y-px"
                >
                  <span>เช็คราคา Shopee Mall</span>
                  <span>&rarr;</span>
                </a>
                <a
                  href={`#rank-${index + 1}`}
                  className="block text-center text-sm text-slate-muted hover:text-ink transition-colors py-0.5"
                >
                  อ่านรีวิวเจาะลึก &amp; สเปก &darr;
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
