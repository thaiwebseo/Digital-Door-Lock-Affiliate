import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { MOCK_PRODUCTS } from '@/data/mockProducts';
import { ProductWithBrand } from '@/types/database';
import {
  DOOR_TYPE_SHORT_LABELS,
  UNLOCK_METHOD_LABELS,
  getInstallSurcharge,
} from '@/lib/doorLockLabels';

interface HomeComparisonMatrixProps {
  products?: ProductWithBrand[];
}

export function HomeComparisonMatrix({
  products = MOCK_PRODUCTS,
}: HomeComparisonMatrixProps) {
  return (
    <section id="comparison" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="font-mono text-[15px] font-semibold tracking-wider uppercase text-shopee block mb-1">
            SPEC COMPARISON MATRIX
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
            ตารางเปรียบเทียบสเปกกลอนประตูดิจิทัลยอดนิยม 2026
          </h2>
          <p className="text-base text-slate-muted mt-1">
            เทียบจุดสำคัญแบบรุ่นต่อรุ่น: ความหนาบานประตู, ระบบพลังงาน, และความคุ้มค่า
          </p>
        </div>

        <span className="font-mono text-sm text-slate-muted bg-sand border border-hairline px-3 py-1 rounded self-start sm:self-auto">
          เลื่อนแนวนอนเพื่อดูสเปกทั้งหมด &rarr;
        </span>
      </div>

      <div className="bg-white border border-hairline rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-base min-w-[820px]">
            <thead>
              <tr className="bg-sand border-b border-hairline font-mono text-[15px] font-semibold text-ink uppercase tracking-wider">
                <th className="py-3.5 px-4 w-[240px]">รุ่นและแบรนด์</th>
                <th className="py-3.5 px-3">ราคา / กทม.ฟรีติดตั้ง</th>
                <th className="py-3.5 px-3">ค่าช่างต่างจังหวัด</th>
                <th className="py-3.5 px-3">ประเภทประตู</th>
                <th className="py-3.5 px-3">หนาขั้นต่ำ</th>
                <th className="py-3.5 px-3">ระบบปลดล็อค</th>
                <th className="py-3.5 px-3">ระบบพลังงาน</th>
                <th className="py-3.5 px-4 text-right">Shopee</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-alabaster transition-colors">
                  <td className="py-3.5 px-4 font-semibold text-ink">
                    <Link href={`/products/${p.slug}`} className="flex items-center gap-3 group/link">
                      <div className="relative w-10 h-10 rounded bg-alabaster shrink-0 overflow-hidden border border-hairline">
                        {p.image_url && (
                          <Image
                            src={p.image_url}
                            alt={p.model_name}
                            fill
                            className="object-cover group-hover/link:scale-105 transition-transform"
                            sizes="40px"
                          />
                        )}
                      </div>
                      <div>
                        <div className="font-mono text-sm text-slate-muted uppercase">
                          {p.brand?.name}
                        </div>
                        <div className="text-[15px] font-bold text-ink line-clamp-1 group-hover/link:text-shopee transition-colors">
                          {p.model_name}
                        </div>
                      </div>
                    </Link>
                  </td>

                  <td className="py-3.5 px-3 font-mono font-bold text-ink">
                    ฿{p.price_min.toLocaleString()}
                  </td>

                  <td className="py-3.5 px-3 font-mono text-slate-muted">
                    {(() => {
                      const surcharge = getInstallSurcharge(p.price_min, p.price_with_install);
                      return surcharge !== null ? (
                        <span className="font-semibold text-[#166534]">
                          +฿{surcharge.toLocaleString()}
                        </span>
                      ) : (
                        <span>—</span>
                      );
                    })()}
                  </td>

                  <td className="py-3.5 px-3">
                    <div className="flex flex-wrap gap-1">
                      {p.door_types.map((dt) => (
                        <span
                          key={dt}
                          className="text-sm bg-alabaster border border-hairline px-1.5 py-0.5 rounded font-medium text-ink"
                        >
                          {DOOR_TYPE_SHORT_LABELS[dt] || dt}
                        </span>
                      ))}
                    </div>
                  </td>

                  <td className="py-3.5 px-3 font-mono font-semibold text-ink">
                    ≥ {p.min_door_thickness_mm} มม.
                  </td>

                  <td className="py-3.5 px-3 text-[15px] text-slate-muted">
                    {p.unlock_methods
                      .slice(0, 3)
                      .map((m) => UNLOCK_METHOD_LABELS[m] || m)
                      .join(', ')}
                    {p.unlock_methods.length > 3 && ` +${p.unlock_methods.length - 3}`}
                  </td>

                  <td className="py-3.5 px-3 text-[15px] text-slate-muted max-w-[150px] truncate" title={p.battery_type}>
                    {p.battery_type}
                  </td>

                  <td className="py-3.5 px-4 text-right">
                    <a
                      href={p.shopee_aff_url}
                      target="_blank"
                      rel="sponsored nofollow noopener"
                      className="inline-block bg-shopee hover:bg-shopee-hover text-white text-[15px] font-semibold px-3 py-1.5 rounded transition-colors whitespace-nowrap"
                    >
                      เช็คราคา
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
