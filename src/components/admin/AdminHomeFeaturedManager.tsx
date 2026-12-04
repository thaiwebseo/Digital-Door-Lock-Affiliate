'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Brand, ProductWithBrand } from '@/types/database';
import {
  DEFAULT_AWARD_META,
  DEFAULT_HOME_TOP_PICKS,
  HomeTopPickSlot,
  HomeTopPicksSettings,
  resolveHomeTopThree,
} from '@/lib/homeFeatured';
import { resolveMediaUrl } from '@/lib/media';

interface AdminHomeFeaturedManagerProps {
  brands: Brand[];
  products: ProductWithBrand[];
  initialSettings: HomeTopPicksSettings;
  onSettingsChanged?: (next: HomeTopPicksSettings) => void;
}

export function AdminHomeFeaturedManager({
  brands,
  products,
  initialSettings,
  onSettingsChanged,
}: AdminHomeFeaturedManagerProps) {
  const [slots, setSlots] = useState<[HomeTopPickSlot, HomeTopPickSlot, HomeTopPickSlot]>(
    initialSettings.slots
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const groupedByBrand = useMemo(() => {
    const groups: { brandName: string; items: ProductWithBrand[] }[] = [];
    const seenIds = new Set<string>();

    for (const b of brands) {
      const items = products.filter((p) => p.brand_id === b.id);
      if (items.length > 0) {
        groups.push({ brandName: b.name, items });
        items.forEach((i) => seenIds.add(i.id));
      }
    }

    const leftovers = products.filter((p) => !seenIds.has(p.id));
    if (leftovers.length > 0) {
      groups.push({ brandName: 'อื่นๆ', items: leftovers });
    }
    return groups;
  }, [brands, products]);

  const previewItems = useMemo(
    () => resolveHomeTopThree(products, { slots }),
    [products, slots]
  );

  const updateSlot = (index: 0 | 1 | 2, patch: Partial<HomeTopPickSlot>) => {
    setSlots((prev) => {
      const next = [...prev] as [HomeTopPickSlot, HomeTopPickSlot, HomeTopPickSlot];
      next[index] = { ...next[index], ...patch };
      return next;
    });
    setFeedback(null);
  };

  const swapSlots = (idxA: 0 | 1 | 2, idxB: 0 | 1 | 2) => {
    setSlots((prev) => {
      const next = [...prev] as [HomeTopPickSlot, HomeTopPickSlot, HomeTopPickSlot];
      const temp = next[idxA];
      next[idxA] = next[idxB];
      next[idxB] = temp;
      return next;
    });
    setFeedback(null);
  };

  const handleResetAuto = () => {
    setSlots(DEFAULT_HOME_TOP_PICKS.slots);
    setFeedback(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/home-featured', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings: { slots } }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data?.error || 'บันทึกไม่สำเร็จ' });
        return;
      }
      if (data?.settings) {
        setSlots(data.settings.slots);
        onSettingsChanged?.(data.settings);
      }
      setFeedback({
        type: 'ok',
        text: 'บันทึก 3 รุ่นแนะนำหน้าแรกเรียบร้อยแล้ว! หน้าแรกอัปเดตทันที',
      });
    } catch {
      setFeedback({ type: 'err', text: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์เพื่อบันทึกได้' });
    } finally {
      setSaving(false);
    }
  };

  const duplicateProductWarning = useMemo(() => {
    const picked = slots.map((s) => s.product_id).filter(Boolean);
    return new Set(picked).size !== picked.length;
  }, [slots]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="bg-white border border-hairline rounded-lg p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="font-mono text-sm font-bold text-shopee uppercase tracking-widest block">
            HOME CURATED TOP 3
          </span>
          <h2 className="text-lg font-bold text-ink mt-0.5">
            ตั้งค่า 3 รุ่นแนะนำยอดนิยมหน้าแรก
          </h2>
          <p className="text-[15px] text-slate-muted mt-0.5">
            เลือกสินค้าที่ต้องการโชว์ในโซน &ldquo;3 รุ่นแนะนำยอดนิยมประจำปี 2026&rdquo; ปรับป้ายรางวัลและข้อความจุดเด่นได้เอง
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleResetAuto}
            className="px-3.5 py-2 rounded border border-hairline bg-alabaster hover:bg-sand text-ink text-sm font-semibold transition-colors"
          >
            รีเซ็ตเป็นอัตโนมัติ (ตามยอดขาย)
          </button>
          <Link
            href="/#curated"
            target="_blank"
            className="px-3.5 py-2 rounded border border-hairline bg-white hover:border-ink text-ink text-sm font-semibold transition-colors"
          >
            เปิดดูหน้าแรก &rarr;
          </Link>
        </div>
      </section>

      {/* Live Preview */}
      <section className="bg-white border border-hairline rounded-lg p-5 space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-hairline">
          <div>
            <span className="font-mono text-xs font-bold text-shopee uppercase tracking-widest block">
              LIVE PREVIEW
            </span>
            <h3 className="text-base font-bold text-ink">ตัวอย่างการแสดงผล 3 การ์ดบนหน้าแรก</h3>
          </div>
          <span className="text-sm text-slate-muted">เรียงจากซ้ายไปขวา (อันดับ 1 → 3)</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {previewItems.map(({ product, award, highlight }, idx) => {
            const thumb = resolveMediaUrl(product.image_url);
            return (
              <div
                key={`${idx}-${product.id}`}
                className="border border-hairline rounded-lg p-4 bg-alabaster/40 flex flex-col justify-between gap-3"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-ink text-white">
                      {award}
                    </span>
                    <span className="font-mono text-xs text-slate-muted">ตำแหน่งที่ {idx + 1}</span>
                  </div>

                  <div className="flex items-center gap-3">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={product.model_name}
                        className="w-16 h-16 rounded border border-hairline object-cover bg-white shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded border border-hairline bg-white flex items-center justify-center text-xs text-slate-muted shrink-0">
                        NO IMG
                      </div>
                    )}
                    <div className="min-w-0">
                      <span className="font-mono text-xs text-slate-muted uppercase block truncate">
                        {product.brand?.name || '-'}
                      </span>
                      <div className="font-bold text-ink text-sm line-clamp-2">
                        {product.model_name}
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-slate-muted line-clamp-2 leading-relaxed">
                    {highlight}
                  </p>
                </div>

                <div className="pt-2 border-t border-hairline flex items-center justify-between text-sm">
                  <span className="font-mono font-bold text-shopee">
                    ฿{product.price_min.toLocaleString()}
                  </span>
                  <span className="text-xs text-slate-muted font-mono">
                    ขายแล้ว {(product.sold_count || 0).toLocaleString()}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Slot Editors Form */}
      <form onSubmit={handleSave} className="space-y-4">
        {duplicateProductWarning && (
          <div className="p-3.5 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-sm font-medium">
            ⚠ มีการเลือกสินค้ารุ่นซ้ำกันในหลายตำแหน่ง — ระบบจะดึงรุ่นขายดีอันดับถัดไปมาแทนให้อัตโนมัติ แนะนำให้เลือกคนละรุ่นครับ
          </div>
        )}

        <div className="grid grid-cols-1 gap-4">
          {([0, 1, 2] as const).map((idx) => {
            const slot = slots[idx];
            const selectedProduct = products.find(
              (p) => p.id === slot.product_id || p.slug === slot.product_id
            );

            return (
              <div
                key={idx}
                className="bg-white border border-hairline rounded-lg p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-hairline">
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded bg-ink text-white font-mono text-sm font-bold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <div>
                      <h3 className="font-bold text-ink text-base">
                        ตำแหน่งที่ {idx + 1} (การ์ด{idx === 0 ? 'ซ้าย' : idx === 1 ? 'กลาง' : 'ขวา'})
                      </h3>
                      <p className="text-xs text-slate-muted">
                        {slot.product_id
                          ? `เลือกเอง: ${selectedProduct?.model_name || slot.product_id}`
                          : 'โหมดอัตโนมัติ (ดึงจากรุ่นขายดีอันดับถัดไป)'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => swapSlots(idx, (idx - 1) as 0 | 1 | 2)}
                        className="px-2.5 py-1 rounded border border-hairline bg-alabaster hover:bg-sand text-ink text-xs font-semibold"
                      >
                        เลื่อนขึ้น ↑
                      </button>
                    )}
                    {idx < 2 && (
                      <button
                        type="button"
                        onClick={() => swapSlots(idx, (idx + 1) as 0 | 1 | 2)}
                        className="px-2.5 py-1 rounded border border-hairline bg-alabaster hover:bg-sand text-ink text-xs font-semibold"
                      >
                        เลื่อนลง ↓
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-[15px]">
                  <div className="lg:col-span-7">
                    <label className="font-semibold text-ink block mb-1">
                      เลือกสินค้าสำหรับตำแหน่งที่ {idx + 1}
                    </label>
                    <select
                      value={slot.product_id}
                      onChange={(e) => updateSlot(idx, { product_id: e.target.value })}
                      className="w-full px-3 py-2 border border-hairline rounded bg-alabaster text-ink"
                    >
                      <option value="">
                        — อัตโนมัติ (ดึงรุ่นขายดีอันดับถัดไป) —
                      </option>
                      {groupedByBrand.map((group) => (
                        <optgroup key={group.brandName} label={group.brandName}>
                          {group.items.map((p) => (
                            <option key={p.id} value={p.id}>
                              [{p.product_category === 'accessory' ? 'อุปกรณ์เสริม' : 'กลอนประตู'}]{' '}
                              {p.model_name} • ฿{p.price_min.toLocaleString()} (ขาย{' '}
                              {(p.sold_count || 0).toLocaleString()})
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>

                  <div className="lg:col-span-5">
                    <label className="font-semibold text-ink block mb-1">
                      ป้ายรางวัล (Award Badge)
                    </label>
                    <input
                      type="text"
                      value={slot.award}
                      onChange={(e) => updateSlot(idx, { award: e.target.value })}
                      placeholder={DEFAULT_AWARD_META[idx].award}
                      className="w-full px-3 py-2 font-mono border border-hairline rounded bg-alabaster text-ink"
                    />
                  </div>

                  <div className="lg:col-span-12">
                    <label className="font-semibold text-ink block mb-1">
                      คำอธิบายจุดเด่นย่อ (เว้นว่างเพื่อดึงจากจุดเด่นข้อแรกของสินค้านั้นอัตโนมัติ)
                    </label>
                    <input
                      type="text"
                      value={slot.highlight}
                      onChange={(e) => updateSlot(idx, { highlight: e.target.value })}
                      placeholder={
                        selectedProduct?.pros?.[0] || DEFAULT_AWARD_META[idx].fallbackHighlight
                      }
                      className="w-full px-3 py-2 border border-hairline rounded bg-alabaster text-ink"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Save Bar */}
        <div className="bg-white border border-hairline rounded-lg p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex-1 min-w-[220px]">
            {feedback ? (
              <div
                className={`text-sm font-semibold px-3 py-2 rounded border ${
                  feedback.type === 'ok'
                    ? 'bg-[#DCFCE7] border-[#BBF7D0] text-[#166534]'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
              >
                {feedback.type === 'ok' ? '✓ ' : '⚠ '}
                {feedback.text}
              </div>
            ) : (
              <span className="text-sm text-slate-muted">
                กดบันทึกเพื่ออัปเดตหน้าแรกทันที (สามารถกลับมาเปลี่ยนได้ตลอดเวลา)
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="bg-shopee hover:bg-shopee-hover disabled:opacity-60 text-white text-[15px] font-bold px-6 py-2.5 rounded transition-colors shrink-0"
          >
            {saving ? 'กำลังบันทึก...' : 'บันทึก 3 รุ่นแนะนำหน้าแรก'}
          </button>
        </div>
      </form>
    </div>
  );
}
