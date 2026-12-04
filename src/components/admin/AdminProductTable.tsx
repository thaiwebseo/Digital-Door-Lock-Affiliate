'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Brand, DoorTypeOption, ProductWithBrand } from '@/types/database';
import { DOOR_TYPE_SHORT_LABELS, productMatchesDoorType } from '@/lib/doorLockLabels';
import { resolveMediaUrl } from '@/lib/media';
import type { CsvImportRowError } from '@/lib/productCsv';
import { ALL_DOOR_TYPES, getMissingSpecReasons, isProductSpecIncomplete } from './adminTypes';

interface AdminProductTableProps {
  products: ProductWithBrand[];
  brands: Brand[];
  searchQuery: string;
  onSearchQueryChange: (v: string) => void;
  categoryFilter: 'all' | 'lock' | 'accessory';
  onCategoryFilterChange: (v: 'all' | 'lock' | 'accessory') => void;
  brandFilter: string;
  onBrandFilterChange: (v: string) => void;
  stockFilter: 'all' | 'in_stock' | 'out_of_stock';
  onStockFilterChange: (v: 'all' | 'in_stock' | 'out_of_stock') => void;
  onlyUnverified: boolean;
  onOnlyUnverifiedChange: (v: boolean) => void;
  editingId: string | null;
  deletingId: string | null;
  onEditProduct: (p: ProductWithBrand) => void;
  onDeleteProduct: (p: ProductWithBrand) => Promise<void>;
  onOpenNewProduct: () => void;
  onProductsImported?: (nextProducts: ProductWithBrand[]) => void;
}

const ITEMS_PER_PAGE = 20;

export function AdminProductTable({
  products,
  brands,
  searchQuery,
  onSearchQueryChange,
  categoryFilter,
  onCategoryFilterChange,
  brandFilter,
  onBrandFilterChange,
  stockFilter,
  onStockFilterChange,
  onlyUnverified,
  onOnlyUnverifiedChange,
  editingId,
  deletingId,
  onEditProduct,
  onDeleteProduct,
  onOpenNewProduct,
  onProductsImported,
}: AdminProductTableProps) {
  const [page, setPage] = useState(1);
  const [doorTypeFilter, setDoorTypeFilter] = useState<'all' | DoorTypeOption>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showExportPanel, setShowExportPanel] = useState(false);
  const [exportBrandId, setExportBrandId] = useState<string>('all');
  const [exportCategory, setExportCategory] = useState<'all' | 'lock' | 'accessory'>('all');
  const [exportStock, setExportStock] = useState<'all' | 'in_stock' | 'out_of_stock'>('all');
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [selectedCsvFile, setSelectedCsvFile] = useState<File | null>(null);
  const [importingCsv, setImportingCsv] = useState(false);
  const [importFeedback, setImportFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
    errors?: CsvImportRowError[];
  } | null>(null);
  const csvFileInputRef = useRef<HTMLInputElement | null>(null);

  const handleImportCsv = async () => {
    if (!selectedCsvFile) {
      setImportFeedback({ type: 'err', text: 'กรุณาเลือกไฟล์ .csv ก่อนกดนำเข้า' });
      return;
    }

    setImportingCsv(true);
    setImportFeedback(null);
    try {
      const fd = new FormData();
      fd.append('file', selectedCsvFile);
      const res = await fetch('/api/admin/products/csv', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setImportFeedback({
          type: 'err',
          text: data?.error || 'นำเข้าไฟล์ CSV ไม่สำเร็จ',
          errors: Array.isArray(data?.errors) ? data.errors : undefined,
        });
        return;
      }

      if (Array.isArray(data.products)) {
        onProductsImported?.(data.products);
      }
      setSelectedCsvFile(null);
      if (csvFileInputRef.current) {
        csvFileInputRef.current.value = '';
      }
      setImportFeedback({
        type: 'ok',
        text: `นำเข้าสำเร็จ ${data.importedCount} รายการ (เพิ่มใหม่ ${data.createdCount} • อัปเดต ${data.updatedCount}${
          data.skippedCount > 0 ? ` • ข้าม ${data.skippedCount} แถว` : ''
        })`,
        errors: Array.isArray(data.errors) && data.errors.length > 0 ? data.errors : undefined,
      });
    } catch {
      setImportFeedback({ type: 'err', text: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์เพื่อนำเข้า CSV ได้' });
    } finally {
      setImportingCsv(false);
    }
  };

  const categoryCounts = useMemo(() => {
    let lock = 0;
    let accessory = 0;
    for (const p of products) {
      if (p.product_category === 'accessory') accessory++;
      else lock++;
    }
    return { all: products.length, lock, accessory };
  }, [products]);

  const filteredList = useMemo(() => {
    return products.filter((p) => {
      if (categoryFilter !== 'all' && p.product_category !== categoryFilter) return false;
      if (brandFilter !== 'all' && p.brand_id !== brandFilter) return false;
      if (doorTypeFilter !== 'all' && !productMatchesDoorType(p.door_types, doorTypeFilter)) {
        return false;
      }
      if (stockFilter === 'in_stock' && !p.is_in_stock) return false;
      if (stockFilter === 'out_of_stock' && p.is_in_stock) return false;
      if (onlyUnverified && !isProductSpecIncomplete(p)) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          p.model_name.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q) ||
          (p.shopee_item_id || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, categoryFilter, brandFilter, doorTypeFilter, stockFilter, onlyUnverified, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / ITEMS_PER_PAGE));

  useEffect(() => {
    setPage(1);
  }, [categoryFilter, brandFilter, doorTypeFilter, stockFilter, onlyUnverified, searchQuery]);

  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * ITEMS_PER_PAGE;
  const paginatedItems = filteredList.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const exportMatchingProducts = useMemo(() => {
    return products.filter((p) => {
      if (exportBrandId !== 'all' && p.brand_id !== exportBrandId) return false;
      if (exportCategory !== 'all' && p.product_category !== exportCategory) return false;
      if (exportStock === 'in_stock' && !p.is_in_stock) return false;
      if (exportStock === 'out_of_stock' && p.is_in_stock) return false;
      return true;
    });
  }, [products, exportBrandId, exportCategory, exportStock]);

  const exportDownloadUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (exportBrandId !== 'all') params.set('brandId', exportBrandId);
    if (exportCategory !== 'all') params.set('category', exportCategory);
    if (exportStock !== 'all') params.set('stock', exportStock);
    const qs = params.toString();
    return qs ? `/api/admin/products/csv?${qs}` : '/api/admin/products/csv';
  }, [exportBrandId, exportCategory, exportStock]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    categoryFilter !== 'all' ||
    brandFilter !== 'all' ||
    doorTypeFilter !== 'all' ||
    stockFilter !== 'all' ||
    onlyUnverified;

  const resetFilters = () => {
    onSearchQueryChange('');
    onCategoryFilterChange('all');
    onBrandFilterChange('all');
    setDoorTypeFilter('all');
    onStockFilterChange('all');
    onOnlyUnverifiedChange(false);
  };

  return (
    <section className="bg-white border border-hairline rounded-lg overflow-hidden">
      {/* Header + Action */}
      <div className="p-4 sm:p-5 border-b border-hairline flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="font-mono text-sm font-bold text-shopee uppercase tracking-widest block">
            PRODUCT CATALOG
          </span>
          <h2 className="text-lg font-bold text-ink mt-0.5">
            รายการสินค้าทั้งหมด ({filteredList.length} จาก {products.length} ชิ้น)
          </h2>
          <p className="text-[15px] text-slate-muted mt-0.5">
            รองรับการค้นหา แบ่งหน้า และกดปุ่ม &ldquo;แก้ไขรายละเอียด&rdquo; เพื่อปรับสเปกทีละรุ่นได้ทันที
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setShowExportPanel((prev) => !prev);
              setShowImportPanel(false);
            }}
            className={`text-[15px] font-semibold px-3.5 py-2 rounded border transition-colors ${
              showExportPanel
                ? 'bg-ink text-white border-ink'
                : 'bg-white hover:bg-sand text-ink border-hairline'
            }`}
          >
            ส่งออก CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setShowImportPanel((prev) => !prev);
              setShowExportPanel(false);
              setImportFeedback(null);
            }}
            className={`text-[15px] font-semibold px-3.5 py-2 rounded border transition-colors ${
              showImportPanel
                ? 'bg-ink text-white border-ink'
                : 'bg-alabaster hover:bg-sand text-ink border-hairline'
            }`}
          >
            นำเข้า CSV
          </button>
          <button
            type="button"
            onClick={onOpenNewProduct}
            className="bg-shopee hover:bg-shopee-hover text-white text-[15px] font-semibold px-3.5 py-2 rounded transition-colors"
          >
            + เพิ่มสินค้าใหม่
          </button>
        </div>
      </div>

      {/* Collapsible CSV Export Options Panel */}
      {showExportPanel && (
        <div className="p-4 sm:p-5 bg-sand/50 border-b border-hairline space-y-4 text-[15px]">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="font-bold text-ink">เลือกเงื่อนไขส่งออกไฟล์ CSV</h3>
              <p className="text-sm text-slate-muted mt-0.5">
                เลือกส่งออกเฉพาะแบรนด์ ประเภทสินค้า หรือสถานะสต็อกที่ต้องการได้ทันที
              </p>
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setExportBrandId(brandFilter);
                  setExportCategory(categoryFilter);
                  setExportStock(stockFilter);
                }}
                className="px-3 py-1.5 rounded border border-hairline bg-white hover:bg-alabaster text-ink text-sm font-semibold"
              >
                ใช้ตัวกรองเดียวกับตารางด้านล่าง
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-sm font-semibold text-ink block mb-1">เลือกแบรนด์</label>
              <select
                value={exportBrandId}
                onChange={(e) => setExportBrandId(e.target.value)}
                className="w-full px-3 py-2 border border-hairline rounded bg-white text-ink"
              >
                <option value="all">ทุกแบรนด์ ({products.length} ชิ้น)</option>
                {brands.map((b) => {
                  const count = products.filter((p) => p.brand_id === b.id).length;
                  return (
                    <option key={b.id} value={b.id}>
                      {b.name} ({count} ชิ้น)
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="text-sm font-semibold text-ink block mb-1">ประเภทสินค้า</label>
              <select
                value={exportCategory}
                onChange={(e) =>
                  setExportCategory(e.target.value as 'all' | 'lock' | 'accessory')
                }
                className="w-full px-3 py-2 border border-hairline rounded bg-white text-ink"
              >
                <option value="all">ทุกประเภท</option>
                <option value="lock">เฉพาะกลอนประตู (Lock)</option>
                <option value="accessory">เฉพาะอุปกรณ์เสริม &amp; ตู้เซฟ</option>
              </select>
            </div>

            <div>
              <label className="text-sm font-semibold text-ink block mb-1">สถานะสต็อก</label>
              <select
                value={exportStock}
                onChange={(e) =>
                  setExportStock(e.target.value as 'all' | 'in_stock' | 'out_of_stock')
                }
                className="w-full px-3 py-2 border border-hairline rounded bg-white text-ink"
              >
                <option value="all">ทุกสถานะ</option>
                <option value="in_stock">มีสินค้าพร้อมส่งเท่านั้น</option>
                <option value="out_of_stock">สินค้าหมดชั่วคราวเท่านั้น</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-[15px] text-slate-muted">
              จำนวนสินค้าที่จะส่งออก:{' '}
              <strong className="font-mono text-ink">
                {exportMatchingProducts.length} รายการ
              </strong>
            </span>
            {exportMatchingProducts.length > 0 ? (
              <a
                href={exportDownloadUrl}
                download
                className="bg-ink hover:bg-neutral-800 text-white text-[15px] font-semibold px-5 py-2 rounded transition-colors"
              >
                ดาวน์โหลด CSV ({exportMatchingProducts.length} รายการ) &darr;
              </a>
            ) : (
              <span className="text-sm text-rose-700 font-semibold">
                ไม่มีสินค้าตรงตามเงื่อนไขที่เลือก
              </span>
            )}
          </div>
        </div>
      )}

      {/* Collapsible CSV Import Panel */}
      {showImportPanel && (
        <div className="p-4 sm:p-5 bg-sand/50 border-b border-hairline space-y-3 text-[15px]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-bold text-ink">นำเข้าสินค้าจากไฟล์ CSV (เพิ่มใหม่ / อัปเดตเป็นชุด)</h3>
              <p className="text-sm text-slate-muted mt-0.5 leading-relaxed">
                หากคอลัมน์ <code className="bg-white px-1 rounded">slug</code> ตรงกับสินค้าเดิม ระบบจะอัปเดตข้อมูลให้ทันที | หากเป็น{' '}
                <code className="bg-white px-1 rounded">slug</code> ใหม่จะสร้างสินค้าใหม่ (หลายค่าคั่นด้วย{' '}
                <code className="bg-white px-1 rounded">|</code> เช่น{' '}
                <code className="bg-white px-1 rounded">wooden|sliding_double|sliding_single|swing</code> หรือใส่ชื่อภาษาไทยก็ได้)
              </p>
            </div>
            <a
              href="/api/admin/products/csv?template=1"
              download
              className="shrink-0 px-3 py-1.5 rounded border border-hairline bg-white hover:bg-alabaster text-ink text-sm font-semibold"
            >
              ดาวน์โหลดไฟล์ตัวอย่าง CSV
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              ref={csvFileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => {
                setSelectedCsvFile(e.target.files?.[0] || null);
                setImportFeedback(null);
              }}
              className="text-sm bg-white border border-hairline rounded px-3 py-1.5 max-w-full"
            />
            <button
              type="button"
              disabled={importingCsv || !selectedCsvFile}
              onClick={handleImportCsv}
              className="bg-shopee hover:bg-shopee-hover text-white text-[15px] font-semibold px-4 py-2 rounded transition-colors disabled:opacity-50"
            >
              {importingCsv ? 'กำลังนำเข้าลง Supabase...' : 'อัปโหลดและนำเข้า CSV'}
            </button>
          </div>

          {importFeedback && (
            <div
              className={`p-3 rounded border text-sm space-y-1.5 ${
                importFeedback.type === 'ok'
                  ? 'bg-[#DCFCE7] border-[#BBF7D0] text-[#166534]'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              <div className="font-semibold">{importFeedback.text}</div>
              {importFeedback.errors && importFeedback.errors.length > 0 && (
                <ul className="list-disc pl-5 space-y-0.5 text-rose-800">
                  {importFeedback.errors.slice(0, 8).map((err, idx) => (
                    <li key={idx}>
                      แถวที่ {err.rowNumber}
                      {err.slug ? ` (${err.slug})` : ''}: {err.message}
                    </li>
                  ))}
                  {importFeedback.errors.length > 8 && (
                    <li>และอีก {importFeedback.errors.length - 8} แถว</li>
                  )}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      {/* Filters Toolbar */}
      <div className="p-4 bg-alabaster/70 border-b border-hairline flex flex-wrap items-center gap-2.5 text-[15px]">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchQueryChange(e.target.value)}
          placeholder="ค้นหาชื่อรุ่น / slug / Shopee Item ID..."
          className="w-full sm:w-64 px-3 py-1.5 border border-hairline rounded bg-white text-ink focus:outline-none focus:border-ink"
        />

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm font-semibold text-slate-muted mr-0.5">หมวดหมู่:</span>
          {(['all', 'lock', 'accessory'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onCategoryFilterChange(cat)}
              className={`px-2.5 py-1.5 text-sm font-semibold rounded border transition-colors ${
                categoryFilter === cat
                  ? 'bg-ink text-white border-ink'
                  : 'bg-white text-slate-muted border-hairline hover:text-ink'
              }`}
            >
              {cat === 'all'
                ? `ทุกหมวด (${categoryCounts.all})`
                : cat === 'lock'
                  ? `กลอนประตู (${categoryCounts.lock})`
                  : `อุปกรณ์เสริม/เซฟ (${categoryCounts.accessory})`}
            </button>
          ))}
        </div>

        <select
          value={doorTypeFilter}
          onChange={(e) => setDoorTypeFilter(e.target.value as 'all' | DoorTypeOption)}
          className="px-2.5 py-1.5 text-sm border border-hairline rounded bg-white text-ink"
        >
          <option value="all">ทุกประเภทประตู</option>
          {ALL_DOOR_TYPES.map((dt) => (
            <option key={dt} value={dt}>
              {DOOR_TYPE_SHORT_LABELS[dt]}
            </option>
          ))}
        </select>

        {brands.length > 1 && (
          <select
            value={brandFilter}
            onChange={(e) => onBrandFilterChange(e.target.value)}
            className="px-2.5 py-1.5 text-sm border border-hairline rounded bg-white text-ink"
          >
            <option value="all">ทุกแบรนด์</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        )}

        <select
          value={stockFilter}
          onChange={(e) => onStockFilterChange(e.target.value as 'all' | 'in_stock' | 'out_of_stock')}
          className="px-2.5 py-1.5 text-sm border border-hairline rounded bg-white text-ink"
        >
          <option value="all">สถานะสต็อกทั้งหมด</option>
          <option value="in_stock">พร้อมขาย (In Stock)</option>
          <option value="out_of_stock">สินค้าหมด (Out of Stock)</option>
        </select>

        <label className="flex items-center gap-1.5 text-sm text-slate-muted cursor-pointer bg-white px-2.5 py-1.5 rounded border border-hairline">
          <input
            type="checkbox"
            checked={onlyUnverified}
            onChange={(e) => onOnlyUnverifiedChange(e.target.checked)}
            className="rounded border-hairline accent-shopee"
          />
          <span>เฉพาะรุ่นสเปกยังไม่ครบ</span>
        </label>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="text-sm font-semibold text-shopee hover:underline ml-auto"
          >
            ล้างตัวกรองทั้งหมด
          </button>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-[15px]">
          <thead className="bg-alabaster border-b border-hairline text-sm font-mono text-slate-muted uppercase">
            <tr>
              <th className="py-2.5 px-4">สินค้า</th>
              <th className="py-2.5 px-3">หมวดหมู่</th>
              <th className="py-2.5 px-3">ราคา (กทม. / ตจว.)</th>
              <th className="py-2.5 px-3">ฟังก์ชัน</th>
              <th className="py-2.5 px-3">สถานะ</th>
              <th className="py-2.5 px-4 text-right">จัดการ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {paginatedItems.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-slate-muted text-[15px]">
                  ไม่พบสินค้าที่ตรงกับตัวกรอง
                </td>
              </tr>
            ) : (
              paginatedItems.map((p) => {
                const isEditingThis = editingId === p.id;
                const thumb = resolveMediaUrl(p.image_url);
                const methodCount = p.unlock_methods?.length || 0;
                const missingReasons = getMissingSpecReasons(p);
                const isSpecOk = missingReasons.length === 0;

                return (
                  <tr
                    key={p.id}
                    className={`transition-colors ${
                      isEditingThis ? 'bg-[#FFFBEB]' : 'hover:bg-alabaster/70'
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3 min-w-[240px]">
                        {thumb ? (
                          <img
                            src={thumb}
                            alt={p.model_name}
                            className="w-10 h-10 rounded border border-hairline object-cover bg-alabaster shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded border border-hairline bg-alabaster flex items-center justify-center font-mono text-[9px] text-slate-muted shrink-0">
                            NO IMG
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="font-bold text-ink line-clamp-1">{p.model_name}</div>
                          <div className="font-mono text-sm text-slate-muted truncate">
                            {p.slug}
                            {p.shopee_item_id ? ` • ID:${p.shopee_item_id}` : ''}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded font-mono text-sm font-semibold ${
                          p.product_category === 'lock'
                            ? 'bg-sand text-ink'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {p.product_category === 'lock' ? 'กลอนประตู' : 'อุปกรณ์เสริม'}
                      </span>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap font-mono">
                      <div className="font-bold text-shopee">
                        ฿{p.price_min.toLocaleString()}
                      </div>
                      {p.price_with_install && (
                        <div className="text-sm text-slate-muted">
                          ตจว. ฿{p.price_with_install.toLocaleString()}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        title={
                          missingReasons.length > 0
                            ? `รอเติม: ${missingReasons.join(', ')}`
                            : 'ข้อมูลสเปกครบแล้ว'
                        }
                        className={`inline-block whitespace-nowrap font-mono text-sm px-2 py-0.5 rounded font-semibold ${
                          isSpecOk
                            ? 'bg-[#DCFCE7] text-[#166534]'
                            : 'bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A]'
                        }`}
                      >
                        {methodCount} ฟังก์ชัน{!isSpecOk ? ' • รอเติม' : ''}
                      </span>
                      {!isSpecOk && (
                        <div className="text-xs text-[#92400E] mt-1 leading-snug max-w-[200px]">
                          {missingReasons.join(' • ')}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`text-sm font-semibold ${
                          p.is_in_stock ? 'text-[#166534]' : 'text-rose-700'
                        }`}
                      >
                        {p.is_in_stock ? '● พร้อมขาย' : '○ สินค้าหมด'}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEditProduct(p)}
                          className={`px-2.5 py-1 rounded text-sm font-semibold transition-colors ${
                            isEditingThis
                              ? 'bg-ink text-white'
                              : 'bg-shopee hover:bg-shopee-hover text-white'
                          }`}
                        >
                          แก้ไขรายละเอียด
                        </button>
                        <Link
                          href={`/products/${p.slug}`}
                          target="_blank"
                          className="px-2.5 py-1 rounded text-sm font-semibold border border-hairline bg-white hover:bg-alabaster text-ink"
                        >
                          ดูหน้าเว็บ
                        </Link>
                        {confirmDeleteId === p.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={deletingId === p.id}
                              onClick={async () => {
                                await onDeleteProduct(p);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2 py-1 rounded text-sm font-bold bg-rose-700 text-white hover:bg-rose-800 disabled:opacity-50"
                            >
                              {deletingId === p.id ? 'กำลังลบ...' : 'ยืนยันลบ'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 rounded text-sm border border-hairline bg-white text-slate-muted"
                            >
                              ยกเลิก
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(p.id)}
                            className="px-2 py-1 rounded text-sm font-semibold border border-rose-200 text-rose-700 hover:bg-rose-50"
                          >
                            ลบ
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {filteredList.length > 0 && (
        <div className="px-4 py-3 bg-alabaster border-t border-hairline flex flex-wrap items-center justify-between gap-3 text-[15px]">
          <div className="text-slate-muted font-mono text-sm">
            แสดงรายการที่ {startIndex + 1}–{Math.min(startIndex + ITEMS_PER_PAGE, filteredList.length)}{' '}
            จากทั้งหมด {filteredList.length} รายการ (หน้า {safePage}/{totalPages})
          </div>

          {totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1 rounded border border-hairline bg-white text-ink font-semibold disabled:opacity-40 hover:bg-sand"
              >
                &larr; ก่อนหน้า
              </button>
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setPage(num)}
                  className={`w-7 h-7 rounded border font-mono text-sm font-semibold ${
                    num === safePage
                      ? 'bg-ink text-white border-ink'
                      : 'bg-white text-ink border-hairline hover:bg-sand'
                  }`}
                >
                  {num}
                </button>
              ))}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-2.5 py-1 rounded border border-hairline bg-white text-ink font-semibold disabled:opacity-40 hover:bg-sand"
              >
                ถัดไป &rarr;
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
