'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { MOCK_PRODUCTS } from '@/data/mockProducts';
import { DOOR_TYPE_SHORT_LABELS, productMatchesDoorType } from '@/lib/doorLockLabels';
import { Brand, DoorTypeOption, ProductWithBrand } from '@/types/database';

type ProductCategoryFilter = 'all' | 'lock' | 'accessory';
type DoorCategory = 'all' | DoorTypeOption;
type BudgetTier = 'all' | 'under3k' | '3k_10k' | '10k_20k' | 'over20k';
type SortOption = 'popular' | 'price_asc' | 'price_desc' | 'features';

const INITIAL_VISIBLE = 9;
const LOAD_MORE_STEP = 9;

interface InteractiveDoorFinderProps {
  products?: ProductWithBrand[];
  brands?: Brand[];
}

const DOOR_OPTIONS: { id: DoorCategory; label: string; sub: string }[] = [
  { id: 'all', label: 'ทุกประเภทประตู', sub: 'รวมทุกรุ่นแนะนำ' },
  { id: 'wooden', label: 'บานเปิด (ไม้/UPVC)', sub: 'ความหนา ≥ 35 มม.' },
  { id: 'sliding', label: 'บานเลื่อน (ทั้งหมด)', sub: 'ลิ้นล็อคเขี้ยวเกี่ยว' },
  { id: 'sliding_double', label: 'บานเลื่อนคู่ (ชนกลาง)', sub: '2 บานเลื่อนชนกลาง' },
  { id: 'sliding_single', label: 'บานเลื่อนเดี่ยว (ชนริม)', sub: '1 บานเลื่อนชนวงกบ' },
  { id: 'swing', label: 'ประตูบานสวิง', sub: 'กรอบอะลูมิเนียม/ไม้' },
  { id: 'glass', label: 'ประตูกระจกเปลือย', sub: 'ระบบหนีบ ไม่เจาะ' },
  { id: 'outdoor', label: 'ประตูรั้วภายนอก', sub: 'กันแดดกันฝน IP65' },
];

const BUDGET_OPTIONS: { id: BudgetTier; label: string }[] = [
  { id: 'all', label: 'ทุกช่วงราคา' },
  { id: 'under3k', label: 'ไม่เกิน ฿3,000' },
  { id: '3k_10k', label: '฿3,000 – ฿10,000' },
  { id: '10k_20k', label: '฿10,000 – ฿20,000' },
  { id: 'over20k', label: '฿20,000 ขึ้นไป' },
];

export function InteractiveDoorFinder({
  products = MOCK_PRODUCTS,
  brands = [],
}: InteractiveDoorFinderProps) {
  const [selectedCategory, setSelectedCategory] = useState<ProductCategoryFilter>('lock');
  const [selectedBrandId, setSelectedBrandId] = useState<string>('all');
  const [selectedDoor, setSelectedDoor] = useState<DoorCategory>('all');
  const [selectedBudget, setSelectedBudget] = useState<BudgetTier>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortOption>('popular');

  // Quick feature toggles (for locks / all)
  const [needFaceScan, setNeedFaceScan] = useState(false);
  const [needWaterproof, setNeedWaterproof] = useState(false);
  const [needAppControl, setNeedAppControl] = useState(false);
  const [needShopeeInstall, setNeedShopeeInstall] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);

  // Derive brands list (use passed brands or fallback from products)
  const availableBrands = useMemo(() => {
    const map = new Map<string, { id: string; name: string; slug: string }>();
    for (const b of brands) {
      map.set(b.id, { id: b.id, name: b.name, slug: b.slug });
    }
    for (const p of products) {
      if (p.brand && !map.has(p.brand.id)) {
        map.set(p.brand.id, {
          id: p.brand.id,
          name: p.brand.name,
          slug: p.brand.slug,
        });
      }
    }
    return Array.from(map.values());
  }, [brands, products]);

  // Counts per category (respecting current brand + search)
  const categoryCounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let lock = 0;
    let accessory = 0;
    for (const p of products) {
      if (selectedBrandId !== 'all' && p.brand_id !== selectedBrandId) continue;
      if (q) {
        const hay = `${p.model_name} ${p.brand?.name || ''} ${p.promo_badge || ''} ${(p.pros || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      if (p.product_category === 'accessory') accessory++;
      else lock++;
    }
    return { all: lock + accessory, lock, accessory };
  }, [products, selectedBrandId, searchQuery]);

  // Counts per brand (respecting current category)
  const brandCounts = useMemo(() => {
    const counts = new Map<string, number>();
    let total = 0;
    for (const p of products) {
      if (selectedCategory !== 'all' && p.product_category !== selectedCategory) continue;
      total++;
      counts.set(p.brand_id, (counts.get(p.brand_id) || 0) + 1);
    }
    return { total, counts };
  }, [products, selectedCategory]);

  // Counts per door type (for locks matching current brand)
  const doorCounts = useMemo(() => {
    const baseLocks = products.filter((p) => {
      if (p.product_category === 'accessory') return false;
      if (selectedBrandId !== 'all' && p.brand_id !== selectedBrandId) return false;
      return true;
    });
    const map: Record<DoorCategory, number> = {
      all: baseLocks.length,
      wooden: 0,
      sliding: 0,
      sliding_double: 0,
      sliding_single: 0,
      swing: 0,
      glass: 0,
      outdoor: 0,
    };
    for (const p of baseLocks) {
      for (const opt of DOOR_OPTIONS) {
        if (opt.id !== 'all' && productMatchesDoorType(p.door_types, opt.id)) {
          map[opt.id]++;
        }
      }
    }
    return map;
  }, [products, selectedBrandId]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matched = products.filter((product) => {
      const isAccessory = product.product_category === 'accessory';

      // 1. Category
      if (selectedCategory !== 'all' && product.product_category !== selectedCategory) {
        return false;
      }

      // 2. Brand
      if (selectedBrandId !== 'all' && product.brand_id !== selectedBrandId) {
        return false;
      }

      // 3. Search text
      if (q) {
        const hay = `${product.model_name} ${product.slug} ${product.brand?.name || ''} ${product.promo_badge || ''} ${(product.pros || []).join(' ')} ${product.battery_type || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      // 4. Door type (only applies when not viewing accessories-only)
      if (selectedCategory !== 'accessory' && selectedDoor !== 'all') {
        if (isAccessory || !productMatchesDoorType(product.door_types, selectedDoor)) {
          return false;
        }
      }

      // 5. Budget
      if (selectedBudget === 'under3k' && product.price_min > 3000) return false;
      if (selectedBudget === '3k_10k' && (product.price_min <= 3000 || product.price_min > 10000)) {
        return false;
      }
      if (
        selectedBudget === '10k_20k' &&
        (product.price_min <= 10000 || product.price_min > 20000)
      ) {
        return false;
      }
      if (selectedBudget === 'over20k' && product.price_min <= 20000) return false;

      // 6. Feature toggles (applicable to locks / all)
      if (selectedCategory !== 'accessory') {
        if (
          needFaceScan &&
          !product.unlock_methods?.includes('3d_face') &&
          !product.unlock_methods?.includes('palm_vein')
        ) {
          return false;
        }
        if (needWaterproof && !product.door_types?.includes('outdoor')) {
          return false;
        }
        if (
          needAppControl &&
          !product.unlock_methods?.includes('app') &&
          !product.unlock_methods?.includes('wifi_gateway')
        ) {
          return false;
        }
        if (needShopeeInstall && !product.has_shopee_install) {
          return false;
        }
      }

      return true;
    });

    // 7. Sort
    const sorted = [...matched];
    if (sortBy === 'price_asc') {
      sorted.sort((a, b) => a.price_min - b.price_min);
    } else if (sortBy === 'price_desc') {
      sorted.sort((a, b) => b.price_min - a.price_min);
    } else if (sortBy === 'features') {
      sorted.sort((a, b) => (b.unlock_methods?.length || 0) - (a.unlock_methods?.length || 0));
    } else {
      sorted.sort((a, b) => (b.sold_count || 0) - (a.sold_count || 0));
    }

    return sorted;
  }, [
    products,
    selectedCategory,
    selectedBrandId,
    searchQuery,
    selectedDoor,
    selectedBudget,
    needFaceScan,
    needWaterproof,
    needAppControl,
    needShopeeInstall,
    sortBy,
  ]);

  const handleCategoryChange = (cat: ProductCategoryFilter) => {
    setSelectedCategory(cat);
    setVisibleCount(INITIAL_VISIBLE);
    if (cat === 'accessory') {
      setSelectedDoor('all');
      setNeedFaceScan(false);
      setNeedWaterproof(false);
      setNeedAppControl(false);
      setNeedShopeeInstall(false);
    }
  };

  const resetAllFilters = () => {
    setSelectedCategory('lock');
    setSelectedBrandId('all');
    setSelectedDoor('all');
    setSelectedBudget('all');
    setSearchQuery('');
    setSortBy('popular');
    setNeedFaceScan(false);
    setNeedWaterproof(false);
    setNeedAppControl(false);
    setNeedShopeeInstall(false);
    setVisibleCount(INITIAL_VISIBLE);
  };

  const hasActiveFilters =
    selectedCategory !== 'lock' ||
    selectedBrandId !== 'all' ||
    selectedDoor !== 'all' ||
    selectedBudget !== 'all' ||
    Boolean(searchQuery.trim()) ||
    needFaceScan ||
    needWaterproof ||
    needAppControl ||
    needShopeeInstall;

  const extraMobileFilterCount =
    (selectedBrandId !== 'all' ? 1 : 0) +
    (selectedBudget !== 'all' ? 1 : 0) +
    (needFaceScan ? 1 : 0) +
    (needWaterproof ? 1 : 0) +
    (needAppControl ? 1 : 0) +
    (needShopeeInstall ? 1 : 0);

  const selectedBrandName = useMemo(
    () => availableBrands.find((b) => b.id === selectedBrandId)?.name || '',
    [availableBrands, selectedBrandId]
  );

  const visibleProducts = filteredProducts.slice(0, visibleCount);
  const remainingCount = Math.max(0, filteredProducts.length - visibleProducts.length);

  return (
    <section
      id="finder"
      className="bg-white border border-hairline rounded-lg p-3.5 sm:p-8"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 pb-4 sm:pb-6 border-b border-hairline">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs sm:text-[15px] font-semibold text-shopee uppercase tracking-wider mb-1">
            <span className="w-1.5 h-1.5 rounded-full bg-shopee" />
            <span>INTERACTIVE PRODUCT FINDER</span>
          </span>
          <h2 className="text-xl sm:text-3xl font-bold text-ink tracking-tight leading-snug">
            ค้นหากลอนประตูดิจิตอล &amp; อุปกรณ์เสริมที่ตรงรุ่นบ้านคุณ
          </h2>
          <p className="text-sm sm:text-base text-slate-muted mt-1">
            กรองได้ครบทั้งหมวดสินค้า แบรนด์ ประเภทบานประตู งบประมาณ และฟีเจอร์ปลดล็อคสำคัญ
          </p>
        </div>

        <Link
          href="/wiki/door-measurement-guide"
          className="text-sm sm:text-base font-semibold text-ink hover:text-shopee transition-colors whitespace-nowrap"
        >
          คู่มือ 4 จุดวัดขนาดก่อนซื้อ &rarr;
        </Link>
      </div>

      {/* Upgraded Mobile-First Filter Control Panel */}
      <div className="bg-alabaster border border-hairline rounded-xl p-3 sm:p-5 my-4 sm:my-6 space-y-3.5 sm:space-y-5">
        {/* Row 1: Category Segmented Control + Search + Sort (+ Mobile Filter Toggle) */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3">
          {/* Category Segmented Tabs: Neat 3-column 1-row bar on mobile, inline pills on sm+ */}
          <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 bg-white border border-hairline p-1 rounded-lg w-full sm:w-auto">
            {(
              [
                {
                  id: 'lock',
                  label: 'กลอนประตูดิจิตอล',
                  mobileLabel: 'กลอนประตู',
                  count: categoryCounts.lock,
                },
                {
                  id: 'accessory',
                  label: 'อุปกรณ์เสริม / ตู้เซฟ',
                  mobileLabel: 'อุปกรณ์เสริม',
                  count: categoryCounts.accessory,
                },
                {
                  id: 'all',
                  label: 'ทั้งหมด',
                  mobileLabel: 'ทั้งหมด',
                  count: categoryCounts.all,
                },
              ] as const
            ).map((tab) => {
              const active = selectedCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleCategoryChange(tab.id)}
                  className={`px-2 sm:px-3.5 py-2 rounded-md text-xs sm:text-[15px] font-semibold transition-all flex items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap ${
                    active
                      ? 'bg-ink text-white shadow-sm'
                      : 'text-slate-muted hover:text-ink hover:bg-alabaster'
                  }`}
                >
                  <span className="sm:hidden">{tab.mobileLabel}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                  <span
                    className={`font-mono text-[11px] sm:text-xs px-1.5 py-0.5 rounded ${
                      active ? 'bg-white/20 text-white' : 'bg-sand text-ink'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search & Sort + Mobile Filter Trigger */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-2.5 flex-1 lg:max-w-lg">
            <div className="relative flex-1">
              <svg
                className="w-4 h-4 text-slate-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z"
                />
              </svg>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setVisibleCount(INITIAL_VISIBLE);
                }}
                placeholder="ค้นหารุ่น เช่น CL-X1, 623, สแกนหน้า..."
                className="w-full pl-9 pr-8 py-2 text-sm sm:text-[15px] bg-white border border-hairline rounded-lg text-ink placeholder:text-slate-muted/80 focus:outline-none focus:border-ink"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="ล้างคำค้นหา"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-muted hover:text-ink font-bold text-base"
                >
                  ×
                </button>
              )}
            </div>

            {/* Mobile: Sort + Filter Toggle side by side on 1 neat row */}
            <div className="grid grid-cols-2 sm:flex items-center gap-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="เรียงลำดับสินค้า"
                className="w-full sm:w-auto px-2.5 sm:px-3 py-2 text-xs sm:text-[15px] font-semibold bg-white border border-hairline rounded-lg text-ink focus:outline-none focus:border-ink"
              >
                <option value="popular">เรียง: ยอดนิยม</option>
                <option value="price_asc">ราคา: ต่ำ → สูง</option>
                <option value="price_desc">ราคา: สูง → ต่ำ</option>
                <option value="features">ฟังก์ชันเยอะสุด</option>
              </select>

              <button
                type="button"
                onClick={() => setMobileFiltersOpen((v) => !v)}
                aria-expanded={mobileFiltersOpen}
                className={`sm:hidden flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                  mobileFiltersOpen || extraMobileFilterCount > 0
                    ? 'bg-shopee text-white border-shopee'
                    : 'bg-white text-ink border-hairline'
                }`}
              >
                <svg
                  className="w-3.5 h-3.5 stroke-current shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 4h18M6 12h12M10 20h4"
                  />
                </svg>
                <span>{mobileFiltersOpen ? 'ซ่อนตัวกรอง' : 'ตัวกรองเพิ่ม'}</span>
                {extraMobileFilterCount > 0 && (
                  <span className="font-mono text-[11px] bg-white/25 text-white px-1.5 rounded-full">
                    {extraMobileFilterCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Row 2: Door Type — Smooth horizontal swipe pills on mobile, rich 4-col grid on sm+ */}
        {selectedCategory !== 'accessory' && (
          <div className="pt-3 sm:pt-4 border-t border-hairline">
            <div className="flex items-center justify-between mb-2 sm:mb-2.5">
              <span className="text-xs sm:text-sm font-bold text-ink uppercase tracking-wide">
                ประเภทบานประตูที่ต้องการติดตั้ง:
              </span>
              <span className="sm:hidden text-[11px] text-slate-muted">เลื่อนดูเพิ่ม &rarr;</span>
              {selectedDoor !== 'all' && (
                <button
                  type="button"
                  onClick={() => setSelectedDoor('all')}
                  className="hidden sm:inline text-xs font-semibold text-shopee hover:underline"
                >
                  แสดงทุกประเภทประตู
                </button>
              )}
            </div>

            {/* Mobile Horizontal Swipeable Door Chips (zero awkward mid-word wrapping!) */}
            <div className="flex sm:hidden items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 -mx-1 px-1">
              {DOOR_OPTIONS.map((opt) => {
                const isSelected = selectedDoor === opt.id;
                const count = doorCounts[opt.id] ?? 0;
                const isEmpty = opt.id !== 'all' && count === 0;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setSelectedDoor(opt.id);
                      setVisibleCount(INITIAL_VISIBLE);
                    }}
                    className={`shrink-0 px-3 py-2 rounded-full text-xs font-semibold border transition-all flex items-center gap-1.5 whitespace-nowrap ${
                      isSelected
                        ? 'bg-ink text-white border-ink shadow-sm'
                        : isEmpty
                          ? 'bg-white/60 text-slate-muted border-hairline/70'
                          : 'bg-white text-ink border-hairline'
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span
                      className={`font-mono text-[11px] px-1.5 py-0.5 rounded-full ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-alabaster text-slate-muted'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Desktop/Tablet 4-Column Architectural Door Cards */}
            <div className="hidden sm:grid sm:grid-cols-4 gap-2">
              {DOOR_OPTIONS.map((opt) => {
                const isSelected = selectedDoor === opt.id;
                const count = doorCounts[opt.id] ?? 0;
                const isEmpty = opt.id !== 'all' && count === 0;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setSelectedDoor(opt.id);
                      setVisibleCount(INITIAL_VISIBLE);
                    }}
                    className={`text-left p-3 rounded-md border transition-all ${
                      isSelected
                        ? 'border-ink bg-ink text-white shadow-sm'
                        : isEmpty
                          ? 'border-hairline/70 bg-white/50 text-slate-muted hover:border-hairline'
                          : 'border-hairline bg-white text-ink hover:border-ink'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[15px] font-semibold leading-snug">
                        {opt.label}
                      </span>
                      <span
                        className={`font-mono text-xs px-1.5 py-0.5 rounded shrink-0 ${
                          isSelected
                            ? 'bg-white/20 text-white'
                            : 'bg-alabaster text-slate-muted'
                        }`}
                      >
                        {count}
                      </span>
                    </div>
                    <span
                      className={`block text-xs mt-0.5 truncate ${
                        isSelected ? 'text-white/75' : 'text-slate-muted'
                      }`}
                    >
                      {opt.sub}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Active Extra Filter Chips Strip on Mobile (when extra drawer is collapsed) */}
        {!mobileFiltersOpen && extraMobileFilterCount > 0 && (
          <div className="flex sm:hidden flex-wrap items-center gap-1.5 pt-2 border-t border-hairline">
            {selectedBrandId !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedBrandId('all')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-shopee/10 border border-shopee/30 text-shopee text-xs font-semibold"
              >
                <span>{selectedBrandName}</span>
                <span>×</span>
              </button>
            )}
            {selectedBudget !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedBudget('all')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-ink text-white text-xs font-semibold"
              >
                <span>{BUDGET_OPTIONS.find((b) => b.id === selectedBudget)?.label}</span>
                <span>×</span>
              </button>
            )}
            {needFaceScan && (
              <button
                type="button"
                onClick={() => setNeedFaceScan(false)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#DCFCE7] border border-[#16A34A] text-[#166534] text-xs font-semibold"
              >
                <span>สแกนใบหน้า</span>
                <span>×</span>
              </button>
            )}
            {needWaterproof && (
              <button
                type="button"
                onClick={() => setNeedWaterproof(false)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#DCFCE7] border border-[#16A34A] text-[#166534] text-xs font-semibold"
              >
                <span>กันน้ำ</span>
                <span>×</span>
              </button>
            )}
            {needAppControl && (
              <button
                type="button"
                onClick={() => setNeedAppControl(false)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#DCFCE7] border border-[#16A34A] text-[#166534] text-xs font-semibold"
              >
                <span>แอปมือถือ</span>
                <span>×</span>
              </button>
            )}
            {needShopeeInstall && (
              <button
                type="button"
                onClick={() => setNeedShopeeInstall(false)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#DCFCE7] border border-[#16A34A] text-[#166534] text-xs font-semibold"
              >
                <span>มีช่างติดตั้ง</span>
                <span>×</span>
              </button>
            )}
          </div>
        )}

        {/* Collapsible Extra Filters on Mobile (Always Open on Desktop sm+) */}
        <div
          className={`${
            mobileFiltersOpen ? 'block' : 'hidden'
          } sm:block space-y-4 pt-3 sm:pt-4 border-t border-hairline`}
        >
          {/* Brand Filter: Horizontal swipe rail on mobile, wrap on desktop */}
          {availableBrands.length > 0 && (
            <div className="space-y-2 sm:space-y-0 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
              <span className="block sm:inline text-xs sm:text-sm font-bold text-ink uppercase tracking-wide sm:mr-1">
                แบรนด์:
              </span>
              <div className="flex sm:contents items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 -mx-1 px-1 sm:mx-0 sm:px-0">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBrandId('all');
                    setVisibleCount(INITIAL_VISIBLE);
                  }}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-xs sm:text-sm font-semibold border transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                    selectedBrandId === 'all'
                      ? 'bg-shopee text-white border-shopee'
                      : 'bg-white text-ink border-hairline hover:border-ink'
                  }`}
                >
                  <span>ทุกแบรนด์</span>
                  <span
                    className={`font-mono text-[11px] sm:text-xs ${
                      selectedBrandId === 'all' ? 'text-white/90' : 'text-slate-muted'
                    }`}
                  >
                    ({brandCounts.total})
                  </span>
                </button>

                {availableBrands.map((brand) => {
                  const count = brandCounts.counts.get(brand.id) || 0;
                  const active = selectedBrandId === brand.id;
                  return (
                    <button
                      key={brand.id}
                      type="button"
                      onClick={() => {
                        setSelectedBrandId(brand.id);
                        setVisibleCount(INITIAL_VISIBLE);
                      }}
                      className={`shrink-0 px-3 py-1.5 rounded-full text-xs sm:text-sm font-semibold border transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                        active
                          ? 'bg-shopee text-white border-shopee'
                          : 'bg-white text-ink border-hairline hover:border-ink'
                      }`}
                    >
                      <span>{brand.name}</span>
                      <span
                        className={`font-mono text-[11px] sm:text-xs ${
                          active ? 'text-white/90' : 'text-slate-muted'
                        }`}
                      >
                        ({count})
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Budget: Clean 2-col uniform grid on mobile, inline wrap on sm+ */}
          <div className="space-y-2 sm:space-y-0 sm:flex sm:flex-wrap sm:items-center sm:gap-1.5 pt-3 border-t border-hairline">
            <span className="block sm:inline text-xs sm:text-sm font-bold text-ink uppercase tracking-wide sm:mr-1">
              งบประมาณ:
            </span>
            <div className="grid grid-cols-2 sm:contents gap-1.5">
              {BUDGET_OPTIONS.map((tier, idx) => {
                const active = selectedBudget === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => {
                      setSelectedBudget(tier.id);
                      setVisibleCount(INITIAL_VISIBLE);
                    }}
                    className={`px-2.5 sm:px-3 py-2 sm:py-1.5 rounded-lg sm:rounded text-xs sm:text-sm font-semibold border transition-colors text-center ${
                      idx === 0 ? 'col-span-2 sm:col-span-1' : ''
                    } ${
                      active
                        ? 'bg-ink text-white border-ink'
                        : 'bg-white text-ink border-hairline hover:border-ink'
                    }`}
                  >
                    {tier.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Feature Toggles: Clean 2-col grid on mobile, inline pills on sm+ */}
          {selectedCategory !== 'accessory' && (
            <div className="space-y-2 sm:space-y-0 sm:flex sm:flex-wrap sm:items-center sm:gap-2 pt-3 border-t border-hairline">
              <span className="block sm:inline text-xs sm:text-sm font-bold text-ink uppercase tracking-wide sm:mr-1">
                ฟีเจอร์เด่น:
              </span>
              <div className="grid grid-cols-2 sm:contents gap-1.5">
                {[
                  {
                    active: needFaceScan,
                    toggle: () => {
                      setNeedFaceScan((v) => !v);
                      setVisibleCount(INITIAL_VISIBLE);
                    },
                    label: 'สแกนใบหน้า / ฝ่ามือ',
                  },
                  {
                    active: needWaterproof,
                    toggle: () => {
                      setNeedWaterproof((v) => !v);
                      setVisibleCount(INITIAL_VISIBLE);
                    },
                    label: 'กันน้ำ / ภายนอก',
                  },
                  {
                    active: needAppControl,
                    toggle: () => {
                      setNeedAppControl((v) => !v);
                      setVisibleCount(INITIAL_VISIBLE);
                    },
                    label: 'แอปมือถือ (Tuya/TTLock)',
                  },
                  {
                    active: needShopeeInstall,
                    toggle: () => {
                      setNeedShopeeInstall((v) => !v);
                      setVisibleCount(INITIAL_VISIBLE);
                    },
                    label: 'มีช่างติดตั้ง Shopee',
                  },
                ].map((feat) => (
                  <button
                    key={feat.label}
                    type="button"
                    onClick={feat.toggle}
                    className={`px-2.5 sm:px-3 py-2 sm:py-1.5 rounded-lg sm:rounded-full text-xs sm:text-sm font-semibold border transition-colors flex items-center justify-center gap-1 ${
                      feat.active
                        ? 'bg-[#DCFCE7] border-[#16A34A] text-[#166534]'
                        : 'bg-white border-hairline text-slate-muted hover:text-ink hover:border-ink'
                    }`}
                  >
                    <span>{feat.active ? '✓' : '+'}</span>
                    <span className="truncate">{feat.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Mobile Apply / Close Drawer Button */}
          <div className="sm:hidden pt-2.5 flex items-center justify-between gap-2 border-t border-hairline">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-3 py-2 rounded-lg border border-hairline bg-white text-xs font-semibold text-slate-muted"
              >
                ล้างตัวกรอง
              </button>
            ) : (
              <span className="text-xs text-slate-muted">
                พบ {filteredProducts.length} รายการ
              </span>
            )}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="flex-1 py-2 px-4 rounded-lg bg-ink text-white text-xs font-bold text-center"
            >
              ดูผลลัพธ์ ({filteredProducts.length} รุ่น)
            </button>
          </div>
        </div>
      </div>

      {/* Results Counter & Active Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[15px] text-slate-muted mb-5">
        <div className="flex flex-wrap items-center gap-2">
          <span>
            พบ <strong className="font-mono text-ink text-base">{filteredProducts.length}</strong>{' '}
            {selectedCategory === 'accessory' ? 'รายการอุปกรณ์เสริม' : 'รายการที่ตรงกับเงื่อนไข'}
          </span>
          {selectedBrandId !== 'all' && (
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-sand text-ink border border-hairline">
              แบรนด์: {availableBrands.find((b) => b.id === selectedBrandId)?.name}
            </span>
          )}
          {selectedDoor !== 'all' && (
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-sand text-ink border border-hairline">
              ประตู: {DOOR_TYPE_SHORT_LABELS[selectedDoor]}
            </span>
          )}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetAllFilters}
            className="text-sm text-shopee hover:underline font-semibold"
          >
            ล้างตัวกรองทั้งหมด
          </button>
        )}
      </div>

      {/* 3-Column Product Grid */}
      {visibleProducts.length > 0 ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleProducts.map((product) => {
              const isAccessory = product.product_category === 'accessory';
              return (
                <article
                  key={product.id}
                  className="bg-white border border-hairline rounded-lg p-5 flex flex-col justify-between hover:border-ink transition-colors group"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3 min-h-[26px]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {isAccessory && (
                          <span className="text-xs font-bold px-2 py-0.5 rounded bg-ink text-white">
                            อุปกรณ์เสริม
                          </span>
                        )}
                        {product.promo_badge ? (
                          <span className="text-xs sm:text-sm font-medium px-2 py-0.5 rounded bg-sand border border-hairline text-ink">
                            {product.promo_badge}
                          </span>
                        ) : null}
                      </div>
                      {product.has_shopee_install && !isAccessory && (
                        <span className="font-mono text-xs sm:text-sm font-semibold text-[#166534] shrink-0">
                          ● มีช่างติดตั้ง
                        </span>
                      )}
                    </div>

                    <Link
                      href={`/products/${product.slug}`}
                      className="relative block aspect-square bg-alabaster border border-hairline rounded overflow-hidden mb-4"
                    >
                      {product.image_url ? (
                        <Image
                          src={product.image_url}
                          alt={product.model_name}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-200"
                          sizes="(max-width: 768px) 100vw, 320px"
                        />
                      ) : (
                        <span className="text-slate-muted text-[15px]">ไม่มีรูป</span>
                      )}
                    </Link>

                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs sm:text-sm font-semibold text-slate-muted uppercase tracking-wider truncate">
                        {product.brand?.name}
                      </span>
                      {(product.sold_count || 0) > 0 && (
                        <span className="font-mono text-xs text-slate-muted shrink-0">
                          ขาย {(product.sold_count || 0).toLocaleString()}+
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-ink mt-0.5 mb-3 line-clamp-2 min-h-[44px]">
                      <Link
                        href={`/products/${product.slug}`}
                        className="hover:text-shopee transition-colors"
                      >
                        {product.model_name}
                      </Link>
                    </h3>

                    {isAccessory ? (
                      <div className="p-2.5 bg-alabaster border border-hairline rounded text-sm mb-4 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-muted">หมวดหมู่</span>
                          <span className="font-semibold text-ink">อุปกรณ์เสริม / ตู้เซฟ</span>
                        </div>
                        <div className="text-xs text-slate-muted truncate">
                          {product.battery_type || 'อุปกรณ์เสริมแท้จากร้านทางการ'}
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2 p-2.5 bg-alabaster border border-hairline rounded text-[15px] mb-4">
                        <div>
                          <span className="text-slate-muted block text-xs sm:text-sm">
                            ความหนาประตู
                          </span>
                          <span className="font-mono font-semibold text-ink">
                            ≥ {product.min_door_thickness_mm} มม.
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-muted block text-xs sm:text-sm">
                            ขอบบังใบขั้นต่ำ
                          </span>
                          <span className="font-mono font-semibold text-ink">
                            {product.min_stile_width_mm > 0
                              ? `≥ ${product.min_stile_width_mm} มม.`
                              : 'ไม่ต้องเจาะ'}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-hairline">
                    <div>
                      <span className="text-xs sm:text-sm text-slate-muted block">
                        ราคาเริ่มต้น
                      </span>
                      <span className="font-mono text-lg font-bold text-shopee">
                        ฿{product.price_min.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Link
                        href={`/products/${product.slug}`}
                        className="border border-hairline hover:border-ink text-ink text-sm font-semibold px-2.5 py-2 rounded transition-colors"
                      >
                        สเปก
                      </Link>
                      <a
                        href={product.shopee_aff_url}
                        target="_blank"
                        rel="sponsored nofollow noopener"
                        className="bg-ink hover:bg-shopee text-white text-sm font-semibold px-3 py-2 rounded transition-colors"
                      >
                        Shopee &rarr;
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Load More / Show All Pagination */}
          {remainingCount > 0 && (
            <div className="mt-7 pt-5 border-t border-hairline flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + LOAD_MORE_STEP)}
                className="px-5 py-2.5 rounded-md bg-ink hover:bg-shopee text-white text-[15px] font-semibold transition-colors"
              >
                ดูเพิ่มเติมอีก {Math.min(LOAD_MORE_STEP, remainingCount)} รายการ (เหลือ {remainingCount})
              </button>
              {remainingCount > LOAD_MORE_STEP && (
                <button
                  type="button"
                  onClick={() => setVisibleCount(filteredProducts.length)}
                  className="px-4 py-2.5 rounded-md border border-hairline bg-alabaster hover:bg-sand text-ink text-[15px] font-semibold transition-colors"
                >
                  แสดงทั้งหมด ({filteredProducts.length})
                </button>
              )}
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-12 bg-alabaster border border-dashed border-hairline rounded-lg">
          <p className="text-base font-semibold text-ink mb-2">
            ไม่พบรุ่นที่ตรงกับเงื่อนไขที่เลือก
          </p>
          <p className="text-sm text-slate-muted mb-4">
            ลองเปลี่ยนแบรนด์ ช่วงราคา หรือกดล้างตัวกรองเพื่อดูสินค้าทั้งหมด
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="px-4 py-2 rounded bg-ink hover:bg-shopee text-white text-sm font-semibold transition-colors"
          >
            รีเซ็ตตัวกรองทั้งหมด
          </button>
        </div>
      )}
    </section>
  );
}
