import React from 'react';
import { Product, ProductWithBrand } from '@/types/database';
import {
  DOOR_TYPE_SHORT_LABELS,
  UNLOCK_METHOD_LABELS,
  getInstallSurcharge,
} from '@/lib/doorLockLabels';

interface SpecTableProps {
  products: (Product | ProductWithBrand)[];
  className?: string;
}

export function SpecTable({ products, className = '' }: SpecTableProps) {
  if (!products.length) return null;

  return (
    <div className={`overflow-x-auto rounded-lg border border-hairline bg-white ${className}`}>
      <table className="w-full text-left text-[15px] md:text-base text-ink border-collapse min-w-[640px]">
        <thead>
          <tr className="bg-sand border-b border-hairline text-ink font-mono text-[15px] uppercase tracking-wider">
            <th className="py-3.5 px-4 font-semibold min-w-[160px]">หัวข้อสเปก</th>
            {products.map((p) => (
              <th key={p.id} className="py-3.5 px-4 font-semibold min-w-[200px]">
                {p.model_name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-hairline bg-white">
          <tr>
            <td className="py-3 px-4 font-semibold text-ink bg-alabaster">กทม.-ปริมณฑล (ติดตั้งฟรี)</td>
            {products.map((p) => (
              <td key={p.id} className="py-3 px-4 font-mono font-bold text-shopee">
                ฿{p.price_min.toLocaleString()}
              </td>
            ))}
          </tr>

          <tr>
            <td className="py-3 px-4 font-semibold text-ink bg-alabaster">ค่าช่างติดตั้งต่างจังหวัด</td>
            {products.map((p) => {
              const surcharge = getInstallSurcharge(p.price_min, p.price_with_install);
              return (
                <td key={p.id} className="py-3 px-4 font-mono font-medium text-ink">
                  {surcharge !== null ? `+฿${surcharge.toLocaleString()}` : 'เฉพาะสินค้า'}
                </td>
              );
            })}
          </tr>

          <tr>
            <td className="py-3 px-4 font-semibold text-ink bg-alabaster">ประเภทประตูที่รองรับ</td>
            {products.map((p) => (
              <td key={p.id} className="py-3 px-4 text-slate-muted">
                {p.door_types.map((dt) => DOOR_TYPE_SHORT_LABELS[dt] || dt).join(', ')}
              </td>
            ))}
          </tr>

          <tr>
            <td className="py-3 px-4 font-semibold text-ink bg-alabaster">ความหนาประตูขั้นต่ำ</td>
            {products.map((p) => (
              <td key={p.id} className="py-3 px-4 font-mono font-semibold text-ink">
                ≥ {p.min_door_thickness_mm} มม.
              </td>
            ))}
          </tr>

          <tr>
            <td className="py-3 px-4 font-semibold text-ink bg-alabaster">
              ระยะขอบประตู (Stile Width)
            </td>
            {products.map((p) => (
              <td key={p.id} className="py-3 px-4 font-mono font-semibold text-ink">
                ≥ {p.min_stile_width_mm} มม.
              </td>
            ))}
          </tr>

          <tr>
            <td className="py-3 px-4 font-semibold text-ink bg-alabaster">ระบบปลดล็อค</td>
            {products.map((p) => (
              <td key={p.id} className="py-3 px-4">
                <div className="flex flex-wrap gap-1">
                  {p.unlock_methods.map((method) => (
                    <span
                      key={method}
                      className="inline-block bg-sand border border-hairline px-2 py-0.5 rounded text-sm text-ink"
                    >
                      {UNLOCK_METHOD_LABELS[method] || method}
                    </span>
                  ))}
                </div>
              </td>
            ))}
          </tr>

          <tr>
            <td className="py-3 px-4 font-semibold text-ink bg-alabaster">ระบบพลังงาน</td>
            {products.map((p) => (
              <td key={p.id} className="py-3 px-4 text-slate-muted text-[15px]">
                {p.battery_type}
              </td>
            ))}
          </tr>

          <tr>
            <td className="py-3 px-4 font-semibold text-ink bg-alabaster">บริการติดตั้ง Shopee</td>
            {products.map((p) => (
              <td key={p.id} className="py-3 px-4 font-mono text-[15px]">
                {p.has_shopee_install ? (
                  <span className="text-[#166534] font-semibold">● มีบริการช่าง</span>
                ) : (
                  <span className="text-slate-muted">— เฉพาะเครื่อง</span>
                )}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
