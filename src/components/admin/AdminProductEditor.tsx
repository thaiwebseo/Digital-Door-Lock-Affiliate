'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  Brand,
  DoorTypeOption,
  LockStyleOption,
  ProductCategory,
  ProductWithBrand,
  UnlockMethodOption,
} from '@/types/database';
import { DOOR_TYPE_SHORT_LABELS, UNLOCK_METHOD_LABELS } from '@/lib/doorLockLabels';
import { buildSmartProductFaqs } from '@/lib/productFaqs';
import {
  AdminProductFormState,
  ALL_DOOR_TYPES,
  ALL_UNLOCK_METHODS,
  LOCK_STYLES,
} from './adminTypes';
import { AdminImageField } from './AdminImageField';

interface AdminProductEditorProps {
  mode: 'new' | 'edit';
  brands: Brand[];
  products: ProductWithBrand[];
  form: AdminProductFormState;
  setForm: React.Dispatch<React.SetStateAction<AdminProductFormState>>;
  rawShopeeText: string;
  setRawShopeeText: (v: string) => void;
  parserFeedback: string | null;
  onSmartParse: () => void;
  onSave: (e: React.FormEvent) => Promise<void>;
  saving: boolean;
  saveMessage: { type: 'ok' | 'err'; text: string; slug?: string } | null;
  onSelectProductToEdit: (p: ProductWithBrand) => void;
  onSwitchToNew: () => void;
  onBackToCatalog: () => void;
}

export function AdminProductEditor({
  mode,
  brands,
  products,
  form,
  setForm,
  rawShopeeText,
  setRawShopeeText,
  parserFeedback,
  onSmartParse,
  onSave,
  saving,
  saveMessage,
  onSelectProductToEdit,
  onSwitchToNew,
  onBackToCatalog,
}: AdminProductEditorProps) {
  const selectedBrand = brands.find((b) => b.id === form.brandId) || brands[0];
  const selectedBrandSlug = selectedBrand?.slug || 'conlock';

  // ตัวอย่าง FAQ อัตโนมัติตามสเปกปัจจุบันในฟอร์ม (ใช้อ้างอิงหรือกดดึงมาแก้ไขต่อได้เลย)
  const autoPreviewFaqs = useMemo(() => {
    const previewProduct: ProductWithBrand = {
      id: form.editingId || 'preview',
      brand_id: form.brandId,
      slug: form.slug || 'preview-slug',
      shopee_item_id: form.shopeeItemId || null,
      model_name: form.modelName || 'สินค้ารุ่นนี้',
      product_category: form.productCategory,
      lock_style: (form.lockStyle || null) as LockStyleOption | null,
      image_url: form.imageUrl || null,
      price_min: Number(form.priceMin) || 0,
      price_with_install: form.priceWithInstall ? Number(form.priceWithInstall) : null,
      door_types: form.doorTypes,
      min_door_thickness_mm: Number(form.minThickness) || 0,
      min_stile_width_mm: Number(form.minStile) || 0,
      unlock_methods: form.unlockMethods,
      battery_type: form.batteryType,
      has_shopee_install: form.hasShopeeInstall,
      promo_badge: form.promoBadge || null,
      commission_rate: form.commissionRate ? Number(form.commissionRate) : null,
      sold_count: Number(form.soldCount) || 0,
      shopee_aff_url: form.shopeeAffUrl,
      pros: [],
      cons_from_reviews: [],
      is_in_stock: form.isInStock,
      created_at: '',
      updated_at: '',
      brand: selectedBrand,
    };
    return buildSmartProductFaqs(previewProduct);
  }, [form, selectedBrand]);

  const handleLoadAutoFaqsToEdit = () => {
    setForm((prev) => ({
      ...prev,
      customFaqs: autoPreviewFaqs.map((f) => ({ question: f.question, answer: f.answer })),
    }));
  };

  const handleAddFaqRow = () => {
    setForm((prev) => ({
      ...prev,
      customFaqs: [...prev.customFaqs, { question: '', answer: '' }],
    }));
  };

  const handleUpdateFaqRow = (idx: number, field: 'question' | 'answer', value: string) => {
    setForm((prev) => ({
      ...prev,
      customFaqs: prev.customFaqs.map((item, i) =>
        i === idx ? { ...item, [field]: value } : item
      ),
    }));
  };

  const handleRemoveFaqRow = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      customFaqs: prev.customFaqs.filter((_, i) => i !== idx),
    }));
  };

  const handleResetAutoFaqs = () => {
    setForm((prev) => ({ ...prev, customFaqs: [] }));
  };

  const toggleDoorType = (dt: DoorTypeOption) => {
    setForm((prev) => ({
      ...prev,
      doorTypes: prev.doorTypes.includes(dt)
        ? prev.doorTypes.filter((item) => item !== dt)
        : [...prev.doorTypes, dt],
    }));
  };

  const toggleUnlockMethod = (um: UnlockMethodOption) => {
    setForm((prev) => ({
      ...prev,
      unlockMethods: prev.unlockMethods.includes(um)
        ? prev.unlockMethods.filter((item) => item !== um)
        : [...prev.unlockMethods, um],
    }));
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar for Editor View */}
      <div className="bg-white border border-hairline rounded-lg p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="font-mono text-sm font-bold text-shopee uppercase tracking-widest block">
            {mode === 'edit' ? 'PRODUCT EDITOR MODE' : 'CREATE NEW PRODUCT'}
          </span>
          <h2 className="text-lg font-bold text-ink mt-0.5">
            {mode === 'edit'
              ? form.modelName || 'เลือกรุ่นสินค้าที่ต้องการแก้ไข'
              : 'เพิ่มสินค้าใหม่เข้าฐานข้อมูล'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBackToCatalog}
            className="px-3 py-1.5 rounded border border-hairline bg-alabaster hover:bg-sand text-ink text-[15px] font-semibold transition-colors"
          >
            &larr; กลับหน้ารายการสินค้า
          </button>
          {mode === 'edit' && (
            <button
              type="button"
              onClick={onSwitchToNew}
              className="px-3 py-1.5 rounded bg-ink hover:bg-shopee text-white text-[15px] font-semibold transition-colors"
            >
              + เพิ่มสินค้าใหม่
            </button>
          )}
        </div>
      </div>

      {/* Quick Product Switcher when in Edit mode */}
      {mode === 'edit' && products.length > 0 && (
        <div className="bg-white border border-hairline rounded-lg p-4 flex flex-wrap items-center gap-3 text-[15px]">
          <label htmlFor="quick-switch-model" className="font-semibold text-ink shrink-0">
            เลือกรุ่นที่ต้องการแก้ไข:
          </label>
          <select
            id="quick-switch-model"
            value={form.editingId || ''}
            onChange={(e) => {
              const target = products.find((p) => p.id === e.target.value);
              if (target) onSelectProductToEdit(target);
            }}
            className="flex-1 min-w-[240px] px-3 py-2 border border-hairline rounded bg-alabaster text-ink"
          >
            <option value="" disabled>
              — เลือกรุ่นสินค้า ({products.length} รุ่น) —
            </option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.model_name} ({p.unlock_methods?.length || 0} ฟังก์ชัน • ฿
                {p.price_min.toLocaleString()})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Smart Paste Parser Box */}
      <section className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-mono text-sm font-bold text-[#92400E] uppercase tracking-wider block">
              SMART SHOPEE PARSER
            </span>
            <h3 className="text-base font-bold text-[#78350F]">
              วางข้อความจากหน้า Shopee เพื่อแกะสเปกอัตโนมัติ (ไม่ต้องแคปรูป!)
            </h3>
          </div>
          <button
            type="button"
            onClick={onSmartParse}
            className="bg-ink hover:bg-shopee text-white text-[15px] font-semibold px-4 py-2 rounded transition-colors shrink-0"
          >
            แกะสเปกลงฟอร์มอัตโนมัติ
          </button>
        </div>

        <textarea
          rows={4}
          value={rawShopeeText}
          onChange={(e) => setRawShopeeText(e.target.value)}
          placeholder="เข้าหน้า Shopee แล้ว Copy ข้อความ 'รายละเอียดสินค้า + ราคา' มาวางในช่องนี้ -> กดปุ่ม 'แกะสเปกลงฟอร์มอัตโนมัติ'..."
          className="w-full p-3 text-[15px] border border-[#FDE68A] rounded bg-white text-ink focus:outline-none focus:border-ink"
        />

        {parserFeedback && (
          <div className="text-[15px] font-semibold text-[#166534] bg-[#DCFCE7] border border-[#BBF7D0] px-3 py-2 rounded">
            ✓ {parserFeedback}
          </div>
        )}
      </section>

      {/* Product Editor Form */}
      <form
        onSubmit={onSave}
        className="bg-white border border-hairline rounded-lg p-5 sm:p-6 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-hairline">
          <div>
            <span className="font-mono text-sm font-bold uppercase block text-shopee">
              {form.editingId
                ? `กำลังแก้ไข: ${form.editingSlug}`
                : 'โหมดเพิ่มสินค้าใหม่เข้าฐานข้อมูล'}
            </span>
            <h3 className="text-lg font-bold text-ink">
              {form.modelName || 'กรอกรายละเอียดสินค้า'}
            </h3>
          </div>
          {form.editingSlug && (
            <Link
              href={`/products/${form.editingSlug}`}
              target="_blank"
              className="text-[15px] font-semibold text-shopee hover:underline"
            >
              เปิดดูหน้าสินค้าจริง &rarr;
            </Link>
          )}
        </div>

        {/* Basic Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-[15px]">
          <div>
            <label className="font-semibold text-ink block mb-1">แบรนด์</label>
            <select
              value={form.brandId}
              onChange={(e) => setForm((prev) => ({ ...prev, brandId: e.target.value }))}
              className="w-full px-3 py-2 border border-hairline rounded bg-alabaster text-ink"
            >
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-semibold text-ink block mb-1">หมวดหมู่สินค้า</label>
            <select
              value={form.productCategory}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  productCategory: e.target.value as ProductCategory,
                }))
              }
              className="w-full px-3 py-2 border border-hairline rounded bg-alabaster text-ink"
            >
              <option value="lock">กลอนประตูดิจิตอล (lock)</option>
              <option value="accessory">อุปกรณ์เสริม / ตู้เซฟ (accessory)</option>
            </select>
          </div>

          <div>
            <label className="font-semibold text-ink block mb-1">
              รหัสสินค้า Shopee (Item ID)
            </label>
            <input
              type="text"
              value={form.shopeeItemId}
              onChange={(e) => setForm((prev) => ({ ...prev, shopeeItemId: e.target.value }))}
              placeholder="เช่น 24918273645 (ถ้ามี)"
              className="w-full px-3 py-2 font-mono border border-hairline rounded bg-alabaster text-ink"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className="font-semibold text-ink block mb-1">
              ชื่อรุ่นสินค้า (Model Name) *
            </label>
            <input
              type="text"
              required
              value={form.modelName}
              onChange={(e) => setForm((prev) => ({ ...prev, modelName: e.target.value }))}
              placeholder="เช่น Conlock CL-X1 (รุ่นยอดนิยม บานเปิด คอนโด)"
              className="w-full px-3 py-2 border border-hairline rounded bg-alabaster text-ink"
            />
          </div>

          <div>
            <label className="font-semibold text-ink block mb-1">
              URL Slug (ภาษาอังกฤษขีดกลาง) *
            </label>
            <input
              type="text"
              required
              value={form.slug}
              onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))}
              placeholder="conlock-cl-x1"
              className="w-full px-3 py-2 font-mono border border-hairline rounded bg-alabaster text-ink"
            />
          </div>

          <div className="sm:col-span-1 lg:col-span-2">
            <label className="font-semibold text-ink block mb-1">รูปทรงกลอน (Lock Style)</label>
            <select
              value={form.lockStyle}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  lockStyle: e.target.value as LockStyleOption | '',
                }))
              }
              className="w-full px-3 py-2 border border-hairline rounded bg-alabaster text-ink"
            >
              {LOCK_STYLES.map((st) => (
                <option key={st.value} value={st.value}>
                  {st.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Pricing & Shopee Links */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[15px] pt-4 border-t border-hairline">
          <div>
            <label className="font-semibold text-ink block mb-1">
              ราคาเริ่มต้น / กทม.ฟรีติดตั้ง (บาท) *
            </label>
            <input
              type="number"
              required
              value={form.priceMin}
              onChange={(e) => setForm((prev) => ({ ...prev, priceMin: e.target.value }))}
              className="w-full px-3 py-2 font-mono border border-hairline rounded bg-alabaster text-ink"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-semibold text-ink">ราคาต่างจังหวัด (บาท)</label>
              <button
                type="button"
                onClick={() => {
                  const base = Number(form.priceMin);
                  if (base > 0) {
                    setForm((prev) => ({ ...prev, priceWithInstall: String(base + 1000) }));
                  }
                }}
                className="text-sm text-shopee font-semibold hover:underline"
              >
                +1,000 อัตโนมัติ
              </button>
            </div>
            <input
              type="number"
              value={form.priceWithInstall}
              onChange={(e) => setForm((prev) => ({ ...prev, priceWithInstall: e.target.value }))}
              placeholder="เว้นว่างถ้าไม่มีติดตั้ง"
              className="w-full px-3 py-2 font-mono border border-hairline rounded bg-alabaster text-ink"
            />
          </div>

          <div>
            <label className="font-semibold text-ink block mb-1">ป้ายจุดเด่น (Promo Badge)</label>
            <input
              type="text"
              value={form.promoBadge}
              onChange={(e) => setForm((prev) => ({ ...prev, promoBadge: e.target.value }))}
              placeholder="เช่น กันน้ำ IP67 • ติดตั้ง กทม.ฟรี"
              className="w-full px-3 py-2 border border-hairline rounded bg-alabaster text-ink"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="font-semibold text-ink block mb-1">ลิงก์ Shopee Affiliate *</label>
            <input
              type="url"
              required
              value={form.shopeeAffUrl}
              onChange={(e) => setForm((prev) => ({ ...prev, shopeeAffUrl: e.target.value }))}
              placeholder="https://s.shopee.co.th/..."
              className="w-full px-3 py-2 font-mono border border-hairline rounded bg-alabaster text-ink"
            />
          </div>

          <div>
            <label className="font-semibold text-ink block mb-1">ยอดขาย / คอมฯ (%)</label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={form.soldCount}
                onChange={(e) => setForm((prev) => ({ ...prev, soldCount: e.target.value }))}
                placeholder="ยอดขาย"
                className="w-full px-2.5 py-2 font-mono border border-hairline rounded bg-alabaster text-ink"
              />
              <input
                type="number"
                step="0.1"
                value={form.commissionRate}
                onChange={(e) => setForm((prev) => ({ ...prev, commissionRate: e.target.value }))}
                placeholder="%"
                className="w-full px-2.5 py-2 font-mono border border-hairline rounded bg-alabaster text-ink"
              />
            </div>
          </div>

          <div className="sm:col-span-3">
            <AdminImageField
              label="รูปภาพสินค้า (อัปโหลดตรงจากเครื่อง / เลือกจากคลังรูป / วาง URL)"
              value={form.imageUrl}
              onChange={(url) => setForm((prev) => ({ ...prev, imageUrl: url }))}
              brands={brands}
              products={products}
              brandSlug={selectedBrandSlug}
              slugHint={form.slug || form.modelName}
              variant="square"
            />
          </div>
        </div>

        {/* Door Dimensions & Types */}
        <div className="space-y-4 pt-4 border-t border-hairline text-[15px]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-semibold text-ink block mb-1">
                ความหนาประตูขั้นต่ำ (มม.){' '}
                <span className="text-slate-muted font-normal">
                  ({(Number(form.minThickness) / 10 || 0).toFixed(1).replace(/\.0$/, '')} ซม.)
                </span>
              </label>
              <input
                type="number"
                value={form.minThickness}
                onChange={(e) => setForm((prev) => ({ ...prev, minThickness: e.target.value }))}
                className="w-full px-3 py-2 font-mono border border-hairline rounded bg-alabaster text-ink"
              />
            </div>
            <div>
              <label className="font-semibold text-ink block mb-1">
                ความกว้างหน้าเฟรมขั้นต่ำ (มม.){' '}
                <span className="text-slate-muted font-normal">
                  ({(Number(form.minStile) / 10 || 0).toFixed(1).replace(/\.0$/, '')} ซม.)
                </span>
              </label>
              <input
                type="number"
                value={form.minStile}
                onChange={(e) => setForm((prev) => ({ ...prev, minStile: e.target.value }))}
                className="w-full px-3 py-2 font-mono border border-hairline rounded bg-alabaster text-ink"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-ink block mb-2">
              ประเภทประตูที่รองรับ (เลือกได้หลายข้อ)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {ALL_DOOR_TYPES.map((dt) => (
                <label
                  key={dt}
                  className={`flex items-center gap-2 p-2.5 rounded border cursor-pointer ${
                    form.doorTypes.includes(dt)
                      ? 'bg-sand border-ink font-semibold text-ink'
                      : 'bg-alabaster border-hairline text-slate-muted'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={form.doorTypes.includes(dt)}
                    onChange={() => toggleDoorType(dt)}
                    className="accent-shopee"
                  />
                  <span>{DOOR_TYPE_SHORT_LABELS[dt]}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="font-semibold text-ink block mb-2">
              ฟังก์ชันปลดล็อคทั้งหมด ({form.unlockMethods.length} รูปแบบ)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {ALL_UNLOCK_METHODS.map((um) => (
                <label
                  key={um}
                  className={`flex items-center gap-2 p-2 rounded border cursor-pointer text-sm ${
                    form.unlockMethods.includes(um)
                      ? 'bg-sand border-ink font-semibold text-ink'
                      : 'bg-alabaster border-hairline text-slate-muted'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={form.unlockMethods.includes(um)}
                    onChange={() => toggleUnlockMethod(um)}
                    className="accent-shopee shrink-0"
                  />
                  <span className="truncate">{UNLOCK_METHOD_LABELS[um]}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="font-semibold text-ink block mb-1">
              ระบบพลังงาน &amp; พอร์ตสำรอง
            </label>
            <input
              type="text"
              value={form.batteryType}
              onChange={(e) => setForm((prev) => ({ ...prev, batteryType: e.target.value }))}
              className="w-full px-3 py-2 border border-hairline rounded bg-alabaster text-ink"
            />
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="flex items-center gap-2 cursor-pointer font-semibold text-ink">
              <input
                type="checkbox"
                checked={form.hasShopeeInstall}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, hasShopeeInstall: e.target.checked }))
                }
                className="accent-shopee w-4 h-4"
              />
              <span>มีบริการช่างติดตั้งของร้าน (กทม.ฟรี / ตจว. +1,000)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer font-semibold text-ink">
              <input
                type="checkbox"
                checked={form.isInStock}
                onChange={(e) => setForm((prev) => ({ ...prev, isInStock: e.target.checked }))}
                className="accent-ink w-4 h-4"
              />
              <span>มีสินค้าพร้อมขาย (In Stock)</span>
            </label>
          </div>
        </div>

        {/* Pros & Cons */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-hairline text-[15px]">
          <div>
            <label className="font-semibold text-[#166534] block mb-1">
              จุดเด่น (ขึ้นบรรทัดใหม่ = 1 ข้อ)
            </label>
            <textarea
              rows={5}
              value={form.prosText}
              onChange={(e) => setForm((prev) => ({ ...prev, prosText: e.target.value }))}
              placeholder="พิมพ์จุดเด่นบรรทัดละ 1 ข้อ..."
              className="w-full p-3 border border-hairline rounded bg-alabaster text-ink leading-relaxed"
            />
          </div>
          <div>
            <label className="font-semibold text-[#92400E] block mb-1">
              ข้อควรระวัง (ขึ้นบรรทัดใหม่ = 1 ข้อ)
            </label>
            <textarea
              rows={5}
              value={form.consText}
              onChange={(e) => setForm((prev) => ({ ...prev, consText: e.target.value }))}
              placeholder="พิมพ์ข้อควรระวังหน้างานบรรทัดละ 1 ข้อ..."
              className="w-full p-3 border border-hairline rounded bg-alabaster text-ink leading-relaxed"
            />
          </div>
        </div>

        {/* Custom / Smart Product FAQs Section */}
        <div className="pt-5 border-t border-hairline space-y-4 text-[15px]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-ink">
                  คำถามที่พบบ่อยของสินค้ารุ่นนี้ (Product FAQ)
                </span>
                <span
                  className={`font-mono text-xs font-bold px-2 py-0.5 rounded ${
                    form.customFaqs.length > 0
                      ? 'bg-[#DCFCE7] text-[#166534]'
                      : 'bg-sand text-ink'
                  }`}
                >
                  {form.customFaqs.length > 0
                    ? `กำหนดเอง (${form.customFaqs.length} ข้อ)`
                    : `อัตโนมัติตามสเปก (${autoPreviewFaqs.length} ข้อ)`}
                </span>
              </div>
              <p className="text-sm text-slate-muted mt-0.5">
                ค่าเริ่มต้นระบบสร้าง FAQ อัตโนมัติตามสเปกจริงให้แล้ว — หากข้อไหนไม่ตรงสามารถกด &ldquo;ดึงชุดอัตโนมัติมาแก้ไข&rdquo; หรือเพิ่มคำถามเองได้เลย
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {form.customFaqs.length === 0 ? (
                <button
                  type="button"
                  onClick={handleLoadAutoFaqsToEdit}
                  className="px-3 py-1.5 rounded border border-hairline bg-alabaster hover:bg-sand text-ink text-sm font-semibold transition-colors"
                >
                  ดึงชุดอัตโนมัติมาแก้ไข
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleResetAutoFaqs}
                  className="px-3 py-1.5 rounded border border-hairline bg-white hover:bg-rose-50 hover:text-rose-700 text-slate-muted text-sm font-semibold transition-colors"
                >
                  รีเซ็ตกลับเป็นอัตโนมัติ
                </button>
              )}
              <button
                type="button"
                onClick={handleAddFaqRow}
                className="px-3 py-1.5 rounded bg-ink hover:bg-shopee text-white text-sm font-semibold transition-colors"
              >
                + เพิ่มคำถาม
              </button>
            </div>
          </div>

          {form.customFaqs.length > 0 ? (
            <div className="space-y-3">
              {form.customFaqs.map((faq, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-lg border border-hairline bg-alabaster/70 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-shopee uppercase">
                      FAQ #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveFaqRow(idx)}
                      className="text-xs font-semibold text-rose-700 hover:underline"
                    >
                      ลบข้อนี้
                    </button>
                  </div>
                  <input
                    type="text"
                    value={faq.question}
                    onChange={(e) => handleUpdateFaqRow(idx, 'question', e.target.value)}
                    placeholder="คำถาม เช่น รุ่นนี้ติดประตูบานเลื่อนได้ไหม?"
                    className="w-full px-3 py-2 text-sm border border-hairline rounded bg-white text-ink font-semibold"
                  />
                  <textarea
                    rows={2}
                    value={faq.answer}
                    onChange={(e) => handleUpdateFaqRow(idx, 'answer', e.target.value)}
                    placeholder="คำตอบสำหรับลูกค้า..."
                    className="w-full p-2.5 text-sm border border-hairline rounded bg-white text-ink leading-relaxed"
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="p-3.5 rounded-lg border border-dashed border-hairline bg-alabaster/50 space-y-2">
              <div className="text-xs font-mono font-bold uppercase text-slate-muted">
                ตัวอย่าง FAQ อัตโนมัติที่จะแสดงบนหน้าเว็บตอนนี้:
              </div>
              <ul className="space-y-2 text-sm">
                {autoPreviewFaqs.map((faq, idx) => (
                  <li key={idx} className="bg-white border border-hairline rounded p-2.5">
                    <div className="font-bold text-ink">
                      {idx + 1}. {faq.question}
                    </div>
                    <div className="text-slate-muted mt-0.5 leading-relaxed">{faq.answer}</div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {saveMessage && (
          <div
            className={`p-3.5 rounded border text-[15px] font-semibold flex flex-wrap items-center justify-between gap-2 ${
              saveMessage.type === 'ok'
                ? 'bg-[#DCFCE7] border-[#BBF7D0] text-[#166534]'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            <span>{saveMessage.text}</span>
            {saveMessage.slug && (
              <Link
                href={`/products/${saveMessage.slug}`}
                target="_blank"
                className="underline font-bold"
              >
                ดูหน้าสินค้าบนเว็บ &rarr;
              </Link>
            )}
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="bg-shopee hover:bg-shopee-hover text-white font-bold text-base px-6 py-3 rounded transition-colors disabled:opacity-50"
          >
            {saving
              ? 'กำลังบันทึกลง Supabase...'
              : form.editingId
                ? 'บันทึกการแก้ไขเข้า Supabase'
                : 'เพิ่มสินค้าใหม่เข้า Supabase'}
          </button>
        </div>
      </form>
    </div>
  );
}
