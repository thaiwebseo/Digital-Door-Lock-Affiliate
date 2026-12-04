'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Brand, FaqItem, ProductWithBrand } from '@/types/database';
import { GuideWithMeta, formatThaiMonthYear } from '@/lib/guideArticles';
import { resolveMediaUrl } from '@/lib/media';
import { AdminImageField } from './AdminImageField';

interface AdminGuidesManagerProps {
  brands: Brand[];
  products: ProductWithBrand[];
  initialGuides: GuideWithMeta[];
}

function emptyFaq(): FaqItem {
  return { question: '', answer: '' };
}

export function AdminGuidesManager({
  brands,
  products,
  initialGuides,
}: AdminGuidesManagerProps) {
  const [guides, setGuides] = useState<GuideWithMeta[]>(initialGuides);
  const [activeSubView, setActiveSubView] = useState<'list' | 'editor'>('list');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [previousSlug, setPreviousSlug] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [slug, setSlug] = useState('');
  const [badgeLabel, setBadgeLabel] = useState('จัดอันดับ 10 รุ่นหลัก');
  const [updatedLabel, setUpdatedLabel] = useState('');
  const [targetKeyword, setTargetKeyword] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [introHeading, setIntroHeading] = useState(
    'บทนำ: ทำไมการเลือกกลอนประตูจึงห้ามดูแค่ฟังก์ชันสวยงาม?'
  );
  const [introContent, setIntroContent] = useState('');
  const [featuredProductIds, setFeaturedProductIds] = useState<string[]>([]);
  const [productNotes, setProductNotes] = useState<Record<string, string>>({});
  const [productSearch, setProductSearch] = useState('');
  const [faqs, setFaqs] = useState<FaqItem[]>([emptyFaq()]);
  const [isIndexable, setIsIndexable] = useState(true);

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
    slug?: string;
  } | null>(null);

  const lockProducts = useMemo(
    () => products.filter((p) => p.product_category !== 'accessory'),
    [products]
  );

  const productById = useMemo(() => {
    const map = new Map<string, ProductWithBrand>();
    for (const p of products) {
      map.set(p.id, p);
    }
    return map;
  }, [products]);

  const selectedProducts = useMemo(
    () =>
      featuredProductIds
        .map((id) => productById.get(id))
        .filter((p): p is ProductWithBrand => Boolean(p)),
    [featuredProductIds, productById]
  );

  const availableProducts = useMemo(() => {
    const selectedSet = new Set(featuredProductIds);
    const q = productSearch.trim().toLowerCase();
    return lockProducts.filter((p) => {
      if (selectedSet.has(p.id)) return false;
      if (!q) return true;
      const haystack = [p.model_name, p.brand?.name || '', p.slug].join(' ').toLowerCase();
      return haystack.includes(q);
    });
  }, [lockProducts, featuredProductIds, productSearch]);

  const resetForm = () => {
    setEditingId(null);
    setPreviousSlug(null);
    setTitle('');
    setSubtitle('');
    setSlug('');
    setBadgeLabel('จัดอันดับ 10 รุ่นหลัก');
    setUpdatedLabel('');
    setTargetKeyword('');
    setCoverImage('');
    setExcerpt('');
    setIntroHeading('บทนำ: ทำไมการเลือกกลอนประตูจึงห้ามดูแค่ฟังก์ชันสวยงาม?');
    setIntroContent('');
    setFeaturedProductIds([]);
    setProductNotes({});
    setProductSearch('');
    setFaqs([emptyFaq()]);
    setIsIndexable(true);
    setFeedback(null);
  };

  const openNewGuide = () => {
    resetForm();
    setActiveSubView('editor');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const loadGuide = (g: GuideWithMeta, openEditor = true) => {
    setEditingId(g.is_default_fallback ? null : g.id);
    setPreviousSlug(g.slug);
    setTitle(g.title);
    setSubtitle(g.subtitle || '');
    setSlug(g.slug);
    setBadgeLabel(g.badge_label || 'จัดอันดับ 10 รุ่นหลัก');
    setUpdatedLabel(g.updated_label || '');
    setTargetKeyword(g.target_keyword || '');
    setCoverImage(g.cover_image || '');
    setExcerpt(g.excerpt || '');
    setIntroHeading(g.intro_heading || '');
    setIntroContent(g.intro_content || '');
    setFeaturedProductIds(g.featured_product_ids || []);
    setProductNotes(g.product_notes || {});
    setProductSearch('');
    setFaqs(g.faqs.length > 0 ? g.faqs : [emptyFaq()]);
    setIsIndexable(g.is_indexable !== false);
    setFeedback(null);
    if (openEditor) {
      setActiveSubView('editor');
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  const addProduct = (productId: string) => {
    setFeaturedProductIds((prev) => (prev.includes(productId) ? prev : [...prev, productId]));
  };

  const removeProduct = (productId: string) => {
    setFeaturedProductIds((prev) => prev.filter((id) => id !== productId));
  };

  const moveProduct = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= featuredProductIds.length) return;
    setFeaturedProductIds((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/admin/guides', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingId,
          previous_slug: previousSlug,
          slug,
          title,
          subtitle,
          badge_label: badgeLabel,
          updated_label: updatedLabel,
          target_keyword: targetKeyword,
          cover_image: coverImage.trim() || null,
          excerpt,
          intro_heading: introHeading,
          intro_content: introContent,
          featured_product_ids: featuredProductIds,
          product_notes: productNotes,
          faqs,
          is_indexable: isIndexable,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.guide) {
        setFeedback({ type: 'err', text: data?.error || 'บันทึกคู่มือจัดอันดับไม่สำเร็จ' });
        return;
      }

      const saved: GuideWithMeta = data.guide;
      setGuides((prev) => {
        const exists = prev.some(
          (item) => item.id === saved.id || item.slug === saved.slug || item.slug === previousSlug
        );
        if (exists) {
          return prev.map((item) =>
            item.id === saved.id || item.slug === saved.slug || item.slug === previousSlug
              ? saved
              : item
          );
        }
        return [saved, ...prev];
      });
      loadGuide(saved, false);
      setFeedback({
        type: 'ok',
        text: `บันทึกคู่มือจัดอันดับ "${saved.title}" ลง Supabase เรียบร้อยแล้ว!`,
        slug: saved.slug,
      });
    } catch {
      setFeedback({ type: 'err', text: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (g: GuideWithMeta) => {
    if (g.is_default_fallback) return;
    setDeletingId(g.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/guides?id=${encodeURIComponent(g.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data?.error || 'ลบคู่มือไม่สำเร็จ' });
        return;
      }
      setGuides((prev) => prev.filter((item) => item.id !== g.id));
      if (editingId === g.id) resetForm();
      setConfirmDeleteId(null);
      setFeedback({ type: 'ok', text: `ลบคู่มือ "${g.title}" แล้ว` });
    } catch {
      setFeedback({ type: 'err', text: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้' });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Sub-View Tabs */}
      <div className="bg-white border border-hairline rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-mono text-sm font-bold text-shopee uppercase tracking-widest block">
              RANKING GUIDES (/GUIDES)
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-ink mt-0.5">
              จัดการหน้าคู่มือจัดอันดับ ({guides.length} หน้า)
            </h2>
            <p className="text-[15px] text-slate-muted mt-0.5">
              แก้ไขหัวข้อ, รูปปก/OG, บทนำ, รุ่นแนะนำ Top 3 และ FAQ ของหน้า{' '}
              <Link href="/guides" target="_blank" className="text-shopee font-semibold underline">
                /guides
              </Link>{' '}
              และสร้างหน้าจัดอันดับใหม่ได้ทันที
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeSubView === 'editor' && (
              <button
                type="button"
                onClick={() => setActiveSubView('list')}
                className="px-3.5 py-2 rounded border border-hairline bg-alabaster hover:bg-sand text-ink text-[15px] font-semibold transition-colors"
              >
                &larr; กลับไปรายชื่อคู่มือ
              </button>
            )}
            <button
              type="button"
              onClick={openNewGuide}
              className="bg-shopee hover:bg-shopee-hover text-white text-[15px] font-semibold px-3.5 py-2 rounded transition-colors"
            >
              + สร้างหน้าจัดอันดับใหม่
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-hairline">
          <button
            type="button"
            onClick={() => setActiveSubView('list')}
            className={`px-3.5 py-1.5 rounded text-sm font-semibold transition-colors ${
              activeSubView === 'list'
                ? 'bg-ink text-white'
                : 'bg-alabaster text-ink border border-hairline hover:bg-sand'
            }`}
          >
            รายชื่อหน้าจัดอันดับ ({guides.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveSubView('editor')}
            className={`px-3.5 py-1.5 rounded text-sm font-semibold transition-colors ${
              activeSubView === 'editor'
                ? 'bg-ink text-white'
                : 'bg-alabaster text-ink border border-hairline hover:bg-sand'
            }`}
          >
            {previousSlug ? `แก้ไข: /guides/${previousSlug}` : 'หน้าสร้าง / แก้ไขคู่มือ'}
          </button>
        </div>
      </div>

      {/* VIEW 1: Guides List */}
      {activeSubView === 'list' && (
        <section className="bg-white border border-hairline rounded-lg overflow-hidden">
          <div className="p-4 border-b border-hairline bg-alabaster/50">
            <h3 className="text-base font-bold text-ink">
              หน้าจัดอันดับทั้งหมดที่เผยแพร่อยู่บนเว็บ
            </h3>
          </div>

          {feedback && (
            <div
              className={`mx-4 mt-4 p-3 rounded border text-sm font-semibold ${
                feedback.type === 'ok'
                  ? 'bg-[#DCFCE7] border-[#BBF7D0] text-[#166534]'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <div className="divide-y divide-hairline">
            {guides.map((g) => {
              const thumbUrl = resolveMediaUrl(g.cover_image);
              return (
                <div
                  key={g.slug}
                  className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-alabaster/70 transition-colors"
                >
                  <div className="flex items-start gap-3.5 flex-1 min-w-0">
                    {thumbUrl ? (
                      <div className="w-24 aspect-[1200/630] rounded border border-hairline overflow-hidden bg-alabaster shrink-0 mt-0.5">
                        <img
                          src={thumbUrl}
                          alt={g.title}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      </div>
                    ) : (
                      <div className="w-24 aspect-[1200/630] rounded border border-dashed border-hairline bg-alabaster/70 shrink-0 mt-0.5 flex items-center justify-center text-[11px] font-mono text-slate-muted">
                        OG หลัก
                      </div>
                    )}
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="font-bold text-ink text-[15px] leading-snug">{g.title}</div>
                      <div className="text-sm text-slate-muted flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-alabaster border border-hairline text-xs font-semibold text-ink">
                          {g.badge_label || 'จัดอันดับ 10 รุ่นหลัก'}
                        </span>
                        {g.is_default_fallback ? (
                          <span className="text-xs font-semibold text-amber-700">
                            • ค่าเริ่มต้น (กดแก้ไขเพื่อบันทึกทับใน Supabase)
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-[#166534]">
                            • บันทึกใน Supabase แล้ว
                          </span>
                        )}
                        {g.featured_product_ids.length > 0 && (
                          <span>• คัดพิเศษ {g.featured_product_ids.length} รุ่น</span>
                        )}
                        {g.faqs.length > 0 && <span>• {g.faqs.length} FAQ</span>}
                      </div>
                      <div className="font-mono text-xs sm:text-sm text-slate-muted truncate">
                        /guides/{g.slug}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-sm shrink-0">
                    <button
                      type="button"
                      onClick={() => loadGuide(g, true)}
                      className="px-3 py-1.5 rounded bg-shopee hover:bg-shopee-hover text-white font-semibold"
                    >
                      แก้ไข
                    </button>
                    <Link
                      href={`/guides/${g.slug}`}
                      target="_blank"
                      className="px-3 py-1.5 rounded border border-hairline bg-white hover:bg-alabaster font-semibold text-ink"
                    >
                      เปิดดูหน้าจริง
                    </Link>
                    {!g.is_default_fallback &&
                      (confirmDeleteId === g.id ? (
                        <>
                          <button
                            type="button"
                            disabled={deletingId === g.id}
                            onClick={() => handleDelete(g)}
                            className="px-2.5 py-1.5 rounded bg-rose-700 text-white font-bold"
                          >
                            {deletingId === g.id ? '...' : 'ยืนยันลบ'}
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
                          onClick={() => setConfirmDeleteId(g.id)}
                          className="px-2.5 py-1.5 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 font-semibold"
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
      )}

      {/* VIEW 2: Create / Edit Form */}
      {activeSubView === 'editor' && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-hairline rounded-lg p-5 sm:p-6 space-y-6 text-[15px]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-hairline">
            <div>
              <span className="font-mono text-sm font-bold text-shopee uppercase block">
                {previousSlug ? `กำลังแก้ไข: /guides/${previousSlug}` : 'สร้างหน้าคู่มือจัดอันดับใหม่'}
              </span>
              <h3 className="text-lg font-bold text-ink">
                ตั้งค่าหัวข้อ, รูปปก/OG, บทนำ, รุ่นแนะนำ Top 3 และ FAQ
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {previousSlug && (
                <Link
                  href={`/guides/${previousSlug}`}
                  target="_blank"
                  className="px-3 py-1.5 rounded border border-hairline bg-white hover:bg-alabaster text-ink text-sm font-semibold"
                >
                  เปิดดูหน้าจริง &rarr;
                </Link>
              )}
              <button
                type="button"
                onClick={() => setActiveSubView('list')}
                className="px-3 py-1.5 rounded border border-hairline bg-white hover:bg-alabaster text-slate-muted hover:text-ink text-sm font-semibold"
              >
                &larr; กลับหน้ารายชื่อ
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="font-semibold text-ink block mb-1">หัวข้อหลัก (H1) *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="เช่น 10 กลอนประตูดิจิตอลสำหรับคอนโดที่ดีที่สุด (อัปเดต 2026)"
                className="w-full px-3 py-2 border border-hairline rounded bg-alabaster text-ink"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="font-semibold text-ink block mb-1">คำโปรยรองใต้หัวข้อ (Subtitle)</label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="เช่น คัดเลือกรุ่นยอดนิยมบน Shopee Mall ประกันศูนย์ไทย ไม่กระทบโครงสร้างบานประตู"
                className="w-full px-3 py-2 border border-hairline rounded bg-alabaster text-ink"
              />
            </div>

            <div>
              <label className="font-semibold text-ink block mb-1">
                URL Slug (/guides/...) *
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="best-digital-door-locks-condo"
                className="w-full px-3 py-2 font-mono border border-hairline rounded bg-alabaster text-ink"
              />
              {previousSlug === 'best-digital-door-locks-condo' && (
                <p className="text-xs text-slate-muted mt-1">
                  แนะนำคง Slug เดิมไว้ (`best-digital-door-locks-condo`) เพื่อไม่ให้ลิงก์จากเมนูและ Google เสียครับ
                </p>
              )}
            </div>

            <div>
              <label className="font-semibold text-ink block mb-1">ป้ายกำกับบนหน้ารวม /guides</label>
              <input
                type="text"
                value={badgeLabel}
                onChange={(e) => setBadgeLabel(e.target.value)}
                placeholder="เช่น จัดอันดับ 10 รุ่นหลัก"
                className="w-full px-3 py-2 border border-hairline rounded bg-alabaster text-ink"
              />
            </div>

            <div>
              <label className="font-semibold text-ink block mb-1">
                วันที่อัปเดตที่แสดงบนหน้า (เว้นว่าง = อัตโนมัติ)
              </label>
              <input
                type="text"
                value={updatedLabel}
                onChange={(e) => setUpdatedLabel(e.target.value)}
                placeholder={`ปล่อยว่างจะแสดง: ${formatThaiMonthYear()}`}
                className="w-full px-3 py-2 border border-hairline rounded bg-alabaster text-ink"
              />
            </div>

            <div>
              <label className="font-semibold text-ink block mb-1">SEO Target Keyword (ถ้ามี)</label>
              <input
                type="text"
                value={targetKeyword}
                onChange={(e) => setTargetKeyword(e.target.value)}
                placeholder="เช่น กลอนประตูดิจิตอล คอนโด ยอดนิยม"
                className="w-full px-3 py-2 border border-hairline rounded bg-alabaster text-ink"
              />
            </div>

            <div className="sm:col-span-2">
              <AdminImageField
                label="รูปปก & OG Image ตอนแชร์โซเชียล (แนะนำ 1200×630 px)"
                value={coverImage}
                onChange={setCoverImage}
                brands={brands}
                products={products}
                brandSlug="guides"
                slugHint={slug || 'guide-cover'}
                placeholder="https://thaimediacdn.com/doorlock/guides/... (เว้นว่างเพื่อใช้ภาพ OG หลักของเว็บ)"
                variant="banner"
              />
              <p className="text-xs text-slate-muted mt-1.5">
                แสดงเป็นภาพปกด้านบนหน้าคู่มือ, การ์ดในหน้า <code>/guides</code> และใช้เป็น <code>og:image</code> / <code>twitter:image</code> ตอนแชร์ลิงก์ • ถ้าเว้นว่างจะใช้ภาพ OG หลักจากเมนู SEO อัตโนมัติ
              </p>
            </div>

            <div className="sm:col-span-2">
              <label className="font-semibold text-ink block mb-1">
                คำอธิบายสรุป (Excerpt / Meta Description)
              </label>
              <textarea
                rows={2}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="สรุปสั้นๆ 1-2 ประโยคสำหรับแสดงในหน้า /guides และผลค้นหา Google..."
                className="w-full p-3 border border-hairline rounded bg-alabaster text-ink"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="font-semibold text-ink block mb-1">หัวข้อกล่องบทนำ</label>
              <input
                type="text"
                value={introHeading}
                onChange={(e) => setIntroHeading(e.target.value)}
                placeholder="บทนำ: ทำไมการเลือกกลอนประตูจึงห้ามดูแค่ฟังก์ชันสวยงาม?"
                className="w-full px-3 py-2 border border-hairline rounded bg-alabaster text-ink"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="font-semibold text-ink block mb-1">
                เนื้อหาบทนำ (เว้นบรรทัดว่างเพื่อแยกย่อหน้า)
              </label>
              <textarea
                rows={5}
                value={introContent}
                onChange={(e) => setIntroContent(e.target.value)}
                placeholder="เขียนบทนำอธิบายเกณฑ์การคัดเลือกรุ่นในหน้านี้..."
                className="w-full p-3 border border-hairline rounded bg-alabaster text-ink leading-relaxed"
              />
            </div>
          </div>

          {/* Curated Top Picks Picker */}
          <div className="space-y-4 pt-4 border-t border-hairline">
            <div>
              <h4 className="font-bold text-ink">
                กำหนดรุ่นเด่นขึ้นอันดับต้นๆ (Top 3 &amp; ลำดับแนะนำ) — เว้นว่างได้
              </h4>
              <p className="text-sm text-slate-muted mt-0.5">
                หากเลือกไว้ ระบบจะนำรุ่นเหล่านี้ขึ้นแสดงในกล่อง <strong>สรุป 3 อันดับแรก</strong> และจัดเรียงไว้ด้านบนสุดตามลำดับที่คุณเลือก (ถ้าไม่เลือกจะเรียงอัตโนมัติตามยอดขายใน Supabase)
              </p>
            </div>

            {selectedProducts.length > 0 && (
              <div className="space-y-2.5">
                {selectedProducts.map((p, idx) => (
                  <div
                    key={p.id}
                    className="p-3 rounded border border-hairline bg-alabaster/70 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-ink text-white">
                          #{idx + 1}
                        </span>
                        <span className="font-bold text-ink truncate">{p.model_name}</span>
                        <span className="font-mono text-sm text-shopee">
                          ฿{p.price_min.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-xs">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveProduct(idx, -1)}
                          className="px-2 py-1 rounded border border-hairline bg-white disabled:opacity-40"
                        >
                          ขึ้น
                        </button>
                        <button
                          type="button"
                          disabled={idx === selectedProducts.length - 1}
                          onClick={() => moveProduct(idx, 1)}
                          className="px-2 py-1 rounded border border-hairline bg-white disabled:opacity-40"
                        >
                          ลง
                        </button>
                        <button
                          type="button"
                          onClick={() => removeProduct(p.id)}
                          className="px-2 py-1 rounded border border-rose-200 text-rose-700 bg-white"
                        >
                          เอาออก
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={productNotes[p.id] || ''}
                      onChange={(e) =>
                        setProductNotes((prev) => ({ ...prev, [p.id]: e.target.value }))
                      }
                      placeholder="ข้อความจุดเด่นสั้นๆ สำหรับการ์ด Top 3 (เว้นว่างจะใช้ข้อดีข้อแรกของสินค้า)"
                      className="w-full px-3 py-1.5 text-sm border border-hairline rounded bg-white text-ink"
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="พิมพ์ค้นหาชื่อรุ่นหรือแบรนด์เพื่อเพิ่มเป็นรุ่นแนะนำ..."
                className="w-full px-3 py-2 border border-hairline rounded bg-alabaster text-ink text-sm"
              />
              <div className="max-h-48 overflow-y-auto border border-hairline rounded divide-y divide-hairline bg-white">
                {availableProducts.slice(0, 20).map((p) => (
                  <div
                    key={p.id}
                    className="px-3 py-2 flex items-center justify-between gap-2 text-sm hover:bg-alabaster/60"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-ink">{p.model_name}</span>{' '}
                      <span className="text-slate-muted font-mono text-xs">
                        (฿{p.price_min.toLocaleString()})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => addProduct(p.id)}
                      className="px-2.5 py-1 rounded bg-ink hover:bg-shopee text-white text-xs font-semibold shrink-0"
                    >
                      + เพิ่ม
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* FAQs */}
          <div className="space-y-3 pt-4 border-t border-hairline">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-ink">คำถามที่พบบ่อย (FAQ ท้ายหน้า)</h4>
              <button
                type="button"
                onClick={() => setFaqs((prev) => [...prev, emptyFaq()])}
                className="px-3 py-1.5 rounded border border-hairline bg-alabaster hover:bg-sand text-sm font-semibold"
              >
                + เพิ่ม FAQ
              </button>
            </div>

            {faqs.map((f, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded border border-hairline bg-alabaster/70 space-y-2"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={f.question}
                    onChange={(e) =>
                      setFaqs((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, question: e.target.value } : item
                        )
                      )
                    }
                    placeholder="คำถาม..."
                    className="flex-1 px-3 py-1.5 border border-hairline rounded bg-white text-ink"
                  />
                  <button
                    type="button"
                    onClick={() => setFaqs((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-sm text-rose-700 font-semibold"
                  >
                    ลบ
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={f.answer}
                  onChange={(e) =>
                    setFaqs((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, answer: e.target.value } : item
                      )
                    )
                  }
                  placeholder="คำตอบ..."
                  className="w-full p-2.5 border border-hairline rounded bg-white text-ink"
                />
              </div>
            ))}
          </div>

          <div className="pt-2">
            <label className="flex items-center gap-2 font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={isIndexable}
                onChange={(e) => setIsIndexable(e.target.checked)}
                className="accent-shopee w-4 h-4"
              />
              <span>เผยแพร่เป็นหน้า SEO สาธารณะ (Publish &amp; Index)</span>
            </label>
          </div>

          {feedback && (
            <div
              className={`p-3.5 rounded border text-[15px] font-semibold flex flex-wrap items-center justify-between gap-2 ${
                feedback.type === 'ok'
                  ? 'bg-[#DCFCE7] border-[#BBF7D0] text-[#166534]'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              <span>{feedback.text}</span>
              {feedback.slug && (
                <Link
                  href={`/guides/${feedback.slug}`}
                  target="_blank"
                  className="underline font-bold"
                >
                  เปิดดูหน้าคู่มือจริง &rarr;
                </Link>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setActiveSubView('list')}
              className="px-4 py-2.5 rounded border border-hairline bg-alabaster hover:bg-sand text-ink font-semibold text-[15px] transition-colors"
            >
              &larr; กลับไปรายชื่อคู่มือ
            </button>
            <button
              type="submit"
              disabled={saving}
              className="bg-shopee hover:bg-shopee-hover text-white font-bold text-base px-6 py-3 rounded transition-colors disabled:opacity-50"
            >
              {saving ? 'กำลังบันทึกลง Supabase...' : 'บันทึกคู่มือจัดอันดับเข้า Supabase'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
