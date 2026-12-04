'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Brand, ProductWithBrand } from '@/types/database';
import { sanitizeBrandSlug } from '@/lib/hostingerBridge';
import { resolveMediaUrl } from '@/lib/media';
import { AdminImageField } from './AdminImageField';

interface AdminBrandsManagerProps {
  brands: Brand[];
  products: ProductWithBrand[];
  bridgeConfigured: boolean;
  needsBannerColumn?: boolean;
  onBrandsChanged: (nextBrands: Brand[]) => void;
  onOpenBrandProducts: (brandId: string) => void;
  onOpenBrandMedia: (brandSlug: string) => void;
}

const BANNER_COLUMN_SQL = `ALTER TABLE public.brands ADD COLUMN IF NOT EXISTS banner_url TEXT;`;

export function AdminBrandsManager({
  brands,
  products,
  bridgeConfigured,
  needsBannerColumn = false,
  onBrandsChanged,
  onOpenBrandProducts,
  onOpenBrandMedia,
}: AdminBrandsManagerProps) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [previousSlug, setPreviousSlug] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [warrantyInfo, setWarrantyInfo] = useState('รับประกันศูนย์ไทย พร้อมบริการช่างติดตั้ง');
  const [description, setDescription] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [officialStoreUrl, setOfficialStoreUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [creatingFolderSlug, setCreatingFolderSlug] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setPreviousSlug(null);
    setName('');
    setSlug('');
    setWarrantyInfo('รับประกันศูนย์ไทย พร้อมบริการช่างติดตั้ง');
    setDescription('');
    setBannerUrl('');
    setOfficialStoreUrl('');
  };

  const loadBrand = (b: Brand) => {
    setEditingId(b.id);
    setPreviousSlug(b.slug);
    setName(b.name);
    setSlug(b.slug);
    setWarrantyInfo(b.warranty_info || '');
    setDescription(b.description || '');
    setBannerUrl(b.banner_url || '');
    setOfficialStoreUrl(b.official_store_url || '');
    setFeedback(null);
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (!editingId) {
      setSlug(sanitizeBrandSlug(val));
    }
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(BANNER_COLUMN_SQL);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2500);
    } catch {
      setCopiedSql(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/admin/brands', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingId,
          previous_slug: previousSlug,
          name,
          slug,
          warranty_info: warrantyInfo,
          description,
          banner_url: bannerUrl || null,
          official_store_url: officialStoreUrl.trim() || null,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.brand) {
        setFeedback({ type: 'err', text: data?.error || 'บันทึกแบรนด์ไม่สำเร็จ' });
        return;
      }

      const saved: Brand = data.brand;
      const nextList = brands.some((b) => b.id === saved.id)
        ? brands.map((b) => (b.id === saved.id ? saved : b))
        : [...brands, saved].sort((a, b) => a.name.localeCompare(b.name));
      onBrandsChanged(nextList);

      let extra = '';
      if (data.hostingerFolder?.ok) {
        extra = ` • โฟลเดอร์ Hostinger /doorlock/${saved.slug}/ พร้อมใช้งาน`;
      } else if (data.hostingerFolder?.skipped) {
        extra = ` • (ยังไม่ได้ตั้งค่า Hostinger Bridge)`;
      } else if (data.hostingerFolder?.error) {
        extra = ` • (Hostinger: ${data.hostingerFolder.error})`;
      }

      setFeedback({
        type: 'ok',
        text: `บันทึกแบรนด์ "${saved.name}" เรียบร้อยแล้ว${extra}`,
      });
      resetForm();
    } catch {
      setFeedback({ type: 'err', text: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้' });
    } finally {
      setSaving(false);
    }
  };

  const handleCreateHostingerFolder = async (brandSlug: string) => {
    setCreatingFolderSlug(brandSlug);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/brands', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create_folder', slug: brandSlug }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data?.error || 'สร้างโฟลเดอร์ไม่สำเร็จ' });
        return;
      }
      setFeedback({
        type: 'ok',
        text: `สร้างโฟลเดอร์ /doorlock/${brandSlug}/ บน Hostinger (${data.url || ''}) เรียบร้อยแล้ว!`,
      });
    } catch {
      setFeedback({ type: 'err', text: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้' });
    } finally {
      setCreatingFolderSlug(null);
    }
  };

  const handleDelete = async (b: Brand) => {
    setDeletingId(b.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/brands?id=${encodeURIComponent(b.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data?.error || 'ลบแบรนด์ไม่สำเร็จ' });
        return;
      }
      onBrandsChanged(brands.filter((item) => item.id !== b.id));
      if (editingId === b.id) resetForm();
      setConfirmDeleteId(null);
      setFeedback({ type: 'ok', text: `ลบแบรนด์ "${b.name}" ออกจากระบบแล้ว` });
    } catch {
      setFeedback({ type: 'err', text: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้' });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-hairline rounded-lg p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="font-mono text-sm font-bold text-shopee uppercase tracking-widest block">
            BRANDS &amp; HOSTINGER FOLDERS
          </span>
          <h2 className="text-lg sm:text-xl font-bold text-ink mt-0.5">
            จัดการแบรนด์สินค้า ({brands.length} แบรนด์)
          </h2>
          <p className="text-[15px] text-slate-muted mt-0.5">
            เพิ่ม/แก้ไขข้อมูลแบรนด์ รูปแบนเนอร์สำหรับหน้า <code className="bg-alabaster px-1 rounded">/brands/[slug]</code> และสร้างโฟลเดอร์บน Hostinger ได้จากหน้านี้
          </p>
        </div>
        <span
          className={`font-mono text-sm font-semibold px-3 py-1.5 rounded border ${
            bridgeConfigured
              ? 'bg-[#DCFCE7] border-[#BBF7D0] text-[#166534]'
              : 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
          }`}
        >
          {bridgeConfigured
            ? '● Hostinger Bridge เชื่อมต่อแล้ว'
            : '○ ยังไม่ตั้งค่า Hostinger Bridge (ดูคู่มือในคลังรูปภาพ)'}
        </span>
      </div>

      {/* SQL Migration Alert when brands.banner_url doesn't exist yet */}
      {needsBannerColumn && (
        <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-4 sm:p-5 space-y-2.5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="font-mono text-sm font-bold text-[#92400E] uppercase block">
                ONE-TIME DATABASE UPDATE REQUIRED
              </span>
              <h3 className="text-base font-bold text-[#78350F] mt-0.5">
                เพิ่มคอลัมน์รูปแบนเนอร์ (<code className="bg-white px-1 rounded">banner_url</code>) ในตาราง <code className="bg-white px-1 rounded">brands</code> ของ Supabase
              </h3>
              <p className="text-[15px] text-[#92400E] mt-1">
                คัดลอกคำสั่ง SQL ด้านล่างไปวางใน <strong>Supabase Dashboard &rarr; SQL Editor &rarr; Run</strong> ครั้งเดียว เพื่อบันทึกรูปแบนเนอร์ของแต่ละแบรนด์ได้ครับ
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopySql}
                className="bg-[#92400E] hover:bg-[#78350F] text-white text-[15px] font-semibold px-3 py-1.5 rounded"
              >
                {copiedSql ? '✓ คัดลอก SQL แล้ว' : 'คัดลอกคำสั่ง SQL'}
              </button>
              <button
                type="button"
                onClick={() => router.refresh()}
                className="bg-white border border-[#FDE68A] text-[#78350F] text-[15px] font-semibold px-3 py-1.5 rounded"
              >
                รีเฟรชตรวจคอลัมน์
              </button>
            </div>
          </div>
          <pre className="bg-ink text-white p-3 rounded font-mono text-sm overflow-x-auto">
            {BANNER_COLUMN_SQL}
          </pre>
        </div>
      )}

      {feedback && (
        <div
          className={`p-3.5 rounded border text-[15px] font-semibold ${
            feedback.type === 'ok'
              ? 'bg-[#DCFCE7] border-[#BBF7D0] text-[#166534]'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Existing Brands List */}
      <section className="bg-white border border-hairline rounded-lg overflow-hidden">
        <div className="p-4 border-b border-hairline">
          <h3 className="text-base font-bold text-ink">แบรนด์ทั้งหมดใน Supabase</h3>
        </div>
        <div className="divide-y divide-hairline">
          {brands.map((b) => {
            const count = products.filter((p) => p.brand_id === b.id).length;
            const resolvedBanner = resolveMediaUrl(b.banner_url);
            return (
              <div
                key={b.id}
                className="p-4 flex flex-wrap items-center justify-between gap-4 hover:bg-alabaster/70"
              >
                <div className="flex items-center gap-3.5 min-w-[240px]">
                  {resolvedBanner ? (
                    <img
                      src={resolvedBanner}
                      alt={b.name}
                      className="w-24 h-12 rounded border border-hairline object-cover bg-alabaster shrink-0"
                    />
                  ) : (
                    <div className="w-24 h-12 rounded border border-dashed border-hairline bg-alabaster flex items-center justify-center font-mono text-[9px] text-slate-muted shrink-0">
                      NO BANNER
                    </div>
                  )}
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-base text-ink">{b.name}</span>
                      <span className="font-mono text-sm px-2 py-0.5 rounded bg-sand text-ink">
                        {b.slug}
                      </span>
                      <span className="font-mono text-sm px-2 py-0.5 rounded bg-alabaster border border-hairline text-shopee font-semibold">
                        {count} สินค้า
                      </span>
                    </div>
                    <div className="font-mono text-sm text-slate-muted">
                      โฟลเดอร์รูป: thaimediacdn.com/doorlock/<strong>{b.slug}</strong>/
                    </div>
                    {b.warranty_info && (
                      <div className="text-[15px] text-slate-muted">{b.warranty_info}</div>
                    )}
                    {b.official_store_url ? (
                      <div className="text-xs font-mono text-[#166534] truncate max-w-md">
                        ● ลิงก์ร้าน Shopee: {b.official_store_url}
                      </div>
                    ) : (
                      <div className="text-xs font-mono text-amber-700">
                        ○ ยังไม่ได้ตั้งค่าลิงก์ร้าน Shopee Mall (ใช้ค่าเริ่มต้น shopee.co.th)
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-sm">
                  <button
                    type="button"
                    onClick={() => onOpenBrandProducts(b.id)}
                    className="px-2.5 py-1.5 rounded border border-hairline bg-white hover:bg-alabaster font-semibold text-ink"
                  >
                    ดูสินค้า ({count})
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenBrandMedia(b.slug)}
                    className="px-2.5 py-1.5 rounded border border-hairline bg-white hover:bg-alabaster font-semibold text-ink"
                  >
                    เปิดคลังรูป/{b.slug}
                  </button>
                  <button
                    type="button"
                    disabled={creatingFolderSlug === b.slug}
                    onClick={() => handleCreateHostingerFolder(b.slug)}
                    className="px-2.5 py-1.5 rounded border border-[#FDE68A] bg-[#FFFBEB] hover:bg-[#FEF3C7] font-semibold text-[#92400E] disabled:opacity-50"
                  >
                    {creatingFolderSlug === b.slug
                      ? 'กำลังสร้างโฟลเดอร์...'
                      : 'สร้างโฟลเดอร์ Hostinger'}
                  </button>
                  <button
                    type="button"
                    onClick={() => loadBrand(b)}
                    className="px-2.5 py-1.5 rounded bg-shopee hover:bg-shopee-hover text-white font-semibold"
                  >
                    แก้ไข / ใส่รูปแบนเนอร์
                  </button>
                  <Link
                    href={`/brands/${b.slug}`}
                    target="_blank"
                    className="px-2.5 py-1.5 rounded border border-hairline bg-white hover:bg-alabaster font-semibold text-ink"
                  >
                    ดูหน้าแบรนด์
                  </Link>
                  {count === 0 &&
                    (confirmDeleteId === b.id ? (
                      <>
                        <button
                          type="button"
                          disabled={deletingId === b.id}
                          onClick={() => handleDelete(b)}
                          className="px-2 py-1.5 rounded bg-rose-700 text-white font-bold"
                        >
                          {deletingId === b.id ? '...' : 'ยืนยันลบ'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 rounded border border-hairline bg-white text-slate-muted"
                        >
                          ยกเลิก
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(b.id)}
                        className="px-2 py-1.5 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 font-semibold"
                      >
                        ลบ
                      </button>
                    ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Add / Edit Brand Form */}
      <form
        onSubmit={handleSave}
        className="bg-white border border-hairline rounded-lg p-5 sm:p-6 space-y-4 text-[15px]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-hairline">
          <div>
            <span className="font-mono text-sm font-bold text-shopee uppercase block">
              {editingId ? 'EDIT BRAND & BANNER' : 'ADD NEW BRAND'}
            </span>
            <h3 className="text-base font-bold text-ink">
              {editingId ? `แก้ไขแบรนด์: ${name}` : 'เพิ่มแบรนด์ใหม่ + รูปแบนเนอร์หน้าแบรนด์'}
            </h3>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-3 py-1.5 rounded border border-hairline bg-alabaster text-ink font-semibold"
            >
              ยกเลิก / เพิ่มแบรนด์ใหม่
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="font-semibold text-ink block mb-1">
              ชื่อแบรนด์ (แสดงบนหน้าเว็บ) *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="เช่น Kadonio Official Store หรือ Kadonio"
              className="w-full px-3 py-2 border border-hairline rounded bg-alabaster text-ink"
            />
          </div>

          <div>
            <label className="font-semibold text-ink block mb-1">
              Slug และชื่อโฟลเดอร์ Hostinger (ตัวพิมพ์เล็ก) *
            </label>
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => setSlug(sanitizeBrandSlug(e.target.value))}
              placeholder="เช่น kadonio"
              className="w-full px-3 py-2 font-mono border border-hairline rounded bg-alabaster text-ink"
            />
            <span className="text-sm text-slate-muted block mt-1">
              โฟลเดอร์รูปจะเป็น: <code className="text-ink">/doorlock/{slug || 'kadonio'}/</code>{' '}
              และลิงก์หน้าแบรนด์ <code className="text-ink">/brands/{slug || 'kadonio'}</code>
            </span>
          </div>

          <div className="sm:col-span-2">
            <AdminImageField
              label="รูปแบนเนอร์หน้าแบรนด์ (แสดงด้านบนสุดของหน้า /brands/[slug])"
              value={bannerUrl}
              onChange={setBannerUrl}
              brands={brands}
              products={products}
              brandSlug={slug || 'conlock'}
              slugHint={`${slug || 'brand'}-banner`}
              placeholder="https://thaimediacdn.com/doorlock/conlock/banner.webp"
              variant="banner"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="font-semibold text-ink block mb-1">
              ลิงก์ร้านค้าทางการ Shopee Mall / Affiliate URL (สำหรับปุ่ม &ldquo;ไปยัง Shopee Mall ทางการ&rdquo;)
            </label>
            <input
              type="url"
              value={officialStoreUrl}
              onChange={(e) => setOfficialStoreUrl(e.target.value)}
              placeholder="เช่น https://s.shopee.co.th/xxxxxx (เว้นว่างจะใช้ https://shopee.co.th)"
              className="w-full px-3 py-2 font-mono border border-hairline rounded bg-alabaster text-ink"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="font-semibold text-ink block mb-1">ข้อมูลรับประกัน (Warranty)</label>
            <input
              type="text"
              value={warrantyInfo}
              onChange={(e) => setWarrantyInfo(e.target.value)}
              placeholder="เช่น รับประกันศูนย์ไทย Kadonio Official Store 1-2 ปี"
              className="w-full px-3 py-2 border border-hairline rounded bg-alabaster text-ink"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="font-semibold text-ink block mb-1">คำอธิบายแบรนด์</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="สรุปจุดเด่นของแบรนด์สำหรับแสดงบนหน้า /brands/[slug]..."
              className="w-full p-3 border border-hairline rounded bg-alabaster text-ink"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="bg-shopee hover:bg-shopee-hover text-white font-bold text-base px-6 py-2.5 rounded transition-colors disabled:opacity-50"
          >
            {saving
              ? 'กำลังบันทึกแบรนด์...'
              : editingId
                ? 'บันทึกการแก้ไขแบรนด์'
                : '+ บันทึกแบรนด์และสร้างโฟลเดอร์ Hostinger'}
          </button>
        </div>
      </form>
    </div>
  );
}
