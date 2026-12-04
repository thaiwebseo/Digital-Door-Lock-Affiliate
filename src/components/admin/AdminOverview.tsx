'use client';

import React from 'react';
import { ProductWithBrand } from '@/types/database';
import { WikiWithMeta } from '@/lib/wikiArticles';
import { ShopeeClickStats } from '@/lib/shopeeClicks';
import { AdminDashboardStats, getMissingSpecReasons } from './adminTypes';
import { AdminShopeeClicksPanel } from './AdminShopeeClicksPanel';

interface AdminOverviewProps {
  stats: AdminDashboardStats;
  products: ProductWithBrand[];
  wikiArticles: WikiWithMeta[];
  shopeeClickStats: ShopeeClickStats;
  onOpenProducts: (preset?: {
    category?: 'all' | 'lock' | 'accessory';
    brandId?: string;
    onlyUnverified?: boolean;
  }) => void;
  onOpenNewProduct: () => void;
  onEditProduct: (product: ProductWithBrand) => void;
}

export function AdminOverview({
  stats,
  products,
  wikiArticles,
  shopeeClickStats,
  onOpenProducts,
  onOpenNewProduct,
  onEditProduct,
}: AdminOverviewProps) {
  return (
    <div className="space-y-6">
      {/* Header + Quick CTA */}
      <div className="bg-white border border-hairline rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-mono text-sm font-bold text-shopee uppercase tracking-widest block">
            OVERVIEW DASHBOARD
          </span>
          <h2 className="text-lg sm:text-xl font-bold text-ink mt-0.5">
            สรุปจำนวนสินค้าทั้งหมดในระบบ ({stats.total} รายการ)
          </h2>
          <p className="text-[15px] text-slate-muted mt-0.5">
            คลิกที่การ์ดสถิติหรือรายการด้านล่างเพื่อเข้าไปจัดการและแก้ไขสเปกสินค้าได้ทันที
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenProducts({ category: 'all', brandId: 'all', onlyUnverified: false })}
            className="bg-alabaster hover:bg-sand border border-hairline text-ink text-[15px] font-semibold px-3.5 py-2 rounded transition-colors"
          >
            ดูสินค้าทั้งหมด ({stats.total})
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

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onOpenProducts({ category: 'all', brandId: 'all', onlyUnverified: false })}
          className="text-left bg-white border border-hairline hover:border-ink rounded-lg p-4 transition-colors"
        >
          <div className="font-mono text-sm font-bold text-slate-muted uppercase tracking-wider">
            สินค้าทั้งหมดที่ลงไว้
          </div>
          <div className="text-3xl font-bold text-ink mt-1.5 font-mono">
            {stats.total} <span className="text-[15px] font-sans font-normal text-slate-muted">ชิ้น</span>
          </div>
          <div className="text-sm text-slate-muted mt-2">
            พร้อมขาย <strong className="text-[#166534]">{stats.inStockCount}</strong> • สินค้าหมด{' '}
            <strong className="text-rose-700">{stats.outOfStockCount}</strong>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenProducts({ category: 'lock', brandId: 'all', onlyUnverified: false })}
          className="text-left bg-white border border-hairline hover:border-ink rounded-lg p-4 transition-colors"
        >
          <div className="font-mono text-sm font-bold text-slate-muted uppercase tracking-wider">
            กลอนประตูดิจิทัล (LOCK)
          </div>
          <div className="text-3xl font-bold text-shopee mt-1.5 font-mono">
            {stats.lockCount}{' '}
            <span className="text-[15px] font-sans font-normal text-slate-muted">รุ่น</span>
          </div>
          <div className="text-sm text-slate-muted mt-2">
            ยอดขายสะสม <strong className="text-ink">{stats.totalSold.toLocaleString()}</strong> ชิ้น
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            onOpenProducts({ category: 'accessory', brandId: 'all', onlyUnverified: false })
          }
          className="text-left bg-white border border-hairline hover:border-ink rounded-lg p-4 transition-colors"
        >
          <div className="font-mono text-sm font-bold text-slate-muted uppercase tracking-wider">
            อุปกรณ์เสริม &amp; ตู้เซฟ
          </div>
          <div className="text-3xl font-bold text-ink mt-1.5 font-mono">
            {stats.accessoryCount}{' '}
            <span className="text-[15px] font-sans font-normal text-slate-muted">ชิ้น</span>
          </div>
          <div className="text-sm text-slate-muted mt-2">คีย์การ์ด / เกตเวย์ / ตู้เซฟดิจิตอล</div>
        </button>

        <button
          type="button"
          onClick={() => onOpenProducts({ category: 'all', brandId: 'all', onlyUnverified: true })}
          className="text-left bg-white border border-[#FDE68A] hover:border-[#D97706] bg-[#FFFBEB]/40 rounded-lg p-4 transition-colors"
        >
          <div className="font-mono text-sm font-bold text-[#92400E] uppercase tracking-wider">
            สถานะความครบถ้วนสเปก
          </div>
          <div className="text-3xl font-bold text-[#92400E] mt-1.5 font-mono">
            {stats.incompleteCount}{' '}
            <span className="text-[15px] font-sans font-normal text-slate-muted">รุ่นรอเติมสเปก</span>
          </div>
          <div className="text-sm text-slate-muted mt-2">
            สเปกครบแล้ว <strong className="text-[#166534]">{stats.completeCount}</strong> ชิ้น
          </div>
        </button>
      </div>

      {/* Shopee Affiliate Click Analytics Panel */}
      <AdminShopeeClicksPanel
        initialStats={shopeeClickStats}
        products={products}
        wikiArticles={wikiArticles}
        onEditProduct={onEditProduct}
      />

      {/* Breakdown Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Door Type Breakdown */}
        <div className="bg-white border border-hairline rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-ink">สรุปจำนวนกลอนแยกตามประเภทประตู</h3>
            <span className="font-mono text-sm text-slate-muted">1 รุ่นรองรับได้หลายประตู</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-[15px]">
            {stats.doorBreakdown.map((item) => (
              <div
                key={item.type}
                className="p-3 rounded border border-hairline bg-alabaster flex items-center justify-between"
              >
                <span className="text-ink font-medium">{item.label}</span>
                <span className="font-mono font-bold text-ink">{item.count} รุ่น</span>
              </div>
            ))}
          </div>
        </div>

        {/* Brand Breakdown */}
        <div className="bg-white border border-hairline rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-ink">สรุปจำนวนสินค้าแยกตามแบรนด์</h3>
            <span className="font-mono text-sm text-slate-muted">กดเพื่อกรองดูตามแบรนด์</span>
          </div>
          <div className="flex flex-wrap gap-2 text-[15px]">
            {stats.brandBreakdown.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() =>
                  onOpenProducts({ category: 'all', brandId: b.id, onlyUnverified: false })
                }
                className="px-3.5 py-2.5 rounded border border-hairline bg-alabaster hover:bg-sand hover:border-ink transition-colors flex items-center gap-2"
              >
                <span className="font-bold text-ink">{b.name}</span>
                <span className="font-mono text-sm px-2 py-0.5 rounded bg-white border border-hairline text-shopee font-bold">
                  {b.count} ชิ้น
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Models Needing Attention */}
      {stats.incompleteItems.length > 0 && (
        <div className="bg-white border border-hairline rounded-lg overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-hairline flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-ink">
                รายการที่สเปกยังไม่ครบ — แนะนำให้อัปเดตเพิ่ม ({stats.incompleteItems.length} รายการ)
              </h3>
              <p className="text-sm text-slate-muted mt-0.5">
                ตรวจเช็กรูปภาพ, ประเภทประตู, ความหนา, ระบบปลดล็อค และลบข้อความ &ldquo;รอเติมรายละเอียดสเปกเพิ่มเติม&rdquo; ออกเมื่อกรอกครบแล้ว
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onOpenProducts({ category: 'all', brandId: 'all', onlyUnverified: true })
              }
              className="text-[15px] font-semibold text-shopee hover:underline"
            >
              ดูทั้งหมดในรายการสินค้า &rarr;
            </button>
          </div>

          <div className="divide-y divide-hairline">
            {stats.incompleteItems.slice(0, 8).map((item) => {
              const missing = getMissingSpecReasons(item);
              return (
                <div
                  key={item.id}
                  className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-alabaster/70"
                >
                  <div className="min-w-0">
                    <div className="text-[15px] font-bold text-ink truncate">{item.model_name}</div>
                    <div className="font-mono text-sm text-slate-muted mt-0.5">
                      {item.slug} • ฿{item.price_min.toLocaleString()} •{' '}
                      <span className="text-[#92400E] font-bold">
                        {missing.join(' / ')}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onEditProduct(item)}
                    className="bg-shopee hover:bg-shopee-hover text-white text-sm font-semibold px-3 py-1.5 rounded transition-colors shrink-0"
                  >
                    แก้ไขด่วน
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
