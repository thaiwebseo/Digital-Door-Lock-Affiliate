'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ProductWithBrand, UnlockMethodOption } from '@/types/database';
import { ComparisonWithMeta } from '@/lib/compareArticles';
import {
  DOOR_TYPE_SHORT_LABELS,
  UNLOCK_METHOD_LABELS,
  getInstallSurcharge,
  getLabScore,
} from '@/lib/doorLockLabels';
import { AffiliateButton } from '@/components/ui/AffiliateButton';
import { Badge } from '@/components/ui/Badge';

interface InteractiveCompareToolProps {
  products: ProductWithBrand[];
  initialSlugs: string[];
  comparisonArticles: ComparisonWithMeta[];
}

const ALL_UNLOCK_ORDER: UnlockMethodOption[] = [
  '3d_face',
  'palm_vein',
  'fingerprint',
  'keycard',
  'passcode',
  'mechanical_key',
  'app',
  'apple_watch',
  'nfc_tag',
  'airtag',
  'wifi_gateway',
  'otp_remote',
  'google_home',
  'amazon_alexa',
  'voice_assistant',
];

const LOCK_STYLE_LABELS: Record<string, string> = {
  push_pull: 'Push-Pull (มือจับยาว / อัตโนมัติ)',
  lever_handle: 'Lever Handle (ก้านโยกมาตรฐาน)',
  sliding_narrow: 'Sliding Narrow (บานเลื่อน / กรอบแคบ)',
  knob_replacement: 'Knob Replacement (แทนลูกบิดเดิม)',
  rim_lock: 'Rim Lock (ติดเสริมไม่ต้องรื้อเดิม)',
  glass_clamp: 'Glass Clamp (หนีบกระจกบานเปลือย)',
};

export function InteractiveCompareTool({
  products,
  initialSlugs,
  comparisonArticles,
}: InteractiveCompareToolProps) {
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(() => {
    const valid = initialSlugs.filter((s) => products.some((p) => p.slug === s));
    if (valid.length >= 2) return valid.slice(0, 3);
    return products.slice(0, 2).map((p) => p.slug);
  });

  const [onlyDiffs, setOnlyDiffs] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [brandFilter, setBrandFilter] = useState<string>('all');

  const brandOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of products) {
      if (p.brand?.slug && p.brand?.name) {
        map.set(p.brand.slug, p.brand.name);
      }
    }
    return Array.from(map.entries()).map(([slug, name]) => ({ slug, name }));
  }, [products]);

  const filteredOptions = useMemo(() => {
    if (brandFilter === 'all') return products;
    return products.filter((p) => p.brand?.slug === brandFilter);
  }, [products, brandFilter]);

  const selectedProducts = useMemo(() => {
    return selectedSlugs
      .map((slug) => products.find((p) => p.slug === slug))
      .filter((p): p is ProductWithBrand => Boolean(p));
  }, [selectedSlugs, products]);

  const syncUrl = (slugs: string[]) => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    if (slugs.length > 0) {
      params.set('models', slugs.join(','));
    }
    window.history.replaceState(null, '', `/compare?${params.toString()}`);
  };

  const handleSelectModel = (slotIndex: number, nextSlug: string) => {
    setSelectedSlugs((prev) => {
      const updated = [...prev];
      updated[slotIndex] = nextSlug;
      syncUrl(updated);
      return updated;
    });
  };

  const handleAddThirdSlot = () => {
    if (selectedSlugs.length >= 3) return;
    const fallback =
      products.find((p) => !selectedSlugs.includes(p.slug))?.slug || products[0]?.slug;
    if (!fallback) return;
    const updated = [...selectedSlugs, fallback];
    setSelectedSlugs(updated);
    syncUrl(updated);
  };

  const handleRemoveSlot = (slotIndex: number) => {
    if (selectedSlugs.length <= 2) return;
    const updated = selectedSlugs.filter((_, i) => i !== slotIndex);
    setSelectedSlugs(updated);
    syncUrl(updated);
  };

  const handleCopyShareLink = async () => {
    try {
      const url = `${window.location.origin}/compare?models=${selectedSlugs.join(',')}`;
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(false);
    }
  };

  const relevantUnlockMethods = useMemo(() => {
    const used = new Set<UnlockMethodOption>();
    for (const p of selectedProducts) {
      for (const m of p.unlock_methods || []) {
        used.add(m);
      }
    }
    return ALL_UNLOCK_ORDER.filter((m) => used.has(m));
  }, [selectedProducts]);

  const visibleUnlockMethods = useMemo(() => {
    if (!onlyDiffs) return relevantUnlockMethods;
    return relevantUnlockMethods.filter((method) => {
      const states = selectedProducts.map((p) => p.unlock_methods?.includes(method));
      return new Set(states).size > 1;
    });
  }, [relevantUnlockMethods, selectedProducts, onlyDiffs]);

  const checkAllEqual = (values: Array<string | number | boolean | null | undefined>) => {
    if (!onlyDiffs || values.length <= 1) return false;
    return new Set(values.map((v) => String(v ?? ''))).size === 1;
  };

  return (
    <div className="space-y-8">
      {/* Model Selector Bar */}
      <section className="bg-white border border-hairline rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-mono text-sm font-bold text-shopee uppercase tracking-wider block">
              CUSTOM COMPARE BUILDER
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-ink">
              เลือกรุ่นที่ต้องการเปรียบเทียบ ({selectedProducts.length} รุ่น)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {brandOptions.length > 1 && (
              <select
                value={brandFilter}
                onChange={(e) => setBrandFilter(e.target.value)}
                className="px-3 py-1.5 text-[15px] border border-hairline rounded bg-alabaster text-ink"
              >
                <option value="all">ทุกแบรนด์ ({products.length} รุ่น)</option>
                {brandOptions.map((b) => (
                  <option key={b.slug} value={b.slug}>
                    เฉพาะ {b.name}
                  </option>
                ))}
              </select>
            )}

            {selectedSlugs.length < 3 && products.length >= 3 && (
              <button
                type="button"
                onClick={handleAddThirdSlot}
                className="px-3 py-1.5 rounded bg-ink hover:bg-shopee text-white text-[15px] font-semibold transition-colors"
              >
                + เพิ่มรุ่นที่ 3 เทียบพร้อมกัน
              </button>
            )}

            <button
              type="button"
              onClick={handleCopyShareLink}
              className="px-3 py-1.5 rounded border border-hairline bg-alabaster hover:bg-sand text-ink text-[15px] font-semibold transition-colors"
            >
              {copiedLink ? '✓ คัดลอกลิงก์เทียบคู่นี้แล้ว' : 'แชร์ลิงก์คู่นี้'}
            </button>
          </div>
        </div>

        <div
          className={`grid grid-cols-1 gap-4 ${
            selectedSlugs.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'
          }`}
        >
          {selectedSlugs.map((slug, idx) => (
            <div
              key={idx}
              className="bg-alabaster border border-hairline rounded-lg p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={`compare-slot-${idx}`}
                  className="font-mono text-sm font-bold text-shopee uppercase"
                >
                  รุ่นที่ {idx + 1}
                </label>
                {selectedSlugs.length > 2 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveSlot(idx)}
                    className="text-sm text-rose-700 font-semibold hover:underline"
                  >
                    นำออก
                  </button>
                )}
              </div>
              <select
                id={`compare-slot-${idx}`}
                value={slug}
                onChange={(e) => handleSelectModel(idx, e.target.value)}
                className="w-full px-3 py-2 text-[15px] border border-hairline rounded bg-white text-ink font-medium"
              >
                {!filteredOptions.some((o) => o.slug === slug) &&
                  (() => {
                    const curr = products.find((p) => p.slug === slug);
                    return curr ? (
                      <option value={curr.slug}>
                        {curr.model_name} (฿{curr.price_min.toLocaleString()})
                      </option>
                    ) : null;
                  })()}
                {filteredOptions.map((p) => (
                  <option key={p.id} value={p.slug}>
                    {p.brand?.name ? `[${p.brand.name}] ` : ''}
                    {p.model_name} • ฿{p.price_min.toLocaleString()}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-[15px] font-semibold text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={onlyDiffs}
              onChange={(e) => setOnlyDiffs(e.target.checked)}
              className="accent-shopee w-4 h-4"
            />
            <span>แสดงเฉพาะสเปกที่แตกต่างกัน (ซ่อนหัวข้อที่เหมือนกัน)</span>
          </label>
          <span className="text-sm text-slate-muted">
            ข้อมูลดึงตรงจากฐานข้อมูลล่าสุดทั้งหมด {products.length} รุ่น
          </span>
        </div>
      </section>

      {/* Side-by-Side Summary Cards */}
      {selectedProducts.length > 0 && (
        <section
          className={`grid grid-cols-1 gap-5 ${
            selectedProducts.length === 3 ? 'lg:grid-cols-3' : 'md:grid-cols-2'
          }`}
        >
          {selectedProducts.map((product, idx) => {
            const installSurcharge = getInstallSurcharge(
              product.price_min,
              product.price_with_install
            );
            const score = getLabScore(product.slug);

            return (
              <article
                key={`${product.id}-${idx}`}
                className="bg-white border border-hairline rounded-lg p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="ink">รุ่นที่ {idx + 1}</Badge>
                    <span className="font-mono text-sm font-bold text-slate-muted">
                      SPEC SCORE {score}/10
                    </span>
                  </div>

                  <Link
                    href={`/products/${product.slug}`}
                    className="relative block aspect-square bg-alabaster rounded border border-hairline overflow-hidden group"
                  >
                    {product.image_url ? (
                      <Image
                        src={product.image_url}
                        alt={product.model_name}
                        fill
                        sizes="(max-width: 768px) 100vw, 320px"
                        className="object-cover group-hover:scale-105 transition-transform duration-200"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-sm text-slate-muted font-mono">
                        NO IMAGE
                      </div>
                    )}
                  </Link>

                  <div>
                    {product.brand?.name && (
                      <div className="font-mono text-sm text-shopee font-semibold uppercase">
                        {product.brand.name}
                      </div>
                    )}
                    <h3 className="text-lg font-bold text-ink mt-0.5 leading-snug">
                      <Link
                        href={`/products/${product.slug}`}
                        className="hover:text-shopee transition-colors"
                      >
                        {product.model_name}
                      </Link>
                    </h3>
                  </div>

                  <div className="bg-alabaster border border-hairline rounded p-3.5">
                    <div className="text-sm text-slate-muted">
                      {product.has_shopee_install
                        ? 'ราคาเครื่อง / กทม.-ปริมณฑลติดตั้งฟรี'
                        : 'ราคาสินค้า Shopee Mall'}
                    </div>
                    <div className="font-mono text-2xl font-bold text-shopee mt-0.5">
                      ฿{product.price_min.toLocaleString()}
                    </div>
                    {installSurcharge !== null && (
                      <div className="text-sm text-slate-muted mt-0.5">
                        ต่างจังหวัด +ช่าง ฿{installSurcharge.toLocaleString()}
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-hairline">
                  <AffiliateButton href={product.shopee_aff_url} fullWidth size="md">
                    เช็คราคาบน Shopee Mall
                  </AffiliateButton>
                  <Link
                    href={`/products/${product.slug}`}
                    className="block text-center text-[15px] font-semibold text-ink hover:text-shopee py-1.5"
                  >
                    ดูรีวิวและวิธีวัดประตูรุ่นนี้ &rarr;
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Detailed Spec Comparison Table */}
      {selectedProducts.length >= 2 && (
        <section className="space-y-3">
          <h2 className="text-xl md:text-2xl font-bold text-ink">
            ตารางเปรียบเทียบสเปกและฟังก์ชันแบบละเอียด
          </h2>

          <div className="overflow-x-auto rounded-lg border border-hairline bg-white">
            <table className="w-full text-left border-collapse text-[15px] min-w-[680px]">
              <thead>
                <tr className="bg-sand border-b border-hairline text-ink font-mono text-sm uppercase">
                  <th className="py-3.5 px-4 font-semibold min-w-[180px]">หัวข้อเปรียบเทียบ</th>
                  {selectedProducts.map((p, idx) => (
                    <th key={`${p.id}-h-${idx}`} className="py-3.5 px-4 font-semibold min-w-[210px]">
                      {p.model_name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {!checkAllEqual(selectedProducts.map((p) => p.price_min)) && (
                  <tr>
                    <td className="py-3 px-4 font-semibold text-ink bg-alabaster">
                      ราคา (กทม. ติดตั้งฟรี)
                    </td>
                    {selectedProducts.map((p, idx) => (
                      <td key={`${p.id}-p-${idx}`} className="py-3 px-4 font-mono font-bold text-shopee">
                        ฿{p.price_min.toLocaleString()}
                      </td>
                    ))}
                  </tr>
                )}

                {!checkAllEqual(
                  selectedProducts.map((p) => getInstallSurcharge(p.price_min, p.price_with_install))
                ) && (
                  <tr>
                    <td className="py-3 px-4 font-semibold text-ink bg-alabaster">
                      ค่าช่างติดตั้งต่างจังหวัด
                    </td>
                    {selectedProducts.map((p, idx) => {
                      const s = getInstallSurcharge(p.price_min, p.price_with_install);
                      return (
                        <td key={`${p.id}-s-${idx}`} className="py-3 px-4 font-mono font-medium text-ink">
                          {s !== null ? `+฿${s.toLocaleString()}` : 'เฉพาะสินค้า'}
                        </td>
                      );
                    })}
                  </tr>
                )}

                {!checkAllEqual(selectedProducts.map((p) => p.lock_style || '')) && (
                  <tr>
                    <td className="py-3 px-4 font-semibold text-ink bg-alabaster">รูปแบบตัวกลอน</td>
                    {selectedProducts.map((p, idx) => (
                      <td key={`${p.id}-st-${idx}`} className="py-3 px-4 text-slate-muted">
                        {(p.lock_style && LOCK_STYLE_LABELS[p.lock_style]) || 'มาตรฐาน'}
                      </td>
                    ))}
                  </tr>
                )}

                {!checkAllEqual(selectedProducts.map((p) => p.door_types.join(','))) && (
                  <tr>
                    <td className="py-3 px-4 font-semibold text-ink bg-alabaster">
                      ประเภทประตูที่รองรับ
                    </td>
                    {selectedProducts.map((p, idx) => (
                      <td key={`${p.id}-dt-${idx}`} className="py-3 px-4 text-slate-muted">
                        {p.door_types.map((dt) => DOOR_TYPE_SHORT_LABELS[dt] || dt).join(', ')}
                      </td>
                    ))}
                  </tr>
                )}

                {!checkAllEqual(selectedProducts.map((p) => p.min_door_thickness_mm)) && (
                  <tr>
                    <td className="py-3 px-4 font-semibold text-ink bg-alabaster">
                      ความหนาประตูขั้นต่ำ
                    </td>
                    {selectedProducts.map((p, idx) => (
                      <td key={`${p.id}-th-${idx}`} className="py-3 px-4 font-mono font-semibold text-ink">
                        ≥ {p.min_door_thickness_mm} มม.
                      </td>
                    ))}
                  </tr>
                )}

                {!checkAllEqual(selectedProducts.map((p) => p.min_stile_width_mm)) && (
                  <tr>
                    <td className="py-3 px-4 font-semibold text-ink bg-alabaster">
                      ความกว้างหน้าเฟรมขั้นต่ำ
                    </td>
                    {selectedProducts.map((p, idx) => (
                      <td key={`${p.id}-sw-${idx}`} className="py-3 px-4 font-mono font-semibold text-ink">
                        ≥ {p.min_stile_width_mm} มม.
                      </td>
                    ))}
                  </tr>
                )}

                {!checkAllEqual(selectedProducts.map((p) => p.battery_type)) && (
                  <tr>
                    <td className="py-3 px-4 font-semibold text-ink bg-alabaster">ระบบพลังงาน</td>
                    {selectedProducts.map((p, idx) => (
                      <td key={`${p.id}-bat-${idx}`} className="py-3 px-4 text-slate-muted">
                        {p.battery_type}
                      </td>
                    ))}
                  </tr>
                )}

                {/* Unlock Method Matrix Section */}
                <tr className="bg-sand/50">
                  <td
                    colSpan={selectedProducts.length + 1}
                    className="py-2.5 px-4 font-mono text-sm font-bold text-ink uppercase tracking-wider"
                  >
                    เปรียบเทียบระบบปลดล็อคทีละฟังก์ชัน ({visibleUnlockMethods.length} รายการ)
                  </td>
                </tr>

                {visibleUnlockMethods.map((method) => (
                  <tr key={method}>
                    <td className="py-2.5 px-4 font-medium text-ink bg-alabaster">
                      {UNLOCK_METHOD_LABELS[method] || method}
                    </td>
                    {selectedProducts.map((p, idx) => {
                      const supported = p.unlock_methods?.includes(method);
                      return (
                        <td key={`${p.id}-${method}-${idx}`} className="py-2.5 px-4 font-semibold">
                          {supported ? (
                            <span className="text-[#166534]">✓ รองรับ</span>
                          ) : (
                            <span className="text-slate-muted">— ไม่มี</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}

                {/* Pros & Cons */}
                <tr>
                  <td className="py-3 px-4 font-semibold text-ink bg-alabaster align-top">
                    จุดเด่นสำคัญ
                  </td>
                  {selectedProducts.map((p, idx) => (
                    <td key={`${p.id}-pros-${idx}`} className="py-3 px-4 align-top">
                      <ul className="space-y-1.5 text-[15px] text-[#166534]">
                        {(p.pros || []).slice(0, 4).map((item, i) => (
                          <li key={i}>• {item}</li>
                        ))}
                      </ul>
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="py-3 px-4 font-semibold text-ink bg-alabaster align-top">
                    ข้อควรระวังหน้างาน
                  </td>
                  {selectedProducts.map((p, idx) => (
                    <td key={`${p.id}-cons-${idx}`} className="py-3 px-4 align-top">
                      <ul className="space-y-1.5 text-[15px] text-[#92400E]">
                        {(p.cons_from_reviews || []).slice(0, 3).map((item, i) => (
                          <li key={i}>• {item}</li>
                        ))}
                      </ul>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Curated SEO Comparison Guides */}
      {comparisonArticles.length > 0 && (
        <section className="space-y-4 pt-4 border-t border-hairline">
          <div>
            <span className="font-mono text-sm font-bold text-shopee uppercase tracking-wider block">
              EXPERT HEAD-TO-HEAD ARTICLES
            </span>
            <h2 className="text-xl font-bold text-ink">
              บทความเปรียบเทียบคู่ฮิตและคำตัดสินโดยช่าง ({comparisonArticles.length} บทความ)
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {comparisonArticles.map((art) => (
              <Link
                key={art.slug}
                href={`/compare/${art.slug}`}
                className="bg-white border border-hairline hover:border-ink rounded-lg p-5 transition-colors space-y-2 group"
              >
                <span className="font-mono text-sm font-semibold text-shopee block">
                  บทความเทียบคู่ฮิต &rarr;
                </span>
                <h3 className="text-base font-bold text-ink group-hover:text-shopee transition-colors">
                  {art.title}
                </h3>
                <p className="text-[15px] text-slate-muted line-clamp-2">{art.summary}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
