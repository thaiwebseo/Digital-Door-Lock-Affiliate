'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { FaqItem, ProductWithBrand } from '@/types/database';
import { ComparisonPointInput, ComparisonWithMeta } from '@/lib/compareArticles';

interface AdminComparisonsManagerProps {
  products: ProductWithBrand[];
  initialComparisons: ComparisonWithMeta[];
}

function emptyPoint(): ComparisonPointInput {
  return { category: '', product_a_spec: '', product_b_spec: '', verdict: '' };
}

function emptyFaq(): FaqItem {
  return { question: '', answer: '' };
}

export function AdminComparisonsManager({
  products,
  initialComparisons,
}: AdminComparisonsManagerProps) {
  const lockProducts = products.filter((p) => p.product_category === 'lock');
  const firstId = lockProducts[0]?.id || products[0]?.id || '';
  const secondId = lockProducts[1]?.id || products[1]?.id || firstId;

  const [comparisons, setComparisons] = useState<ComparisonWithMeta[]>(initialComparisons);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [previousSlug, setPreviousSlug] = useState<string | null>(null);

  const [productAId, setProductAId] = useState(firstId);
  const [productBId, setProductBId] = useState(secondId);
  const [winnerId, setWinnerId] = useState<string>(secondId);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [targetKeyword, setTargetKeyword] = useState('');
  const [summary, setSummary] = useState('');
  const [winnerReason, setWinnerReason] = useState('');
  const [points, setPoints] = useState<ComparisonPointInput[]>([
    {
      category: 'ระบบปลดล็อคและการใช้งานจริง',
      product_a_spec: '',
      product_b_spec: '',
      verdict: '',
    },
  ]);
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

  const findProductName = (idOrSlug: string) =>
    products.find((p) => p.id === idOrSlug || p.slug === idOrSlug)?.model_name || idOrSlug;

  const autoGenerateHeader = (aId: string, bId: string) => {
    const a = products.find((p) => p.id === aId);
    const b = products.find((p) => p.id === bId);
    if (!a || !b) return;
    setSlug(`${a.slug}-vs-${b.slug}`);
    setTitle(`เปรียบเทียบ ${a.model_name} vs ${b.model_name}: รุ่นไหนคุ้มกว่า?`);
    setSummary(
      `เทียบสเปกชัดๆ ระหว่าง ${a.model_name} และ ${b.model_name} ทั้งราคา กทม./ตจว. ความหนาประตู และระบบปลดล็อค`
    );
  };

  const resetForm = () => {
    setEditingId(null);
    setPreviousSlug(null);
    setProductAId(firstId);
    setProductBId(secondId);
    setWinnerId(secondId);
    setTitle('');
    setSlug('');
    setTargetKeyword('');
    setSummary('');
    setWinnerReason('');
    setPoints([emptyPoint()]);
    setFaqs([emptyFaq()]);
    setIsIndexable(true);
  };

  const loadComparison = (c: ComparisonWithMeta) => {
    setEditingId(c.id);
    setPreviousSlug(c.slug);
    setProductAId(c.product_a_id);
    setProductBId(c.product_b_id);
    setWinnerId(c.winner_id || '');
    setTitle(c.title);
    setSlug(c.slug);
    setTargetKeyword(c.target_keyword || '');
    setSummary(c.summary);
    setWinnerReason(c.winner_reason);
    setPoints(c.comparison_points.length > 0 ? c.comparison_points : [emptyPoint()]);
    setFaqs(c.faqs.length > 0 ? c.faqs : [emptyFaq()]);
    setIsIndexable(c.is_indexable !== false);
    setFeedback(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/admin/comparisons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingId,
          previous_slug: previousSlug,
          slug,
          title,
          target_keyword: targetKeyword,
          summary,
          product_a_id: productAId,
          product_b_id: productBId,
          winner_id: winnerId || null,
          winner_reason: winnerReason,
          comparison_points: points,
          faqs,
          is_indexable: isIndexable,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.comparison) {
        setFeedback({ type: 'err', text: data?.error || 'บันทึกคู่เปรียบเทียบไม่สำเร็จ' });
        return;
      }

      const saved: ComparisonWithMeta = data.comparison;
      setComparisons((prev) => {
        const exists = prev.some((c) => c.id === saved.id || c.slug === saved.slug);
        if (exists) {
          return prev.map((c) => (c.id === saved.id || c.slug === saved.slug ? saved : c));
        }
        return [saved, ...prev];
      });
      loadComparison(saved);
      setFeedback({
        type: 'ok',
        text: `บันทึกบทความเปรียบเทียบ "${saved.title}" ลง Supabase เรียบร้อยแล้ว!`,
        slug: saved.slug,
      });
    } catch {
      setFeedback({ type: 'err', text: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c: ComparisonWithMeta) => {
    setDeletingId(c.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/comparisons?id=${encodeURIComponent(c.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data?.error || 'ลบไม่สำเร็จ' });
        return;
      }
      setComparisons((prev) => prev.filter((item) => item.id !== c.id));
      if (editingId === c.id) resetForm();
      setConfirmDeleteId(null);
      setFeedback({ type: 'ok', text: `ลบคู่เปรียบเทียบ "${c.title}" แล้ว` });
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
            SEO COMPARISON ARTICLES
          </span>
          <h2 className="text-lg sm:text-xl font-bold text-ink mt-0.5">
            จัดการบทความเปรียบเทียบคู่ฮิต ({comparisons.length} คู่ใน Supabase)
          </h2>
          <p className="text-[15px] text-slate-muted mt-0.5">
            สร้างหน้าเปรียบเทียบเฉพาะคู่สำหรับติด Google (เช่น รุ่น A vs รุ่น B พร้อมคำตัดสินของช่าง) — ส่วนลูกค้าทั่วไปสามารถจับคู่เทียบเองทุกรุ่นได้ที่หน้า{' '}
            <Link href="/compare" target="_blank" className="text-shopee font-semibold underline">
              /compare
            </Link>
          </p>
        </div>

        <button
          type="button"
          onClick={resetForm}
          className="bg-shopee hover:bg-shopee-hover text-white text-[15px] font-semibold px-3.5 py-2 rounded transition-colors"
        >
          + สร้างคู่เปรียบเทียบใหม่
        </button>
      </div>

      {/* Existing Comparisons in Supabase */}
      <section className="bg-white border border-hairline rounded-lg overflow-hidden">
        <div className="p-4 border-b border-hairline">
          <h3 className="text-base font-bold text-ink">บทความเปรียบเทียบที่บันทึกไว้ใน Supabase</h3>
        </div>
        {comparisons.length === 0 ? (
          <div className="p-8 text-center text-[15px] text-slate-muted">
            ยังไม่มีบทความเปรียบเทียบใน Supabase (ตอนนี้หน้าเว็บแสดง 2 คู่ตัวอย่างเริ่มต้น) — กรอกฟอร์มด้านล่างเพื่อสร้างคู่แรกได้เลย!
          </div>
        ) : (
          <div className="divide-y divide-hairline">
            {comparisons.map((c) => (
              <div
                key={c.id}
                className="p-4 flex flex-wrap items-center justify-between gap-4 hover:bg-alabaster/70"
              >
                <div className="min-w-[240px] space-y-1">
                  <div className="font-bold text-ink text-[15px]">{c.title}</div>
                  <div className="text-sm text-slate-muted">
                    {findProductName(c.product_a_id)} <strong className="text-shopee">VS</strong>{' '}
                    {findProductName(c.product_b_id)}
                  </div>
                  <div className="font-mono text-sm text-slate-muted">/compare/{c.slug}</div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-sm">
                  <button
                    type="button"
                    onClick={() => loadComparison(c)}
                    className="px-3 py-1.5 rounded bg-shopee hover:bg-shopee-hover text-white font-semibold"
                  >
                    แก้ไข
                  </button>
                  <Link
                    href={`/compare/${c.slug}`}
                    target="_blank"
                    className="px-3 py-1.5 rounded border border-hairline bg-white hover:bg-alabaster font-semibold text-ink"
                  >
                    เปิดดูหน้าจริง
                  </Link>
                  {confirmDeleteId === c.id ? (
                    <>
                      <button
                        type="button"
                        disabled={deletingId === c.id}
                        onClick={() => handleDelete(c)}
                        className="px-2.5 py-1.5 rounded bg-rose-700 text-white font-bold"
                      >
                        {deletingId === c.id ? '...' : 'ยืนยันลบ'}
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
                      onClick={() => setConfirmDeleteId(c.id)}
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

      {/* Form */}
      <form
        onSubmit={handleSave}
        className="bg-white border border-hairline rounded-lg p-5 sm:p-6 space-y-5 text-[15px]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-hairline">
          <div>
            <span className="font-mono text-sm font-bold text-shopee uppercase block">
              {editingId ? `กำลังแก้ไข: /compare/${previousSlug}` : 'สร้างคู่เปรียบเทียบใหม่'}
            </span>
            <h3 className="text-lg font-bold text-ink">เลือกรุ่นที่จะเทียบและเขียนบทวิเคราะห์</h3>
          </div>
          <button
            type="button"
            onClick={() => autoGenerateHeader(productAId, productBId)}
            className="px-3 py-1.5 rounded border border-[#FDE68A] bg-[#FFFBEB] text-[#92400E] text-sm font-semibold hover:bg-[#FEF3C7]"
          >
            สร้างหัวข้อและ Slug อัตโนมัติจาก 2 รุ่นที่เลือก
          </button>
        </div>

        {/* Select 2 Models */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="font-semibold text-ink block mb-1">รุ่นที่ 1 (Option 01) *</label>
            <select
              value={productAId}
              onChange={(e) => setProductAId(e.target.value)}
              className="w-full px-3 py-2 border border-hairline rounded bg-alabaster text-ink"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.model_name} (฿{p.price_min.toLocaleString()})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-semibold text-ink block mb-1">รุ่นที่ 2 (Option 02) *</label>
            <select
              value={productBId}
              onChange={(e) => setProductBId(e.target.value)}
              className="w-full px-3 py-2 border border-hairline rounded bg-alabaster text-ink"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.model_name} (฿{p.price_min.toLocaleString()})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-semibold text-ink block mb-1">รุ่นที่แนะนำ / ชนะ</label>
            <select
              value={winnerId}
              onChange={(e) => setWinnerId(e.target.value)}
              className="w-full px-3 py-2 border border-hairline rounded bg-alabaster text-ink"
            >
              <option value="">— เสมอ / แล้วแต่ประตู —</option>
              {[productAId, productBId].map((id) => (
                <option key={id} value={id}>
                  {findProductName(id)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Meta */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="font-semibold text-ink block mb-1">หัวข้อบทความ (H1) *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="เช่น เปรียบเทียบ Conlock CL-X3 vs Xercon Line: เลือกรุ่นไหนดี?"
              className="w-full px-3 py-2 border border-hairline rounded bg-alabaster text-ink"
            />
          </div>

          <div>
            <label className="font-semibold text-ink block mb-1">URL Slug *</label>
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="conlock-cl-x3-vs-conlock-xercon-line"
              className="w-full px-3 py-2 font-mono border border-hairline rounded bg-alabaster text-ink"
            />
          </div>

          <div>
            <label className="font-semibold text-ink block mb-1">SEO Target Keyword (ถ้ามี)</label>
            <input
              type="text"
              value={targetKeyword}
              onChange={(e) => setTargetKeyword(e.target.value)}
              placeholder="เช่น Conlock CL-X3 vs Xercon Line"
              className="w-full px-3 py-2 border border-hairline rounded bg-alabaster text-ink"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="font-semibold text-ink block mb-1">คำเกริ่นสรุป (Summary)</label>
            <textarea
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full p-3 border border-hairline rounded bg-alabaster text-ink"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="font-semibold text-shopee block mb-1">
              คำตัดสินของช่างเทคนิค (Expert Verdict) *
            </label>
            <textarea
              rows={3}
              required
              value={winnerReason}
              onChange={(e) => setWinnerReason(e.target.value)}
              placeholder="สรุปชัดๆ ว่าประตูแบบไหน/งบเท่าไหร่ควรเลือกรุ่นไหน..."
              className="w-full p-3 border border-hairline rounded bg-alabaster text-ink"
            />
          </div>
        </div>

        {/* Comparison Points */}
        <div className="space-y-3 pt-3 border-t border-hairline">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-ink">จุดวิเคราะห์ความแตกต่างทีละหัวข้อ</h4>
            <button
              type="button"
              onClick={() => setPoints((prev) => [...prev, emptyPoint()])}
              className="px-3 py-1 rounded border border-hairline bg-alabaster hover:bg-sand text-sm font-semibold"
            >
              + เพิ่มหัวข้อเทียบ
            </button>
          </div>

          {points.map((pt, idx) => (
            <div key={idx} className="p-4 rounded border border-hairline bg-alabaster/70 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={pt.category}
                  onChange={(e) =>
                    setPoints((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, category: e.target.value } : item))
                    )
                  }
                  placeholder={`หัวข้อที่ ${idx + 1} เช่น ความทนทานและกันน้ำ`}
                  className="flex-1 px-3 py-1.5 border border-hairline rounded bg-white text-ink font-semibold"
                />
                {points.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setPoints((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-sm text-rose-700 font-semibold"
                  >
                    ลบข้อนี้
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={pt.product_a_spec}
                  onChange={(e) =>
                    setPoints((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, product_a_spec: e.target.value } : item
                      )
                    )
                  }
                  placeholder={`จุดเด่น/สเปกของ ${findProductName(productAId)}`}
                  className="px-3 py-1.5 border border-hairline rounded bg-white text-ink"
                />
                <input
                  type="text"
                  value={pt.product_b_spec}
                  onChange={(e) =>
                    setPoints((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, product_b_spec: e.target.value } : item
                      )
                    )
                  }
                  placeholder={`จุดเด่น/สเปกของ ${findProductName(productBId)}`}
                  className="px-3 py-1.5 border border-hairline rounded bg-white text-ink"
                />
              </div>

              <input
                type="text"
                value={pt.verdict}
                onChange={(e) =>
                  setPoints((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, verdict: e.target.value } : item))
                  )
                }
                placeholder="ความเห็นช่างสำหรับหัวข้อนี้..."
                className="w-full px-3 py-1.5 border border-hairline rounded bg-white text-ink"
              />
            </div>
          ))}
        </div>

        {/* FAQs */}
        <div className="space-y-3 pt-3 border-t border-hairline">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-ink">คำถามที่พบบ่อย (FAQ)</h4>
            <button
              type="button"
              onClick={() => setFaqs((prev) => [...prev, emptyFaq()])}
              className="px-3 py-1 rounded border border-hairline bg-alabaster hover:bg-sand text-sm font-semibold"
            >
              + เพิ่มคำถาม FAQ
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
                {faqs.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setFaqs((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-sm text-rose-700 font-semibold"
                  >
                    ลบ
                  </button>
                )}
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

        <label className="flex items-center gap-2 font-semibold text-ink cursor-pointer">
          <input
            type="checkbox"
            checked={isIndexable}
            onChange={(e) => setIsIndexable(e.target.checked)}
            className="accent-shopee w-4 h-4"
          />
          <span>เผยแพร่เป็นหน้า SEO สาธารณะ (Publish &amp; Index)</span>
        </label>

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
                href={`/compare/${feedback.slug}`}
                target="_blank"
                className="underline font-bold"
              >
                เปิดดูหน้าเปรียบเทียบจริง &rarr;
              </Link>
            )}
          </div>
        )}

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="bg-shopee hover:bg-shopee-hover text-white font-bold text-base px-6 py-3 rounded transition-colors disabled:opacity-50"
          >
            {saving ? 'กำลังบันทึกลง Supabase...' : 'บันทึกบทความเปรียบเทียบเข้า Supabase'}
          </button>
        </div>
      </form>
    </div>
  );
}
