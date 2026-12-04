'use client';

import React, { useState } from 'react';
import { Brand, ProductWithBrand } from '@/types/database';
import {
  AD_PLACEMENT_OPTIONS,
  AdBannerItem,
  AdPlacement,
  GOOGLE_FOLLOW_PLACEMENT_OPTIONS,
  GOOGLE_FOLLOW_POSITION_OPTIONS,
  GoogleFollowPlacement,
  GoogleFollowPosition,
  GoogleFollowSettings,
} from '@/lib/ads';
import { AdminImageField } from './AdminImageField';
import { resolveMediaUrl } from '@/lib/media';

interface AdminAdsManagerProps {
  brands: Brand[];
  products: ProductWithBrand[];
  initialAds: AdBannerItem[];
  initialGoogleSettings: GoogleFollowSettings;
  onAdsChanged?: (nextAds: AdBannerItem[]) => void;
}

const PLACEMENT_LABEL_MAP = new Map(
  AD_PLACEMENT_OPTIONS.map((opt) => [opt.value, opt.label])
);

export function AdminAdsManager({
  brands,
  products,
  initialAds,
  initialGoogleSettings,
  onAdsChanged,
}: AdminAdsManagerProps) {
  // --- Google Preferred Source state ---
  const [googleSettings, setGoogleSettings] =
    useState<GoogleFollowSettings>(initialGoogleSettings);
  const [savingGoogle, setSavingGoogle] = useState(false);
  const [googleFeedback, setGoogleFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  // --- Custom Ad Banners state ---
  const [ads, setAds] = useState<AdBannerItem[]>(initialAds);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [placements, setPlacements] = useState<AdPlacement[]>(['article_bottom']);
  const [badgeText, setBadgeText] = useState('PR');
  const [sortOrder, setSortOrder] = useState('1');
  const [isActive, setIsActive] = useState(true);

  const [savingAd, setSavingAd] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [adFeedback, setAdFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const resetAdForm = () => {
    setEditingId(null);
    setTitle('');
    setSlug('');
    setImageUrl('');
    setLinkUrl('');
    setPlacements(['article_bottom']);
    setBadgeText('PR');
    setSortOrder(String(ads.length + 1));
    setIsActive(true);
  };

  const loadAdToForm = (ad: AdBannerItem) => {
    setEditingId(ad.id);
    setTitle(ad.title);
    setSlug(ad.slug);
    setImageUrl(ad.image_url);
    setLinkUrl(ad.link_url);
    setPlacements(ad.placements);
    setBadgeText(ad.badge_text);
    setSortOrder(String(ad.sort_order));
    setIsActive(ad.is_active);
    setAdFeedback(null);
  };

  const toggleAdPlacement = (p: AdPlacement) => {
    setPlacements((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p]
    );
  };

  const toggleGooglePlacement = (p: GoogleFollowPlacement) => {
    setGoogleSettings((prev) => ({
      ...prev,
      placements: prev.placements.includes(p)
        ? prev.placements.filter((item) => item !== p)
        : [...prev.placements, p],
    }));
  };

  const toggleGooglePosition = (pos: GoogleFollowPosition) => {
    setGoogleSettings((prev) => ({
      ...prev,
      positions: prev.positions.includes(pos)
        ? prev.positions.filter((item) => item !== pos)
        : [...prev.positions, pos],
    }));
  };

  const handleSaveGoogle = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingGoogle(true);
    setGoogleFeedback(null);

    try {
      const res = await fetch('/api/admin/ads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'google_settings',
          settings: googleSettings,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.googleSettings) {
        setGoogleFeedback({
          type: 'err',
          text: data?.error || 'บันทึกการตั้งค่า Google ไม่สำเร็จ',
        });
        return;
      }
      setGoogleSettings(data.googleSettings);
      setGoogleFeedback({
        type: 'ok',
        text: 'บันทึกการตั้งค่าปุ่ม "ติดตามผ่าน Google" เรียบร้อยแล้ว!',
      });
    } catch {
      setGoogleFeedback({ type: 'err', text: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้' });
    } finally {
      setSavingGoogle(false);
    }
  };

  const handleSaveAd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAd(true);
    setAdFeedback(null);

    try {
      const res = await fetch('/api/admin/ads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingId,
          slug,
          title,
          image_url: imageUrl,
          link_url: linkUrl,
          placements,
          badge_text: badgeText,
          sort_order: Number(sortOrder) || 10,
          is_active: isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ad) {
        setAdFeedback({
          type: 'err',
          text: data?.error || 'บันทึกแบนเนอร์ไม่สำเร็จ',
        });
        return;
      }

      const saved: AdBannerItem = data.ad;
      setAds((prev) => {
        const exists = prev.some((item) => item.id === saved.id || item.slug === saved.slug);
        const next = (
          exists
            ? prev.map((item) =>
                item.id === saved.id || item.slug === saved.slug ? saved : item
              )
            : [...prev, saved]
        ).sort((a, b) => a.sort_order - b.sort_order);
        onAdsChanged?.(next);
        return next;
      });
      loadAdToForm(saved);
      setAdFeedback({
        type: 'ok',
        text: `บันทึกแบนเนอร์ "${saved.title}" และอัปเดตหน้าเว็บเรียบร้อยแล้ว!`,
      });
    } catch {
      setAdFeedback({ type: 'err', text: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้' });
    } finally {
      setSavingAd(false);
    }
  };

  const handleToggleQuickActive = async (ad: AdBannerItem) => {
    try {
      const res = await fetch('/api/admin/ads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: ad.id,
          slug: ad.slug,
          title: ad.title,
          image_url: ad.image_url,
          link_url: ad.link_url,
          placements: ad.placements,
          badge_text: ad.badge_text,
          sort_order: ad.sort_order,
          is_active: !ad.is_active,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ad) {
        setAds((prev) => {
          const next = prev.map((item) => (item.id === ad.id ? data.ad : item));
          onAdsChanged?.(next);
          return next;
        });
      }
    } catch {
      // ignore quick toggle error
    }
  };

  const handleDeleteAd = async (ad: AdBannerItem) => {
    setDeletingId(ad.id);
    setAdFeedback(null);
    try {
      const res = await fetch(`/api/admin/ads?id=${encodeURIComponent(ad.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        setAdFeedback({ type: 'err', text: data?.error || 'ลบแบนเนอร์ไม่สำเร็จ' });
        return;
      }
      setAds((prev) => {
        const next = prev.filter((item) => item.id !== ad.id);
        onAdsChanged?.(next);
        return next;
      });
      if (editingId === ad.id) resetAdForm();
      setConfirmDeleteId(null);
      setAdFeedback({ type: 'ok', text: `ลบแบนเนอร์ "${ad.title}" แล้ว` });
    } catch {
      setAdFeedback({ type: 'err', text: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้' });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-white border border-hairline rounded-lg p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="font-mono text-sm font-bold text-shopee uppercase tracking-widest block">
            ADS PLACEMENT &amp; GOOGLE PREFERRED SOURCE
          </span>
          <h2 className="text-lg sm:text-xl font-bold text-ink mt-0.5">
            จัดการแบนเนอร์โฆษณา ({ads.length} รายการ) &amp; ปุ่มติดตามผ่าน Google
          </h2>
          <p className="text-[15px] text-slate-muted mt-0.5">
            เพิ่มแบนเนอร์โปรโมชั่น/PR เองได้ไม่จำกัด พร้อมเลือกตำแหน่งวางในหน้าเว็บ และตั้งค่าปุ่ม &ldquo;เพิ่มเป็นแหล่งที่มาที่ต้องการใน Google&rdquo;
          </p>
        </div>

        <button
          type="button"
          onClick={resetAdForm}
          className="bg-shopee hover:bg-shopee-hover text-white text-[15px] font-semibold px-3.5 py-2 rounded transition-colors"
        >
          + เพิ่มแบนเนอร์โฆษณาใหม่
        </button>
      </div>

      {/* Section 1: Google Preferred Source Settings */}
      <form
        onSubmit={handleSaveGoogle}
        className="bg-white border border-hairline rounded-lg p-5 sm:p-6 space-y-5 text-[15px]"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-hairline">
          <div>
            <span className="font-mono text-sm font-bold text-shopee uppercase block">
              GOOGLE PREFERRED SOURCE BUTTON
            </span>
            <h3 className="text-lg font-bold text-ink">
              ปุ่มติดตามผ่าน Google (เพิ่มเป็นแหล่งที่มาที่ต้องการใน Google)
            </h3>
          </div>
          <label className="inline-flex items-center gap-2 font-bold text-ink cursor-pointer bg-alabaster px-3 py-1.5 rounded border border-hairline">
            <input
              type="checkbox"
              checked={googleSettings.enabled}
              onChange={(e) =>
                setGoogleSettings((prev) => ({ ...prev, enabled: e.target.checked }))
              }
              className="accent-shopee w-4 h-4"
            />
            <span>{googleSettings.enabled ? 'เปิดแสดงปุ่ม' : 'ปิดซ่อนชั่วคราว'}</span>
          </label>
        </div>

        <div className="p-3.5 rounded bg-[#EFF6FF] border border-[#BFDBFE] text-sm text-[#1E3A8A] leading-relaxed">
          <strong>หมายเหตุการทำงานจริงของ Google Preferred Sources:</strong> เมื่อผู้ใช้กดปุ่ม ระบบจะเปิดหน้าต่าง{' '}
          <code className="bg-white/80 px-1 rounded">google.com/preferences/source?q=โดเมนของเว็บ</code>{' '}
          เพื่อให้ผู้ใช้กดเพิ่มเว็บเป็นแหล่งที่มาที่ต้องการใน Google Search &amp; AI Overviews (ฟีเจอร์ของ Google จะค้นหาเจอแหล่งที่มาเมื่อเว็บขึ้นโดเมนจริงและถูก Google Index เรียบร้อยแล้ว)
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="font-semibold text-ink block mb-1">ข้อความบรรทัดบน</label>
            <input
              type="text"
              value={googleSettings.eyebrow}
              onChange={(e) =>
                setGoogleSettings((prev) => ({ ...prev, eyebrow: e.target.value }))
              }
              placeholder="ติดตามผ่าน Google"
              className="w-full px-3 py-2 border border-hairline rounded bg-alabaster text-ink"
            />
          </div>

          <div>
            <label className="font-semibold text-ink block mb-1">ข้อความหลัก (ตัวใหญ่)</label>
            <input
              type="text"
              value={googleSettings.headline}
              onChange={(e) =>
                setGoogleSettings((prev) => ({ ...prev, headline: e.target.value }))
              }
              placeholder="หาข้อมูลกลอนดิจิตอลแนะนำได้ง่ายขึ้น"
              className="w-full px-3 py-2 border border-hairline rounded bg-alabaster text-ink"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="font-semibold text-ink block mb-1">
              โดเมนที่จะส่งให้ Google (เว้นว่างเพื่อใช้ค่าโดเมนกลางอัตโนมัติ)
            </label>
            <input
              type="text"
              value={googleSettings.domain}
              onChange={(e) =>
                setGoogleSettings((prev) => ({ ...prev, domain: e.target.value }))
              }
              placeholder="เช่น doorlockspec.com (ใส่เมื่อจดโดเมนจริงแล้ว)"
              className="w-full px-3 py-2 font-mono border border-hairline rounded bg-alabaster text-ink"
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="font-semibold text-ink">
            เลือกหน้าที่ให้แสดงปุ่มติดตาม Google (เลือกได้หลายหน้า):
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {GOOGLE_FOLLOW_PLACEMENT_OPTIONS.map((opt) => (
              <label
                key={opt.value}
                className="flex items-center gap-2.5 p-2.5 rounded border border-hairline bg-alabaster/60 cursor-pointer hover:bg-sand/50"
              >
                <input
                  type="checkbox"
                  checked={googleSettings.placements.includes(opt.value)}
                  onChange={() => toggleGooglePlacement(opt.value)}
                  className="accent-shopee w-4 h-4"
                />
                <span className="font-medium text-ink">{opt.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-hairline">
          <div className="font-semibold text-ink">
            เลือกตำแหน่งวางในหน้าเว็บ (เลือกได้หลายตำแหน่งพร้อมกัน):
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {GOOGLE_FOLLOW_POSITION_OPTIONS.map((opt) => (
              <label
                key={opt.value}
                className="flex items-start gap-2.5 p-3 rounded border border-hairline bg-alabaster/60 cursor-pointer hover:bg-sand/50"
              >
                <input
                  type="checkbox"
                  checked={googleSettings.positions.includes(opt.value)}
                  onChange={() => toggleGooglePosition(opt.value)}
                  className="accent-shopee w-4 h-4 mt-0.5 shrink-0"
                />
                <div>
                  <div className="font-semibold text-ink">{opt.label}</div>
                  <div className="text-sm text-slate-muted">{opt.description}</div>
                </div>
              </label>
            ))}
          </div>
        </div>

        {googleFeedback && (
          <div
            className={`p-3 rounded border text-[15px] font-semibold ${
              googleFeedback.type === 'ok'
                ? 'bg-[#DCFCE7] border-[#BBF7D0] text-[#166534]'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {googleFeedback.text}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingGoogle}
            className="bg-ink hover:bg-neutral-800 text-white font-semibold px-5 py-2.5 rounded transition-colors disabled:opacity-50"
          >
            {savingGoogle ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า Google Follow'}
          </button>
        </div>
      </form>

      {/* Section 2: Existing Ad Banners List */}
      <section className="bg-white border border-hairline rounded-lg overflow-hidden">
        <div className="p-4 border-b border-hairline flex items-center justify-between">
          <h3 className="text-base font-bold text-ink">
            แบนเนอร์โฆษณาทั้งหมด ({ads.length} ชิ้น)
          </h3>
        </div>
        {ads.length === 0 ? (
          <div className="p-8 text-center text-[15px] text-slate-muted">
            ยังไม่มีแบนเนอร์โฆษณา — กรอกแบบฟอร์มด้านล่างเพื่อเพิ่มแบนเนอร์แรกได้เลยครับ
          </div>
        ) : (
          <div className="divide-y divide-hairline">
            {ads.map((ad) => (
              <div
                key={ad.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-alabaster/70"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-24 h-16 rounded border border-hairline bg-alabaster overflow-hidden shrink-0">
                    {ad.image_url ? (
                      <img
                        src={resolveMediaUrl(ad.image_url) || ''}
                        alt={ad.title}
                        className="w-full h-full object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-ink text-[15px]">{ad.title}</span>
                      <span
                        className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${
                          ad.is_active
                            ? 'bg-[#DCFCE7] text-[#166534]'
                            : 'bg-sand text-slate-muted'
                        }`}
                      >
                        {ad.is_active ? 'กำลังแสดงผล' : 'ปิดซ่อนอยู่'}
                      </span>
                      {ad.badge_text && (
                        <span className="text-xs font-mono font-bold px-1.5 py-0.5 rounded bg-ink text-white">
                          {ad.badge_text}
                        </span>
                      )}
                    </div>
                    <div className="text-sm text-slate-muted">
                      ตำแหน่งวาง:{' '}
                      {ad.placements.length > 0
                        ? ad.placements
                            .map((p) => PLACEMENT_LABEL_MAP.get(p) || p)
                            .join(', ')
                        : 'ยังไม่เลือกตำแหน่ง'}
                    </div>
                    <div className="font-mono text-xs text-slate-muted truncate max-w-md">
                      ลิงก์: {ad.link_url} • ลำดับ #{ad.sort_order} • โค้ดแทรก:{' '}
                      <code className="bg-alabaster px-1 rounded text-ink">[AD:{ad.slug}]</code>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-sm shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleQuickActive(ad)}
                    className="px-3 py-1.5 rounded border border-hairline bg-white hover:bg-sand font-semibold text-ink"
                  >
                    {ad.is_active ? 'ปิดชั่วคราว' : 'เปิดแสดงผล'}
                  </button>
                  <button
                    type="button"
                    onClick={() => loadAdToForm(ad)}
                    className="px-3 py-1.5 rounded bg-shopee hover:bg-shopee-hover text-white font-semibold"
                  >
                    แก้ไข
                  </button>
                  {confirmDeleteId === ad.id ? (
                    <>
                      <button
                        type="button"
                        disabled={deletingId === ad.id}
                        onClick={() => handleDeleteAd(ad)}
                        className="px-2.5 py-1.5 rounded bg-rose-700 text-white font-bold"
                      >
                        {deletingId === ad.id ? '...' : 'ยืนยันลบ'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2.5 py-1.5 rounded border border-hairline bg-white text-slate-muted"
                      >
                        ยกเลิก
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(ad.id)}
                      className="px-2.5 py-1.5 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 font-semibold"
                    >
                      ลบ
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section 3: Add / Edit Custom Ad Form */}
      <form
        onSubmit={handleSaveAd}
        className="bg-white border border-hairline rounded-lg p-5 sm:p-6 space-y-5 text-[15px]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-hairline">
          <div>
            <span className="font-mono text-sm font-bold text-shopee uppercase block">
              {editingId ? `กำลังแก้ไขแบนเนอร์: ${title}` : 'สร้างแบนเนอร์โฆษณาใหม่'}
            </span>
            <h3 className="text-lg font-bold text-ink">รายละเอียดรูปภาพ ลิงก์ และตำแหน่งวาง</h3>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetAdForm}
              className="px-3 py-1.5 rounded border border-hairline bg-alabaster text-ink text-sm font-semibold"
            >
              ยกเลิก / สร้างแบนเนอร์ใหม่
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="font-semibold text-ink block mb-1">ชื่อแบนเนอร์ / แคมเปญ *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="เช่น โปรโมชั่น Conlock แถมฟรีคีย์การ์ด + ติดตั้ง กทม."
              className="w-full px-3 py-2 border border-hairline rounded bg-alabaster text-ink"
            />
          </div>

          <div>
            <label className="font-semibold text-ink block mb-1">
              รหัสอ้างอิง Slug (ปล่อยว่างให้สร้างอัตโนมัติได้)
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="ad-conlock-promo-2026"
              className="w-full px-3 py-2 font-mono border border-hairline rounded bg-alabaster text-ink"
            />
          </div>

          <div className="sm:col-span-2">
            <AdminImageField
              label="รูปภาพแบนเนอร์โฆษณา *"
              value={imageUrl}
              onChange={setImageUrl}
              brands={brands}
              products={products}
              brandSlug="ads"
              slugHint={slug || 'promo-banner'}
              placeholder="วาง URL รูปภาพ หรืออัปโหลด/เลือกจากคลังรูปภาพ..."
              variant="banner"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="font-semibold text-ink block mb-1">
              ลิงก์ปลายทางเมื่อคลิกแบนเนอร์ *
            </label>
            <input
              type="url"
              required
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://shopee.co.th/... หรือ https://..."
              className="w-full px-3 py-2 font-mono border border-hairline rounded bg-alabaster text-ink"
            />
          </div>

          <div>
            <label className="font-semibold text-ink block mb-1">
              ป้ายกำกับมุมภาพ (เว้นว่างหากไม่ต้องการแสดง)
            </label>
            <input
              type="text"
              value={badgeText}
              onChange={(e) => setBadgeText(e.target.value)}
              placeholder="PR"
              className="w-full px-3 py-2 font-mono border border-hairline rounded bg-alabaster text-ink"
            />
          </div>

          <div>
            <label className="font-semibold text-ink block mb-1">
              ลำดับการแสดงผล (ตัวเลขน้อยขึ้นก่อน)
            </label>
            <input
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              min={1}
              className="w-full px-3 py-2 font-mono border border-hairline rounded bg-alabaster text-ink"
            />
          </div>
        </div>

        {/* Multi-Placement Checkboxes */}
        <div className="space-y-2.5 pt-2 border-t border-hairline">
          <div className="font-bold text-ink">เลือกตำแหน่งวางบนหน้าเว็บ (เลือกได้หลายตำแหน่ง):</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {AD_PLACEMENT_OPTIONS.map((opt) => (
              <label
                key={opt.value}
                className="flex items-start gap-2.5 p-3 rounded border border-hairline bg-alabaster/70 cursor-pointer hover:bg-sand/50"
              >
                <input
                  type="checkbox"
                  checked={placements.includes(opt.value)}
                  onChange={() => toggleAdPlacement(opt.value)}
                  className="accent-shopee w-4 h-4 mt-0.5 shrink-0"
                />
                <div>
                  <div className="font-semibold text-ink">{opt.label}</div>
                  <div className="text-sm text-slate-muted">{opt.description}</div>
                </div>
              </label>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2 font-semibold text-ink cursor-pointer">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="accent-shopee w-4 h-4"
          />
          <span>เปิดแสดงแบนเนอร์นี้บนหน้าเว็บทันที</span>
        </label>

        {adFeedback && (
          <div
            className={`p-3.5 rounded border text-[15px] font-semibold ${
              adFeedback.type === 'ok'
                ? 'bg-[#DCFCE7] border-[#BBF7D0] text-[#166534]'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {adFeedback.text}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingAd}
            className="bg-shopee hover:bg-shopee-hover text-white font-bold text-base px-6 py-3 rounded transition-colors disabled:opacity-50"
          >
            {savingAd ? 'กำลังบันทึกแบนเนอร์...' : 'บันทึกแบนเนอร์โฆษณา'}
          </button>
        </div>
      </form>
    </div>
  );
}
