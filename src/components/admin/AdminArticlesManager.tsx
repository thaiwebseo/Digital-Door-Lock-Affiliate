'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Brand, FaqItem, ProductWithBrand } from '@/types/database';
import { WikiArticle } from '@/lib/data';
import { AdBannerItem } from '@/lib/ads';
import { resolveMediaUrl } from '@/lib/media';
import {
  WIKI_CATEGORY_LABELS,
  WikiStepInput,
  WikiWithMeta,
} from '@/lib/wikiArticles';
import { AdminImageField } from './AdminImageField';

interface AdminArticlesManagerProps {
  brands: Brand[];
  products: ProductWithBrand[];
  ads?: AdBannerItem[];
  initialArticles: WikiWithMeta[];
}

const CATEGORIES: { value: WikiArticle['category']; label: string }[] = (
  Object.keys(WIKI_CATEGORY_LABELS) as WikiArticle['category'][]
).map((value) => ({
  value,
  label: `${WIKI_CATEGORY_LABELS[value]} (${value})`,
}));

function emptyStep(num: number): WikiStepInput {
  return { step_number: num, title: '', instruction: '', caution: '' };
}

function emptyFaq(): FaqItem {
  return { question: '', answer: '' };
}

export function AdminArticlesManager({
  brands,
  products,
  ads = [],
  initialArticles,
}: AdminArticlesManagerProps) {
  const contentTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [articles, setArticles] = useState<WikiWithMeta[]>(initialArticles);
  const [activeSubView, setActiveSubView] = useState<'list' | 'editor'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | WikiArticle['category']>('all');
  const [coverFilter, setCoverFilter] = useState<'all' | 'has_cover' | 'default_og'>('all');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [previousSlug, setPreviousSlug] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [category, setCategory] = useState<WikiArticle['category']>('buying_guide');
  const [targetKeyword, setTargetKeyword] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [featuredProductIds, setFeaturedProductIds] = useState<string[]>([]);
  const [productNotes, setProductNotes] = useState<Record<string, string>>({});
  const [productSearch, setProductSearch] = useState('');
  const [steps, setSteps] = useState<WikiStepInput[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([emptyFaq()]);
  const [showBlueprint, setShowBlueprint] = useState(false);
  const [isIndexable, setIsIndexable] = useState(true);

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
    slug?: string;
  } | null>(null);

  const productById = useMemo(() => {
    const map = new Map<string, ProductWithBrand>();
    for (const p of products) {
      map.set(p.id, p);
    }
    return map;
  }, [products]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const a of articles) {
      counts[a.category] = (counts[a.category] || 0) + 1;
    }
    return counts;
  }, [articles]);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((a) => {
      if (categoryFilter !== 'all' && a.category !== categoryFilter) {
        return false;
      }
      const hasCover = Boolean(resolveMediaUrl(a.cover_image));
      if (coverFilter === 'has_cover' && !hasCover) return false;
      if (coverFilter === 'default_og' && hasCover) return false;
      if (!q) return true;

      const haystack = [
        a.title,
        a.slug,
        a.target_keyword || '',
        a.excerpt || '',
        WIKI_CATEGORY_LABELS[a.category] || a.category,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [articles, searchQuery, categoryFilter, coverFilter]);

  const hasActiveFilter =
    Boolean(searchQuery.trim()) || categoryFilter !== 'all' || coverFilter !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setCategoryFilter('all');
    setCoverFilter('all');
  };

  const availableProducts = useMemo(() => {
    const selectedSet = new Set(featuredProductIds);
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedSet.has(p.id)) return false;
      if (!q) return true;
      const haystack = [
        p.model_name,
        p.brand?.name || '',
        p.slug,
        ...(p.unlock_methods || []),
        ...(p.door_types || []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [products, featuredProductIds, productSearch]);

  const selectedProducts = useMemo(
    () =>
      featuredProductIds
        .map((id) => productById.get(id))
        .filter((p): p is ProductWithBrand => Boolean(p)),
    [featuredProductIds, productById]
  );

  const insertContentSnippet = (snippet: string) => {
    const el = contentTextareaRef.current;
    if (!el) {
      setContent((prev) => `${prev ? `${prev.trimEnd()}\n\n` : ''}${snippet}`);
      return;
    }
    const start = el.selectionStart ?? content.length;
    const end = el.selectionEnd ?? content.length;
    const before = content.slice(0, start);
    const after = content.slice(end);
    const prefix = before && !before.endsWith('\n\n') ? (before.endsWith('\n') ? '\n' : '\n\n') : '';
    const suffix = after && !after.startsWith('\n\n') ? (after.startsWith('\n') ? '\n' : '\n\n') : '';
    const nextValue = `${before}${prefix}${snippet}${suffix}${after}`;
    setContent(nextValue);
    requestAnimationFrame(() => {
      el.focus();
      const cursor = before.length + prefix.length + snippet.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setPreviousSlug(null);
    setTitle('');
    setSlug('');
    setCategory('buying_guide');
    setTargetKeyword('');
    setCoverImage('');
    setExcerpt('');
    setContent('');
    setFeaturedProductIds([]);
    setProductNotes({});
    setProductSearch('');
    setSteps([]);
    setFaqs([emptyFaq()]);
    setShowBlueprint(false);
    setIsIndexable(true);
    setFeedback(null);
  };

  const openNewArticle = () => {
    resetForm();
    setActiveSubView('editor');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const loadArticle = (a: WikiWithMeta, openEditor = true) => {
    setEditingId(a.id);
    setPreviousSlug(a.slug);
    setTitle(a.title);
    setSlug(a.slug);
    setCategory(a.category);
    setTargetKeyword(a.target_keyword || '');
    setCoverImage(a.cover_image || '');
    setExcerpt(a.excerpt);
    setContent(a.content);
    setFeaturedProductIds(a.featured_product_ids || []);
    setProductNotes(a.product_notes || {});
    setProductSearch('');
    setSteps(a.steps.length > 0 ? a.steps : []);
    setFaqs(a.faqs.length > 0 ? a.faqs : [emptyFaq()]);
    setShowBlueprint(Boolean(a.show_blueprint));
    setIsIndexable(a.is_indexable !== false);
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
      const res = await fetch('/api/admin/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingId,
          previous_slug: previousSlug,
          slug,
          title,
          target_keyword: targetKeyword,
          category,
          cover_image: coverImage.trim() || null,
          excerpt,
          content,
          featured_product_ids: featuredProductIds,
          product_notes: productNotes,
          steps,
          faqs,
          show_blueprint: showBlueprint,
          is_indexable: isIndexable,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.article) {
        setFeedback({ type: 'err', text: data?.error || 'บันทึกบทความไม่สำเร็จ' });
        return;
      }

      const saved: WikiWithMeta = data.article;
      setArticles((prev) => {
        const exists = prev.some((item) => item.id === saved.id || item.slug === saved.slug);
        if (exists) {
          return prev.map((item) =>
            item.id === saved.id || item.slug === saved.slug ? saved : item
          );
        }
        return [saved, ...prev];
      });
      loadArticle(saved, false);
      setFeedback({
        type: 'ok',
        text: `บันทึกบทความ "${saved.title}" ลง Supabase เรียบร้อยแล้ว!`,
        slug: saved.slug,
      });
    } catch {
      setFeedback({ type: 'err', text: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (a: WikiWithMeta) => {
    setDeletingId(a.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/articles?id=${encodeURIComponent(a.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data?.error || 'ลบบทความไม่สำเร็จ' });
        return;
      }
      setArticles((prev) => prev.filter((item) => item.id !== a.id));
      if (editingId === a.id) resetForm();
      setConfirmDeleteId(null);
      setFeedback({ type: 'ok', text: `ลบบทความ "${a.title}" แล้ว` });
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
              WIKI &amp; KNOWLEDGE BASE ARTICLES
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-ink mt-0.5">
              จัดการบทความ &amp; คู่มือ ({articles.length} บทความใน Supabase)
            </h2>
            <p className="text-[15px] text-slate-muted mt-0.5">
              เขียนได้ทั้งบทความปกติ บทความรวมรุ่นแนะนำ (เช่น 10 รุ่นสแกนหน้า) หรือคู่มือ Step-by-Step บนหน้า{' '}
              <Link href="/wiki" target="_blank" className="text-shopee font-semibold underline">
                /wiki
              </Link>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeSubView === 'editor' && (
              <button
                type="button"
                onClick={() => setActiveSubView('list')}
                className="px-3.5 py-2 rounded border border-hairline bg-alabaster hover:bg-sand text-ink text-[15px] font-semibold transition-colors"
              >
                &larr; กลับไปรายชื่อบทความ
              </button>
            )}
            <button
              type="button"
              onClick={openNewArticle}
              className="bg-shopee hover:bg-shopee-hover text-white text-[15px] font-semibold px-3.5 py-2 rounded transition-colors"
            >
              + เขียนบทความใหม่
            </button>
          </div>
        </div>

        {/* Sub-view navigation tabs */}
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
            รายชื่อบทความทั้งหมด ({articles.length})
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
            {editingId ? `แก้ไข: ${title || previousSlug || 'บทความ'}` : 'หน้าเขียน / แก้ไขบทความ'}
          </button>
        </div>
      </div>

      {/* VIEW 1: Articles List + Filters */}
      {activeSubView === 'list' && (
        <section className="bg-white border border-hairline rounded-lg overflow-hidden">
          {/* Search & Filter Controls */}
          <div className="p-4 border-b border-hairline bg-alabaster/50 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-ink">
                บทความที่บันทึกไว้ใน Supabase{' '}
                <span className="font-mono text-sm font-semibold text-slate-muted">
                  (แสดง {filteredArticles.length} จาก {articles.length} เรื่อง)
                </span>
              </h3>
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-sm font-semibold text-shopee hover:underline"
                >
                  ล้างตัวกรองทั้งหมด
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              {/* Search by name / slug / keyword */}
              <div className="md:col-span-6 relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ค้นหาจากชื่อบทความ, URL slug หรือคีย์เวิร์ด..."
                  className="w-full px-3.5 py-2 pr-9 border border-hairline rounded bg-white text-[15px] text-ink focus:outline-none focus:border-ink"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="ล้างคำค้นหา"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-muted hover:text-ink text-sm font-bold px-1"
                  >
                    &times;
                  </button>
                )}
              </div>

              {/* Category Filter Dropdown */}
              <div className="md:col-span-4">
                <select
                  value={categoryFilter}
                  onChange={(e) =>
                    setCategoryFilter(e.target.value as 'all' | WikiArticle['category'])
                  }
                  className="w-full px-3 py-2 border border-hairline rounded bg-white text-[15px] text-ink focus:outline-none focus:border-ink"
                >
                  <option value="all">ทุกหมวดหมู่ ({articles.length})</option>
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {WIKI_CATEGORY_LABELS[c.value]} ({categoryCounts[c.value] || 0})
                    </option>
                  ))}
                </select>
              </div>

              {/* Cover / OG Filter */}
              <div className="md:col-span-2">
                <select
                  value={coverFilter}
                  onChange={(e) =>
                    setCoverFilter(e.target.value as 'all' | 'has_cover' | 'default_og')
                  }
                  className="w-full px-3 py-2 border border-hairline rounded bg-white text-[15px] text-ink focus:outline-none focus:border-ink"
                >
                  <option value="all">รูปปก: ทั้งหมด</option>
                  <option value="has_cover">มีรูปปก/OG</option>
                  <option value="default_og">ใช้ OG หลัก</option>
                </select>
              </div>
            </div>

            {/* Quick Category Pills */}
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                  categoryFilter === 'all'
                    ? 'bg-ink text-white'
                    : 'bg-white border border-hairline text-slate-muted hover:text-ink hover:border-ink'
                }`}
              >
                ทั้งหมด ({articles.length})
              </button>
              {CATEGORIES.filter((c) => (categoryCounts[c.value] || 0) > 0).map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setCategoryFilter(c.value)}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                    categoryFilter === c.value
                      ? 'bg-shopee text-white'
                      : 'bg-white border border-hairline text-slate-muted hover:text-ink hover:border-ink'
                  }`}
                >
                  {WIKI_CATEGORY_LABELS[c.value]} ({categoryCounts[c.value]})
                </button>
              ))}
            </div>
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

          {articles.length === 0 ? (
            <div className="p-8 text-center text-[15px] text-slate-muted">
              ยังไม่มีบทความใน Supabase (หน้า /wiki จะแสดงบทความเริ่มต้น `door-measurement-guide` ให้อัตโนมัติ)
            </div>
          ) : filteredArticles.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-[15px] text-slate-muted">
                ไม่พบบทความที่ตรงกับเงื่อนไขการค้นหา
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="text-sm font-semibold text-shopee hover:underline"
              >
                ล้างตัวกรองเพื่อดูบทความทั้งหมด
              </button>
            </div>
          ) : (
            <div className="divide-y divide-hairline">
              {filteredArticles.map((a) => {
                const thumbUrl = resolveMediaUrl(a.cover_image);
                return (
                  <div
                    key={a.id}
                    className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-alabaster/70 transition-colors"
                  >
                    <div className="flex items-start gap-3.5 flex-1 min-w-0">
                      {thumbUrl ? (
                        <div className="w-24 aspect-[1200/630] rounded border border-hairline overflow-hidden bg-alabaster shrink-0 mt-0.5">
                          <img
                            src={thumbUrl}
                            alt={a.title}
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
                        <div className="font-bold text-ink text-[15px] leading-snug">
                          {a.title}
                        </div>
                        <div className="text-sm text-slate-muted flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="inline-flex items-center px-2 py-0.5 rounded bg-alabaster border border-hairline text-xs font-semibold text-ink">
                            {WIKI_CATEGORY_LABELS[a.category] || a.category}
                          </span>
                          {a.featured_product_ids.length > 0 && (
                            <span>แนะนำ {a.featured_product_ids.length} รุ่น</span>
                          )}
                          {a.steps.length > 0 && <span>• {a.steps.length} ขั้นตอน</span>}
                          {a.faqs.length > 0 && <span>• {a.faqs.length} FAQ</span>}
                          {thumbUrl && (
                            <span className="text-[#166534] font-semibold">• มีภาพปก/OG</span>
                          )}
                        </div>
                        <div className="font-mono text-xs sm:text-sm text-slate-muted truncate">
                          /wiki/{a.slug}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-sm shrink-0">
                      <button
                        type="button"
                        onClick={() => loadArticle(a, true)}
                        className="px-3 py-1.5 rounded bg-shopee hover:bg-shopee-hover text-white font-semibold"
                      >
                        แก้ไข
                      </button>
                      <Link
                        href={`/wiki/${a.slug}`}
                        target="_blank"
                        className="px-3 py-1.5 rounded border border-hairline bg-white hover:bg-alabaster font-semibold text-ink"
                      >
                        อ่านบนหน้าเว็บ
                      </Link>
                      {confirmDeleteId === a.id ? (
                        <>
                          <button
                            type="button"
                            disabled={deletingId === a.id}
                            onClick={() => handleDelete(a)}
                            className="px-2.5 py-1.5 rounded bg-rose-700 text-white font-bold"
                          >
                            {deletingId === a.id ? '...' : 'ยืนยันลบ'}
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
                          onClick={() => setConfirmDeleteId(a.id)}
                          className="px-2.5 py-1.5 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 font-semibold"
                        >
                          ลบ
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* VIEW 2: Create / Edit Article Form */}
      {activeSubView === 'editor' && (
      <form
        onSubmit={handleSave}
        className="bg-white border border-hairline rounded-lg p-5 sm:p-6 space-y-6 text-[15px]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-hairline">
          <div>
            <span className="font-mono text-sm font-bold text-shopee uppercase block">
              {editingId ? `กำลังแก้ไข: /wiki/${previousSlug}` : 'เขียนบทความใหม่'}
            </span>
            <h3 className="text-lg font-bold text-ink">
              รายละเอียดบทความ เนื้อหาปกติ และรุ่นสินค้าแนะนำ
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {editingId && previousSlug && (
              <Link
                href={`/wiki/${previousSlug}`}
                target="_blank"
                className="px-3 py-1.5 rounded border border-hairline bg-white hover:bg-alabaster text-ink text-sm font-semibold"
              >
                อ่านหน้าเว็บจริง &rarr;
              </Link>
            )}
            {editingId && (
              <button
                type="button"
                onClick={openNewArticle}
                className="px-3 py-1.5 rounded border border-hairline bg-alabaster hover:bg-sand text-ink text-sm font-semibold"
              >
                + เขียนเรื่องใหม่
              </button>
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
            <label className="font-semibold text-ink block mb-1">หัวข้อบทความ (H1) *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="เช่น 10 รุ่นกลอนประตูดิจิตอลแบบสแกนหน้ายอดนิยม ปี 2026"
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
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="top-10-face-scan-digital-door-locks"
              className="w-full px-3 py-2 font-mono border border-hairline rounded bg-alabaster text-ink"
            />
          </div>

          <div>
            <label className="font-semibold text-ink block mb-1">หมวดหมู่บทความ</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as WikiArticle['category'])}
              className="w-full px-3 py-2 border border-hairline rounded bg-alabaster text-ink"
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="font-semibold text-ink block mb-1">SEO Target Keyword (ถ้ามี)</label>
            <input
              type="text"
              value={targetKeyword}
              onChange={(e) => setTargetKeyword(e.target.value)}
              placeholder="เช่น กลอนประตูดิจิตอล สแกนหน้า ยอดนิยม"
              className="w-full px-3 py-2 border border-hairline rounded bg-alabaster text-ink"
            />
          </div>

          <div className="sm:col-span-2">
            <AdminImageField
              label="รูปปกบทความ & OG Image ตอนแชร์โซเชียล (แนะนำ 1200×630 px)"
              value={coverImage}
              onChange={setCoverImage}
              brands={brands}
              products={products}
              brandSlug="articles"
              slugHint={slug || 'article-cover'}
              placeholder="https://thaimediacdn.com/doorlock/articles/... (เว้นว่างเพื่อใช้ภาพ OG หลักของเว็บ)"
              variant="banner"
            />
            <p className="text-xs text-slate-muted mt-1.5">
              แสดงเป็นภาพปกด้านบนบทความ การ์ดหน้ารวม และใช้เป็น <code>og:image</code> / <code>twitter:image</code> + Schema สำหรับ Google • หากปล่อยว่างจะใช้ภาพ OG หลักจากเมนูตั้งค่า SEO อัตโนมัติ
            </p>
          </div>

          <div className="sm:col-span-2">
            <label className="font-semibold text-ink block mb-1">คำโปรยสรุป (Excerpt)</label>
            <textarea
              rows={2}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="สรุปสั้นๆ 1-2 ประโยคสำหรับแสดงบนหน้ารวมบทความและคำอธิบาย SEO..."
              className="w-full p-3 border border-hairline rounded bg-alabaster text-ink"
            />
          </div>

          <div className="sm:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label className="font-semibold text-ink">
                เนื้อหาบทความหลัก (เขียนบทความปกติได้เต็มรูปแบบ)
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    insertContentSnippet(
                      '## หัวข้อเรื่องย่อย\nพิมพ์เนื้อหาอธิบายรายละเอียดที่นี่...\n\n- จุดเด่นข้อที่ 1\n- จุดเด่นข้อที่ 2'
                    )
                  }
                  className="px-2.5 py-1 rounded border border-hairline bg-alabaster hover:bg-sand text-sm font-semibold text-ink"
                >
                  + หัวข้อย่อย
                </button>
                <button
                  type="button"
                  onClick={() => insertContentSnippet('[AD]')}
                  className="px-2.5 py-1 rounded border border-shopee/40 bg-shopee/10 hover:bg-shopee hover:text-white text-sm font-semibold text-shopee transition-colors"
                >
                  + แทรกโฆษณา ([AD])
                </button>
                {ads.length > 0 && (
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val) {
                        insertContentSnippet(`[AD:${val}]`);
                        e.target.value = '';
                      }
                    }}
                    className="px-2.5 py-1 rounded border border-hairline bg-white text-sm font-semibold text-ink"
                  >
                    <option value="">แทรกแบนเนอร์เจาะจง...</option>
                    {ads.map((ad) => (
                      <option key={ad.id} value={ad.slug}>
                        {ad.title} ({ad.is_active ? 'เปิด' : 'ปิด'})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
            <textarea
              ref={contentTextareaRef}
              rows={10}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={
                'พิมพ์เนื้อหาบทความแบบปกติได้เลยครับ รองรับการขึ้นย่อหน้าใหม่ และรูปแบบพื้นฐาน:\n## หัวข้อหลัก\n### หัวข้อย่อย\n- รายการแบบ bullet\n**ข้อความตัวหนา**\n[AD] (แทรกโฆษณาในจุดที่วางเคอร์เซอร์ หรือปล่อยว่างให้แทรกกลางบทความอัตโนมัติ)'
              }
              className="w-full p-3.5 border border-hairline rounded bg-alabaster text-ink leading-relaxed"
            />
            <p className="text-sm text-slate-muted mt-1">
              รองรับย่อหน้าปกติ, <code>## หัวข้อ</code>, <code>### หัวข้อย่อย</code>,{' '}
              <code>- รายการ</code>, <code>**ตัวหนา**</code> และแทรกโฆษณาด้วย{' '}
              <code>[AD]</code> หรือ <code>[AD:รหัสแอด]</code> (วางหลายแท็กติดกันจะจัดเรียงคู่ 2 คอลัมน์ให้อัตโนมัติ)
            </p>
          </div>
        </div>

        {/* Featured Products Picker (e.g. 10 models in a roundup article) */}
        <div className="space-y-4 pt-4 border-t border-hairline">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-bold text-ink">
                รุ่นสินค้าที่แนะนำในบทความ ({selectedProducts.length} รุ่น)
              </h4>
              <p className="text-sm text-slate-muted">
                เลือกจากฐานข้อมูลสินค้ามาแสดงเรียงอันดับในบทความนี้ (เช่น 10 รุ่นสแกนหน้ายอดนิยม) พร้อมปุ่มเช็คราคา Shopee อัตโนมัติ
              </p>
            </div>
            {selectedProducts.length > 0 && (
              <button
                type="button"
                onClick={() => setFeaturedProductIds([])}
                className="text-sm text-rose-700 font-semibold hover:underline"
              >
                ล้างรายการที่เลือกทั้งหมด
              </button>
            )}
          </div>

          {/* Search & Quick Add Box */}
          <div className="p-4 rounded-lg border border-hairline bg-alabaster space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="font-semibold text-ink text-[15px]">
                ค้นหาและคลิกเพิ่มรุ่นสินค้าจากฐานข้อมูล ({products.length} รายการ)
              </label>
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="ค้นหาชื่อรุ่น แบรนด์ หรือคำว่า face / สแกน..."
                className="w-full sm:w-80 px-3 py-1.5 border border-hairline rounded bg-white text-ink"
              />
            </div>

            {availableProducts.length === 0 ? (
              <p className="text-sm text-slate-muted py-2">
                ไม่พบรุ่นสินค้าที่ตรงคำค้น หรือเพิ่มครบทุกรุ่นที่ตรงเงื่อนไขแล้ว
              </p>
            ) : (
              <div className="max-h-56 overflow-y-auto divide-y divide-hairline bg-white border border-hairline rounded">
                {availableProducts.map((p) => (
                  <div
                    key={p.id}
                    className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 hover:bg-alabaster/70"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-ink">{p.model_name}</span>
                      <span className="text-sm text-slate-muted ml-2">
                        ({p.brand?.name || 'Smart Lock'} • ฿{p.price_min.toLocaleString()})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => addProduct(p.id)}
                      className="shrink-0 px-3 py-1 rounded bg-ink hover:bg-shopee text-white text-sm font-semibold transition-colors"
                    >
                      + เพิ่มเข้าบทความ
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Selected Products Ordered List */}
          {selectedProducts.length > 0 && (
            <div className="space-y-2.5">
              {selectedProducts.map((p, idx) => (
                <div
                  key={p.id}
                  className="p-3.5 rounded border border-hairline bg-white flex flex-col sm:flex-row sm:items-center gap-3"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <span className="w-8 h-8 rounded bg-shopee text-white font-mono font-bold text-sm flex items-center justify-center shrink-0">
                      #{idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-ink truncate">{p.model_name}</div>
                      <div className="text-sm text-slate-muted">
                        {p.brand?.name || 'Smart Lock'} • ฿{p.price_min.toLocaleString()}
                        {p.price_with_install
                          ? ` (พร้อมติดตั้ง ฿${p.price_with_install.toLocaleString()})`
                          : ''}
                      </div>
                      <input
                        type="text"
                        value={productNotes[p.id] || ''}
                        onChange={(e) =>
                          setProductNotes((prev) => ({
                            ...prev,
                            [p.id]: e.target.value,
                          }))
                        }
                        placeholder="จุดเด่นสั้นๆ ประจำบทความ (เว้นว่างเพื่อดึงจากสเปกสินค้าอัตโนมัติ)"
                        className="mt-1.5 w-full px-2.5 py-1 text-sm border border-hairline rounded bg-alabaster text-ink"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveProduct(idx, -1)}
                      className="px-2.5 py-1 rounded border border-hairline bg-alabaster hover:bg-sand text-sm font-semibold disabled:opacity-40"
                    >
                      &uarr;
                    </button>
                    <button
                      type="button"
                      disabled={idx === selectedProducts.length - 1}
                      onClick={() => moveProduct(idx, 1)}
                      className="px-2.5 py-1 rounded border border-hairline bg-alabaster hover:bg-sand text-sm font-semibold disabled:opacity-40"
                    >
                      &darr;
                    </button>
                    <button
                      type="button"
                      onClick={() => removeProduct(p.id)}
                      className="px-2.5 py-1 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 text-sm font-semibold"
                    >
                      นำออก
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Optional Step-by-Step Section */}
        <div className="space-y-3 pt-4 border-t border-hairline">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-bold text-ink">
                ขั้นตอน / หัวข้อย่อย (Step-by-Step — ไม่บังคับสำหรับบทความทั่วไป)
              </h4>
              <p className="text-sm text-slate-muted">
                ใช้สำหรับคู่มือวิธีทำทีละขั้น หากเขียนบทความทั่วไปหรือรวมรุ่นแนะนำสามารถปล่อยว่างไว้ได้
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSteps((prev) => [...prev, emptyStep(prev.length + 1)])}
              className="px-3 py-1.5 rounded border border-hairline bg-alabaster hover:bg-sand text-sm font-semibold"
            >
              + เพิ่มขั้นตอน
            </button>
          </div>

          {steps.map((st, idx) => (
            <div key={idx} className="p-4 rounded border border-hairline bg-alabaster/70 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={st.title}
                  onChange={(e) =>
                    setSteps((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, title: e.target.value } : item))
                    )
                  }
                  placeholder={`ขั้นตอนที่ ${idx + 1}: หัวข้อ...`}
                  className="flex-1 px-3 py-1.5 border border-hairline rounded bg-white text-ink font-semibold"
                />
                <button
                  type="button"
                  onClick={() => setSteps((prev) => prev.filter((_, i) => i !== idx))}
                  className="text-sm text-rose-700 font-semibold"
                >
                  ลบ
                </button>
              </div>

              <textarea
                rows={2}
                value={st.instruction}
                onChange={(e) =>
                  setSteps((prev) =>
                    prev.map((item, i) =>
                      i === idx ? { ...item, instruction: e.target.value } : item
                    )
                  )
                }
                placeholder="คำอธิบายวิธีทำ..."
                className="w-full p-2.5 border border-hairline rounded bg-white text-ink"
              />

              <input
                type="text"
                value={st.caution || ''}
                onChange={(e) =>
                  setSteps((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, caution: e.target.value } : item))
                  )
                }
                placeholder="ข้อควรระวังสำหรับขั้นตอนนี้ (เว้นว่างได้)"
                className="w-full px-3 py-1.5 border border-hairline rounded bg-white text-ink"
              />
            </div>
          ))}
        </div>

        {/* FAQs */}
        <div className="space-y-3 pt-4 border-t border-hairline">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-ink">คำถามที่พบบ่อย (FAQ)</h4>
            <button
              type="button"
              onClick={() => setFaqs((prev) => [...prev, emptyFaq()])}
              className="px-3 py-1.5 rounded border border-hairline bg-alabaster hover:bg-sand text-sm font-semibold"
            >
              + เพิ่ม FAQ
            </button>
          </div>

          {faqs.map((f, idx) => (
            <div key={idx} className="p-3.5 rounded border border-hairline bg-alabaster/70 space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={f.question}
                  onChange={(e) =>
                    setFaqs((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, question: e.target.value } : item))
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
                    prev.map((item, i) => (i === idx ? { ...item, answer: e.target.value } : item))
                  )
                }
                placeholder="คำตอบ..."
                className="w-full p-2.5 border border-hairline rounded bg-white text-ink"
              />
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-6 pt-2">
          <label className="flex items-center gap-2 font-semibold text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={showBlueprint}
              onChange={(e) => setShowBlueprint(e.target.checked)}
              className="accent-ink w-4 h-4"
            />
            <span>แสดงแผนภาพวัดขนาดประตู 6068 ในบทความนี้</span>
          </label>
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
                href={`/wiki/${feedback.slug}`}
                target="_blank"
                className="underline font-bold"
              >
                เปิดอ่านบทความจริง &rarr;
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
            &larr; กลับไปรายชื่อบทความ
          </button>
          <button
            type="submit"
            disabled={saving}
            className="bg-shopee hover:bg-shopee-hover text-white font-bold text-base px-6 py-3 rounded transition-colors disabled:opacity-50"
          >
            {saving ? 'กำลังบันทึกลง Supabase...' : 'บันทึกบทความเข้า Supabase'}
          </button>
        </div>
      </form>
      )}
    </div>
  );
}
