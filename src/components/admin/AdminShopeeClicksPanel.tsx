'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ProductWithBrand } from '@/types/database';
import { WikiWithMeta } from '@/lib/wikiArticles';
import {
  ClickTimeframe,
  ShopeeClickStats,
  createEmptyGoogleFollowStats,
  getBangkokDateKey,
  getBucketCountForTimeframe,
  getRecentBangkokDateKeys,
  sumDailyKeys,
} from '@/lib/shopeeClicks';

interface AdminShopeeClicksPanelProps {
  initialStats: ShopeeClickStats;
  products: ProductWithBrand[];
  wikiArticles: WikiWithMeta[];
  onEditProduct: (product: ProductWithBrand) => void;
}

const TIMEFRAME_OPTIONS: { value: ClickTimeframe; label: string }[] = [
  { value: 'today', label: 'วันนี้' },
  { value: '7d', label: '7 วัน' },
  { value: '30d', label: '30 วัน' },
  { value: 'all', label: 'ทั้งหมด' },
];

const POSITION_LABELS: Record<string, string> = {
  top: 'ด้านบนของหน้า (Top)',
  middle: 'กลางเนื้อหา (Middle)',
  bottom: 'ท้ายหน้า / ใต้บทความ (Bottom)',
  sidebar: 'แถบด้านข้าง (Sidebar)',
  unknown: 'ไม่ระบุตำแหน่ง',
};

function formatShortDate(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  return `${parts[2]}/${parts[1]}`;
}

function formatBangkokTime(iso: string): string {
  if (!iso) return '-';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '-';
    return d.toLocaleString('th-TH', {
      timeZone: 'Asia/Bangkok',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '-';
  }
}

export function AdminShopeeClicksPanel({
  initialStats,
  products,
  wikiArticles,
  onEditProduct,
}: AdminShopeeClicksPanelProps) {
  const [clickStats, setClickStats] = useState<ShopeeClickStats>(initialStats);
  const [activeTab, setActiveTab] = useState<'shopee' | 'google_follow'>('shopee');
  const [timeframe, setTimeframe] = useState<ClickTimeframe>('30d');
  const [refreshing, setRefreshing] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [showRecent, setShowRecent] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const googleStats = clickStats.google_follow || createEmptyGoogleFollowStats();

  const productBySlug = useMemo(() => {
    const map = new Map<string, ProductWithBrand>();
    for (const p of products) {
      map.set(p.slug, p);
    }
    return map;
  }, [products]);

  const wikiBySlug = useMemo(() => {
    const map = new Map<string, WikiWithMeta>();
    for (const a of wikiArticles) {
      map.set(a.slug, a);
    }
    return map;
  }, [wikiArticles]);

  const formatPageLabel = (pagePath: string): { title: string; badge: string } => {
    if (pagePath === '/') return { title: 'หน้าแรกเว็บไซต์', badge: 'หน้าแรก' };
    if (pagePath === '/products') return { title: 'หน้ารวมสินค้าทั้งหมด', badge: 'แคตตาล็อก' };
    if (pagePath === '/accessories') return { title: 'หน้าอุปกรณ์เสริม', badge: 'อุปกรณ์เสริม' };
    if (pagePath === '/compare') return { title: 'หน้าเปรียบเทียบรุ่น', badge: 'เปรียบเทียบ' };
    if (pagePath === '/brands') return { title: 'หน้ารวมแบรนด์', badge: 'แบรนด์' };
    if (pagePath === '/door-type') return { title: 'หน้ารวมประเภทประตู', badge: 'ประตู' };
    if (pagePath === '/wiki') return { title: 'หน้าคลังความรู้', badge: 'บทความ' };
    if (pagePath === '/guides') return { title: 'หน้าคู่มือจัดอันดับ', badge: 'จัดอันดับ' };

    if (pagePath.startsWith('/products/')) {
      const slug = pagePath.slice('/products/'.length);
      const prod = productBySlug.get(slug);
      return {
        title: prod ? prod.model_name : slug,
        badge: 'หน้าสินค้า',
      };
    }
    if (pagePath.startsWith('/wiki/')) {
      const slug = pagePath.slice('/wiki/'.length);
      const art = wikiBySlug.get(slug);
      return {
        title: art ? art.title : slug,
        badge: 'บทความ',
      };
    }
    if (pagePath.startsWith('/brands/')) {
      return { title: `แบรนด์: ${pagePath.slice('/brands/'.length)}`, badge: 'แบรนด์' };
    }
    if (pagePath.startsWith('/door-type/')) {
      return { title: `ประตู: ${pagePath.slice('/door-type/'.length)}`, badge: 'ประตู' };
    }
    if (pagePath.startsWith('/compare/')) {
      return { title: `เทียบ: ${pagePath.slice('/compare/'.length)}`, badge: 'เปรียบเทียบ' };
    }
    if (pagePath.startsWith('/guides/')) {
      return { title: `คู่มือ: ${pagePath.slice('/guides/'.length)}`, badge: 'จัดอันดับ' };
    }
    return { title: pagePath, badge: 'หน้าเว็บ' };
  };

  const todayKey = getBangkokDateKey();
  const keys7d = useMemo(() => getRecentBangkokDateKeys(7), []);
  const keys14d = useMemo(() => getRecentBangkokDateKeys(14), []);
  const keys30d = useMemo(() => getRecentBangkokDateKeys(30), []);

  // Shopee KPIs & breakdowns
  const shopeeKpi = useMemo(
    () => ({
      today: clickStats.daily[todayKey] || 0,
      last7d: sumDailyKeys(clickStats.daily, keys7d),
      last30d: sumDailyKeys(clickStats.daily, keys30d),
      total: clickStats.total_clicks,
    }),
    [clickStats, todayKey, keys7d, keys30d]
  );

  // Google Follow KPIs & breakdowns
  const googleKpi = useMemo(
    () => ({
      today: googleStats.daily[todayKey] || 0,
      last7d: sumDailyKeys(googleStats.daily, keys7d),
      last30d: sumDailyKeys(googleStats.daily, keys30d),
      total: googleStats.total_clicks,
    }),
    [googleStats, todayKey, keys7d, keys30d]
  );

  const activeKpi = activeTab === 'shopee' ? shopeeKpi : googleKpi;
  const activeDaily = activeTab === 'shopee' ? clickStats.daily : googleStats.daily;
  const activeUpdatedAt = activeTab === 'shopee' ? clickStats.updated_at : googleStats.updated_at;

  const chart14d = useMemo(() => {
    const items = keys14d.map((k) => ({
      dateKey: k,
      label: formatShortDate(k),
      count: activeDaily[k] || 0,
    }));
    const maxCount = Math.max(1, ...items.map((i) => i.count));
    return { items, maxCount };
  }, [activeDaily, keys14d]);

  const topProducts = useMemo(() => {
    return Object.values(clickStats.by_product)
      .map((bucket) => ({
        ...bucket,
        periodCount: getBucketCountForTimeframe(bucket, timeframe),
        product: productBySlug.get(bucket.slug) || null,
      }))
      .filter((item) => item.periodCount > 0)
      .sort((a, b) => b.periodCount - a.periodCount)
      .slice(0, 10);
  }, [clickStats.by_product, timeframe, productBySlug]);

  const topShopeePages = useMemo(() => {
    return Object.entries(clickStats.by_page)
      .map(([path, bucket]) => ({
        path,
        ...bucket,
        periodCount: getBucketCountForTimeframe(bucket, timeframe),
      }))
      .filter((item) => item.periodCount > 0)
      .sort((a, b) => b.periodCount - a.periodCount)
      .slice(0, 10);
  }, [clickStats.by_page, timeframe]);

  const topGooglePages = useMemo(() => {
    return Object.entries(googleStats.by_page)
      .map(([path, bucket]) => ({
        path,
        ...bucket,
        periodCount: getBucketCountForTimeframe(bucket, timeframe),
      }))
      .filter((item) => item.periodCount > 0)
      .sort((a, b) => b.periodCount - a.periodCount)
      .slice(0, 10);
  }, [googleStats.by_page, timeframe]);

  const googlePositions = useMemo(() => {
    return Object.entries(googleStats.by_position)
      .map(([position, count]) => ({
        position,
        label: POSITION_LABELS[position] || position,
        count,
      }))
      .filter((item) => item.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [googleStats.by_position]);

  const maxProductClicks = Math.max(1, topProducts[0]?.periodCount || 1);
  const maxShopeePageClicks = Math.max(1, topShopeePages[0]?.periodCount || 1);
  const maxGooglePageClicks = Math.max(1, topGooglePages[0]?.periodCount || 1);
  const maxGooglePosClicks = Math.max(1, googlePositions[0]?.count || 1);

  const hasAnyClicks = clickStats.total_clicks > 0 || googleStats.total_clicks > 0;
  const timeframeLabel = TIMEFRAME_OPTIONS.find((o) => o.value === timeframe)?.label || '';

  const handleRefresh = async () => {
    setRefreshing(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/admin/shopee-clicks', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data.stats) {
        setClickStats(data.stats);
        setStatusMsg('อัปเดตสถิติคลิกล่าสุดเรียบร้อยแล้ว');
      }
    } catch {
      setStatusMsg('ไม่สามารถโหลดข้อมูลล่าสุดได้');
    } finally {
      setRefreshing(false);
    }
  };

  const handleReset = async () => {
    setResetting(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/admin/shopee-clicks', { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.stats) {
        setClickStats(data.stats);
        setConfirmReset(false);
        setStatusMsg('ล้างสถิติคลิกทั้งหมดเรียบร้อยแล้ว');
      }
    } catch {
      setStatusMsg('ล้างสถิติไม่สำเร็จ');
    } finally {
      setResetting(false);
    }
  };

  return (
    <section className="bg-white border border-hairline rounded-lg overflow-hidden">
      {/* Header + Tabs */}
      <div className="p-5 border-b border-hairline space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-mono text-xs font-bold text-shopee uppercase tracking-widest block">
              OUTBOUND CLICK ANALYTICS
            </span>
            <h3 className="text-lg font-bold text-ink mt-0.5">
              สถิติการคลิกปุ่ม Shopee &amp; ปุ่มติดตาม Google
            </h3>
            <p className="text-sm text-slate-muted mt-0.5">
              บันทึกอัตโนมัติจากหน้าเว็บจริง (ไม่นับคลิกในหน้าแอดมิน) • อัปเดตล่าสุด:{' '}
              <strong className="text-ink">{formatBangkokTime(activeUpdatedAt || '')}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Timeframe Selector */}
            <div className="inline-flex rounded border border-hairline bg-alabaster p-0.5">
              {TIMEFRAME_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTimeframe(opt.value)}
                  className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                    timeframe === opt.value
                      ? 'bg-ink text-white'
                      : 'text-slate-muted hover:text-ink'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={refreshing}
              onClick={handleRefresh}
              className="px-3 py-1.5 rounded border border-hairline bg-white hover:bg-alabaster text-sm font-semibold text-ink disabled:opacity-50"
            >
              {refreshing ? 'กำลังโหลด...' : 'รีเฟรช'}
            </button>

            {confirmReset ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={resetting}
                  onClick={handleReset}
                  className="px-2.5 py-1.5 rounded bg-rose-700 text-white text-xs font-bold"
                >
                  {resetting ? '...' : 'ยืนยันล้างสถิติ'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1.5 rounded border border-hairline bg-white text-xs text-slate-muted"
                >
                  ยกเลิก
                </button>
              </div>
            ) : (
              hasAnyClicks && (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="px-2.5 py-1.5 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold"
                >
                  ล้างสถิติ
                </button>
              )
            )}
          </div>
        </div>

        {/* Analytics Source Tabs */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              setActiveTab('shopee');
              setShowRecent(false);
            }}
            className={`px-3.5 py-1.5 rounded text-sm font-semibold transition-colors flex items-center gap-2 ${
              activeTab === 'shopee'
                ? 'bg-shopee text-white'
                : 'bg-alabaster text-ink border border-hairline hover:bg-sand'
            }`}
          >
            <span>คลิกปุ่ม Shopee</span>
            <span
              className={`font-mono text-xs px-1.5 py-0.5 rounded ${
                activeTab === 'shopee' ? 'bg-white/20 text-white' : 'bg-white text-shopee'
              }`}
            >
              {shopeeKpi.total.toLocaleString()}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('google_follow');
              setShowRecent(false);
            }}
            className={`px-3.5 py-1.5 rounded text-sm font-semibold transition-colors flex items-center gap-2 ${
              activeTab === 'google_follow'
                ? 'bg-[#1A73E8] text-white'
                : 'bg-alabaster text-ink border border-hairline hover:bg-sand'
            }`}
          >
            <span>คลิกปุ่มติดตาม Google</span>
            <span
              className={`font-mono text-xs px-1.5 py-0.5 rounded ${
                activeTab === 'google_follow' ? 'bg-white/20 text-white' : 'bg-white text-[#1A73E8]'
              }`}
            >
              {googleKpi.total.toLocaleString()}
            </span>
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="mx-5 mt-4 px-3.5 py-2 rounded bg-[#DCFCE7] border border-[#BBF7D0] text-[#166534] text-sm font-semibold">
          {statusMsg}
        </div>
      )}

      <div className="p-5 space-y-6">
        {/* 4 KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div
            className={`p-3.5 rounded-lg border ${
              activeTab === 'shopee'
                ? 'border-shopee/30 bg-shopee/5'
                : 'border-[#1A73E8]/30 bg-[#1A73E8]/5'
            }`}
          >
            <div
              className={`font-mono text-xs font-bold uppercase ${
                activeTab === 'shopee' ? 'text-shopee' : 'text-[#1A73E8]'
              }`}
            >
              คลิกวันนี้
            </div>
            <div
              className={`text-2xl sm:text-3xl font-bold font-mono mt-1 ${
                activeTab === 'shopee' ? 'text-shopee' : 'text-[#1A73E8]'
              }`}
            >
              {activeKpi.today.toLocaleString()}
            </div>
            <div className="text-xs text-slate-muted mt-1">เวลาไทย ({formatShortDate(todayKey)})</div>
          </div>

          <div className="p-3.5 rounded-lg border border-hairline bg-alabaster/70">
            <div className="font-mono text-xs font-bold text-slate-muted uppercase">7 วันล่าสุด</div>
            <div className="text-2xl sm:text-3xl font-bold font-mono text-ink mt-1">
              {activeKpi.last7d.toLocaleString()}
            </div>
            <div className="text-xs text-slate-muted mt-1">
              {activeTab === 'shopee' ? 'ยอดคลิกปุ่ม Shopee' : 'ยอดกดปุ่มติดตาม Google'}
            </div>
          </div>

          <div className="p-3.5 rounded-lg border border-hairline bg-alabaster/70">
            <div className="font-mono text-xs font-bold text-slate-muted uppercase">30 วันล่าสุด</div>
            <div className="text-2xl sm:text-3xl font-bold font-mono text-ink mt-1">
              {activeKpi.last30d.toLocaleString()}
            </div>
            <div className="text-xs text-slate-muted mt-1">
              {activeTab === 'shopee' ? 'ยอดคลิกปุ่ม Shopee' : 'ยอดกดปุ่มติดตาม Google'}
            </div>
          </div>

          <div className="p-3.5 rounded-lg border border-hairline bg-alabaster/70">
            <div className="font-mono text-xs font-bold text-slate-muted uppercase">สะสมทั้งหมด</div>
            <div className="text-2xl sm:text-3xl font-bold font-mono text-ink mt-1">
              {activeKpi.total.toLocaleString()}
            </div>
            <div className="text-xs text-slate-muted mt-1">ตั้งแต่เริ่มเปิดนับ</div>
          </div>
        </div>

        {/* 14-Day Mini Trend Chart */}
        <div className="p-4 rounded-lg border border-hairline bg-alabaster/40">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h4 className="text-sm font-bold text-ink">
              กราฟจำนวนคลิกรายวัน — {activeTab === 'shopee' ? 'ปุ่ม Shopee' : 'ปุ่มติดตาม Google'} (14 วันล่าสุด)
            </h4>
            <span className="font-mono text-xs text-slate-muted">
              สูงสุด {Math.max(...chart14d.items.map((i) => i.count)).toLocaleString()} คลิก/วัน
            </span>
          </div>
          <div className="grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1.5 items-end h-24 pt-4">
            {chart14d.items.map((day) => {
              const heightPct =
                day.count > 0 ? Math.max(10, Math.round((day.count / chart14d.maxCount) * 100)) : 4;
              const isToday = day.dateKey === todayKey;
              const barColor =
                day.count === 0
                  ? 'bg-hairline/70'
                  : activeTab === 'shopee'
                  ? isToday
                    ? 'bg-shopee'
                    : 'bg-ink/80 group-hover:bg-shopee'
                  : isToday
                  ? 'bg-[#1A73E8]'
                  : 'bg-[#4285F4]/80 group-hover:bg-[#1A73E8]';

              return (
                <div
                  key={day.dateKey}
                  className="flex flex-col items-center justify-end h-full group relative"
                  title={`${day.dateKey}: ${day.count} คลิก`}
                >
                  {day.count > 0 && (
                    <span className="text-[10px] font-mono font-bold text-ink mb-0.5">
                      {day.count}
                    </span>
                  )}
                  <div
                    style={{ height: `${heightPct}%` }}
                    className={`w-full rounded-t transition-all ${barColor}`}
                  />
                  <span className="text-[10px] font-mono text-slate-muted mt-1 truncate max-w-full">
                    {day.label.split('/')[0]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* TAB 1 CONTENT: SHOPEE BREAKDOWNS */}
        {activeTab === 'shopee' && (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Top Products */}
              <div className="border border-hairline rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-ink">
                    Top สินค้าที่ถูกกดปุ่ม Shopee ({timeframeLabel})
                  </h4>
                  <span className="font-mono text-xs text-slate-muted">สูงสุด 10 รุ่น</span>
                </div>

                {topProducts.length === 0 ? (
                  <div className="py-6 text-center text-sm text-slate-muted">
                    ยังไม่มีข้อมูลการคลิกรายสินค้าในช่วงเวลานี้
                    <div className="text-xs mt-1">
                      ลองกดปุ่ม Shopee บนหน้าเว็บจริง แล้วกดปุ่ม &ldquo;รีเฟรช&rdquo; เพื่อทดสอบได้เลยครับ
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {topProducts.map((item, idx) => {
                      const pct = Math.max(8, Math.round((item.periodCount / maxProductClicks) * 100));
                      const displayName = item.product?.model_name || item.model_name || item.slug;
                      return (
                        <div key={item.slug} className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-sm">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-mono text-xs font-bold text-slate-muted w-5 shrink-0">
                                #{idx + 1}
                              </span>
                              {item.product ? (
                                <button
                                  type="button"
                                  onClick={() => onEditProduct(item.product!)}
                                  className="font-semibold text-ink hover:text-shopee truncate text-left"
                                  title={displayName}
                                >
                                  {displayName}
                                </button>
                              ) : (
                                <span className="font-semibold text-ink truncate" title={displayName}>
                                  {displayName}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-mono font-bold text-shopee">
                                {item.periodCount.toLocaleString()} คลิก
                              </span>
                              <Link
                                href={`/products/${item.slug}`}
                                target="_blank"
                                className="text-xs text-slate-muted hover:text-ink underline"
                              >
                                ดูหน้า
                              </Link>
                            </div>
                          </div>
                          <div className="h-1.5 bg-alabaster rounded-full overflow-hidden">
                            <div
                              style={{ width: `${pct}%` }}
                              className="h-full bg-shopee rounded-full"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Top Pages / Articles */}
              <div className="border border-hairline rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-ink">
                    Top หน้าเว็บ / บทความที่ส่งคลิก ({timeframeLabel})
                  </h4>
                  <span className="font-mono text-xs text-slate-muted">สูงสุด 10 หน้า</span>
                </div>

                {topShopeePages.length === 0 ? (
                  <div className="py-6 text-center text-sm text-slate-muted">
                    ยังไม่มีข้อมูลการคลิกแยกตามหน้าในช่วงเวลานี้
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {topShopeePages.map((item, idx) => {
                      const pct = Math.max(8, Math.round((item.periodCount / maxShopeePageClicks) * 100));
                      const info = formatPageLabel(item.path);
                      return (
                        <div key={item.path} className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-sm">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-mono text-xs font-bold text-slate-muted w-5 shrink-0">
                                #{idx + 1}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-alabaster border border-hairline text-[11px] font-semibold text-slate-muted shrink-0">
                                {info.badge}
                              </span>
                              <Link
                                href={item.path}
                                target="_blank"
                                className="font-semibold text-ink hover:text-shopee truncate"
                                title={`${info.title} (${item.path})`}
                              >
                                {info.title}
                              </Link>
                            </div>
                            <span className="font-mono font-bold text-ink shrink-0">
                              {item.periodCount.toLocaleString()} คลิก
                            </span>
                          </div>
                          <div className="h-1.5 bg-alabaster rounded-full overflow-hidden">
                            <div
                              style={{ width: `${pct}%` }}
                              className="h-full bg-ink/80 rounded-full"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Collapsible Shopee Recent Click Log */}
            {clickStats.recent.length > 0 && (
              <div className="border-t border-hairline pt-4">
                <button
                  type="button"
                  onClick={() => setShowRecent((prev) => !prev)}
                  className="text-sm font-semibold text-ink hover:text-shopee flex items-center gap-1.5"
                >
                  <span>{showRecent ? '▾' : '▸'}</span>
                  <span>
                    ประวัติคลิก Shopee ล่าสุด ({Math.min(15, clickStats.recent.length)} รายการล่าสุด)
                  </span>
                </button>

                {showRecent && (
                  <div className="mt-3 overflow-x-auto border border-hairline rounded-lg">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead className="bg-alabaster border-b border-hairline text-slate-muted font-semibold">
                        <tr>
                          <th className="px-3 py-2">เวลา (ไทย)</th>
                          <th className="px-3 py-2">หน้าที่คลิก</th>
                          <th className="px-3 py-2">สินค้าที่ตรงกัน</th>
                          <th className="px-3 py-2">ปุ่มที่กด</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-hairline">
                        {clickStats.recent.slice(0, 15).map((entry, idx) => {
                          const matchedProd = entry.product_slug
                            ? productBySlug.get(entry.product_slug)
                            : null;
                          return (
                            <tr key={`${entry.at}-${idx}`} className="hover:bg-alabaster/50">
                              <td className="px-3 py-2 font-mono whitespace-nowrap text-slate-muted">
                                {formatBangkokTime(entry.at)}
                              </td>
                              <td className="px-3 py-2 font-mono text-ink max-w-[200px] truncate">
                                <Link href={entry.page_path} target="_blank" className="hover:underline">
                                  {entry.page_path}
                                </Link>
                              </td>
                              <td className="px-3 py-2 text-ink max-w-[220px] truncate">
                                {matchedProd?.model_name || entry.model_name || entry.product_slug || '-'}
                              </td>
                              <td className="px-3 py-2 text-slate-muted max-w-[200px] truncate">
                                {entry.link_text || entry.link_url}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* TAB 2 CONTENT: GOOGLE FOLLOW BREAKDOWNS */}
        {activeTab === 'google_follow' && (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Breakdown by Button Position */}
              <div className="border border-hairline rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-ink">
                    แยกตามตำแหน่งปุ่มติดตาม Google (สะสม)
                  </h4>
                  <span className="font-mono text-xs text-slate-muted">Top / Mid / Bottom / Sidebar</span>
                </div>

                {googlePositions.length === 0 ? (
                  <div className="py-6 text-center text-sm text-slate-muted">
                    ยังไม่มีข้อมูลการคลิกปุ่มติดตาม Google
                    <div className="text-xs mt-1">
                      ลองกดปุ่ม &ldquo;ติดตามบน Google&rdquo; บนหน้าเว็บจริง แล้วกดปุ่ม &ldquo;รีเฟรช&rdquo; เพื่อทดสอบได้เลยครับ
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {googlePositions.map((item) => {
                      const pct = Math.max(8, Math.round((item.count / maxGooglePosClicks) * 100));
                      return (
                        <div key={item.position} className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-sm">
                            <span className="font-semibold text-ink">{item.label}</span>
                            <span className="font-mono font-bold text-[#1A73E8]">
                              {item.count.toLocaleString()} คลิก
                            </span>
                          </div>
                          <div className="h-1.5 bg-alabaster rounded-full overflow-hidden">
                            <div
                              style={{ width: `${pct}%` }}
                              className="h-full bg-[#1A73E8] rounded-full"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Top Pages driving Google Follow clicks */}
              <div className="border border-hairline rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-ink">
                    Top หน้าเว็บ / บทความที่คนกดติดตาม Google ({timeframeLabel})
                  </h4>
                  <span className="font-mono text-xs text-slate-muted">สูงสุด 10 หน้า</span>
                </div>

                {topGooglePages.length === 0 ? (
                  <div className="py-6 text-center text-sm text-slate-muted">
                    ยังไม่มีข้อมูลการคลิกปุ่มติดตาม Google ในช่วงเวลานี้
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {topGooglePages.map((item, idx) => {
                      const pct = Math.max(8, Math.round((item.periodCount / maxGooglePageClicks) * 100));
                      const info = formatPageLabel(item.path);
                      return (
                        <div key={item.path} className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-sm">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-mono text-xs font-bold text-slate-muted w-5 shrink-0">
                                #{idx + 1}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-alabaster border border-hairline text-[11px] font-semibold text-slate-muted shrink-0">
                                {info.badge}
                              </span>
                              <Link
                                href={item.path}
                                target="_blank"
                                className="font-semibold text-ink hover:text-[#1A73E8] truncate"
                                title={`${info.title} (${item.path})`}
                              >
                                {info.title}
                              </Link>
                            </div>
                            <span className="font-mono font-bold text-ink shrink-0">
                              {item.periodCount.toLocaleString()} คลิก
                            </span>
                          </div>
                          <div className="h-1.5 bg-alabaster rounded-full overflow-hidden">
                            <div
                              style={{ width: `${pct}%` }}
                              className="h-full bg-[#4285F4] rounded-full"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Collapsible Google Follow Recent Click Log */}
            {googleStats.recent.length > 0 && (
              <div className="border-t border-hairline pt-4">
                <button
                  type="button"
                  onClick={() => setShowRecent((prev) => !prev)}
                  className="text-sm font-semibold text-ink hover:text-[#1A73E8] flex items-center gap-1.5"
                >
                  <span>{showRecent ? '▾' : '▸'}</span>
                  <span>
                    ประวัติคลิกปุ่มติดตาม Google ล่าสุด ({Math.min(15, googleStats.recent.length)} รายการล่าสุด)
                  </span>
                </button>

                {showRecent && (
                  <div className="mt-3 overflow-x-auto border border-hairline rounded-lg">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead className="bg-alabaster border-b border-hairline text-slate-muted font-semibold">
                        <tr>
                          <th className="px-3 py-2">เวลา (ไทย)</th>
                          <th className="px-3 py-2">หน้าที่คลิก</th>
                          <th className="px-3 py-2">ตำแหน่งปุ่ม</th>
                          <th className="px-3 py-2">ข้อความปุ่ม</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-hairline">
                        {googleStats.recent.slice(0, 15).map((entry, idx) => (
                          <tr key={`${entry.at}-${idx}`} className="hover:bg-alabaster/50">
                            <td className="px-3 py-2 font-mono whitespace-nowrap text-slate-muted">
                              {formatBangkokTime(entry.at)}
                            </td>
                            <td className="px-3 py-2 font-mono text-ink max-w-[240px] truncate">
                              <Link href={entry.page_path} target="_blank" className="hover:underline">
                                {entry.page_path}
                              </Link>
                            </td>
                            <td className="px-3 py-2 text-ink whitespace-nowrap">
                              {POSITION_LABELS[entry.position] || entry.position}
                            </td>
                            <td className="px-3 py-2 text-slate-muted max-w-[220px] truncate">
                              {entry.link_text || '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            <p className="text-xs text-slate-muted bg-alabaster/80 border border-hairline rounded p-3">
              หมายเหตุ: ตัวเลขนี้คือจำนวนครั้งที่ผู้เข้าชมกดปุ่ม &ldquo;ติดตามบน Google&rdquo; บนเว็บของเราเพื่อเปิดหน้าต่างตั้งค่าของ Google (ฝั่ง Google ไม่ได้ส่งสถานะกลับมาว่าผู้ใช้กดบันทึกในหน้าต่างของ Google หรือไม่) • และระบบยังส่ง Event ชื่อ <code>click_google_follow</code> ไปยัง GA4 อัตโนมัติด้วย
            </p>
          </>
        )}
      </div>
    </section>
  );
}
