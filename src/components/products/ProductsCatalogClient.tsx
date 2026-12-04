'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Brand,
  DoorTypeOption,
  LockStyleOption,
  ProductWithBrand,
  UnlockMethodOption,
} from '@/types/database';
import {
  DOOR_TYPE_SHORT_LABELS,
  UNLOCK_METHOD_LABELS,
  productMatchesDoorType,
} from '@/lib/doorLockLabels';
import { ALL_DOOR_TYPES, ALL_UNLOCK_METHODS } from '@/components/admin/adminTypes';

type CategoryFilter = 'all' | 'lock' | 'accessory';
type SortOption = 'popular' | 'price_asc' | 'price_desc' | 'features' | 'name_asc';
type ViewMode = 'grid' | 'list';

const LOCK_STYLE_OPTIONS: { value: LockStyleOption; label: string }[] = [
  { value: 'push_pull', label: 'Push-Pull (มือจับยาว / สแกนหน้า)' },
  { value: 'lever_handle', label: 'Lever Handle (ก้านโยกมาตรฐาน)' },
  { value: 'sliding_narrow', label: 'Sliding Narrow (บานเลื่อน / กรอบแคบ)' },
  { value: 'knob_replacement', label: 'Knob Replacement (แทนลูกบิดเดิม)' },
  { value: 'rim_lock', label: 'Rim Lock (ติดเสริมไม่ต้องรื้อ)' },
  { value: 'glass_clamp', label: 'Glass Clamp (หนีบกระจกเปลือย)' },
];

const PRICE_PRESETS: { id: string; label: string; min: string; max: string }[] = [
  { id: 'all', label: 'ทุกราคา', min: '', max: '' },
  { id: 'u2k', label: '≤ ฿2,000', min: '', max: '2000' },
  { id: '2k_5k', label: '฿2,000–5,000', min: '2000', max: '5000' },
  { id: '5k_10k', label: '฿5,000–10,000', min: '5000', max: '10000' },
  { id: '10k_20k', label: '฿10,000–20,000', min: '10000', max: '20000' },
  { id: '20k_plus', label: '฿20,000+', min: '20000', max: '' },
];

const ITEMS_PER_PAGE = 12;

interface ProductsCatalogClientProps {
  products: ProductWithBrand[];
  brands: Brand[];
}

export function ProductsCatalogClient({ products, brands }: ProductsCatalogClientProps) {
  const searchParams = useSearchParams();

  // Initialize from URL query parameters if present
  const [category, setCategory] = useState<CategoryFilter>(() => {
    const c = searchParams.get('category');
    return c === 'lock' || c === 'accessory' ? c : 'all';
  });
  const [selectedBrands, setSelectedBrands] = useState<string[]>(() => {
    const b = searchParams.get('brand');
    if (!b) return [];
    const matched = brands.find(
      (br) => br.id === b || br.slug.toLowerCase() === b.toLowerCase()
    );
    return matched ? [matched.id] : [];
  });
  const [selectedDoors, setSelectedDoors] = useState<DoorTypeOption[]>(() => {
    const d = searchParams.get('door') as DoorTypeOption | null;
    return d && ALL_DOOR_TYPES.includes(d) ? [d] : [];
  });
  const [selectedStyles, setSelectedStyles] = useState<LockStyleOption[]>(() => {
    const st = searchParams.get('style') as LockStyleOption | null;
    return st && LOCK_STYLE_OPTIONS.some((o) => o.value === st) ? [st] : [];
  });
  const [selectedUnlocks, setSelectedUnlocks] = useState<UnlockMethodOption[]>(() => {
    const u = searchParams.get('unlock') as UnlockMethodOption | null;
    return u && ALL_UNLOCK_METHODS.includes(u) ? [u] : [];
  });
  const [minPrice, setMinPrice] = useState<string>(() => searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState<string>(() => searchParams.get('maxPrice') || '');
  const [myDoorThickness, setMyDoorThickness] = useState<string>('');
  const [myStileWidth, setMyStileWidth] = useState<string>('');
  const [onlyWithInstall, setOnlyWithInstall] = useState<boolean>(
    () => searchParams.get('install') === '1'
  );
  const [onlyInStock, setOnlyInStock] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>(() => searchParams.get('q') || '');
  const [sortBy, setSortBy] = useState<SortOption>('popular');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [page, setPage] = useState<number>(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState<boolean>(false);
  const [showAllUnlocks, setShowAllUnlocks] = useState<boolean>(false);

  const toggleItem = <T extends string>(list: T[], value: T): T[] =>
    list.includes(value) ? list.filter((i) => i !== value) : [...list, value];

  // Available unlock methods that exist in at least 1 product (ordered by priority list)
  const unlockMethodCounts = useMemo(() => {
    const counts = new Map<UnlockMethodOption, number>();
    for (const p of products) {
      if (onlyInStock && !p.is_in_stock) continue;
      for (const um of p.unlock_methods || []) {
        counts.set(um, (counts.get(um) || 0) + 1);
      }
    }
    return ALL_UNLOCK_METHODS.map((um) => ({
      id: um,
      label: UNLOCK_METHOD_LABELS[um] || um,
      count: counts.get(um) || 0,
    })).filter((x) => x.count > 0);
  }, [products, onlyInStock]);

  const categoryCounts = useMemo(() => {
    let lock = 0;
    let accessory = 0;
    for (const p of products) {
      if (onlyInStock && !p.is_in_stock) continue;
      if (p.product_category === 'accessory') accessory++;
      else lock++;
    }
    return { all: lock + accessory, lock, accessory };
  }, [products, onlyInStock]);

  const brandCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      if (onlyInStock && !p.is_in_stock) continue;
      if (category !== 'all' && p.product_category !== category) continue;
      map.set(p.brand_id, (map.get(p.brand_id) || 0) + 1);
    }
    return map;
  }, [products, onlyInStock, category]);

  const doorCounts = useMemo(() => {
    const map = new Map<DoorTypeOption, number>();
    for (const dt of ALL_DOOR_TYPES) {
      const count = products.filter((p) => {
        if (onlyInStock && !p.is_in_stock) return false;
        if (p.product_category === 'accessory') return false;
        if (selectedBrands.length > 0 && !selectedBrands.includes(p.brand_id)) return false;
        return productMatchesDoorType(p.door_types, dt);
      }).length;
      map.set(dt, count);
    }
    return map;
  }, [products, onlyInStock, selectedBrands]);

  const styleCounts = useMemo(() => {
    const map = new Map<LockStyleOption, number>();
    for (const opt of LOCK_STYLE_OPTIONS) {
      const count = products.filter((p) => {
        if (onlyInStock && !p.is_in_stock) return false;
        if (p.product_category === 'accessory') return false;
        if (selectedBrands.length > 0 && !selectedBrands.includes(p.brand_id)) return false;
        return p.lock_style === opt.value;
      }).length;
      map.set(opt.value, count);
    }
    return map;
  }, [products, onlyInStock, selectedBrands]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const minP = minPrice.trim() ? Number(minPrice) : null;
    const maxP = maxPrice.trim() ? Number(maxPrice) : null;
    const doorThick = myDoorThickness.trim() ? Number(myDoorThickness) : null;
    const stileW = myStileWidth.trim() ? Number(myStileWidth) : null;

    const matched = products.filter((p) => {
      const isAccessory = p.product_category === 'accessory';

      if (onlyInStock && !p.is_in_stock) return false;
      if (category !== 'all' && p.product_category !== category) return false;
      if (selectedBrands.length > 0 && !selectedBrands.includes(p.brand_id)) return false;

      if (q) {
        const hay = [
          p.model_name,
          p.slug,
          p.brand?.name || '',
          p.promo_badge || '',
          p.battery_type || '',
          p.shopee_item_id || '',
          ...(p.pros || []),
          ...(p.cons_from_reviews || []),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (minP !== null && Number.isFinite(minP) && p.price_min < minP) return false;
      if (maxP !== null && Number.isFinite(maxP) && p.price_min > maxP) return false;

      if (selectedDoors.length > 0) {
        if (isAccessory) return false;
        const matchesAnyDoor = selectedDoors.some((dt) =>
          productMatchesDoorType(p.door_types, dt)
        );
        if (!matchesAnyDoor) return false;
      }

      if (selectedStyles.length > 0) {
        if (isAccessory || !p.lock_style || !selectedStyles.includes(p.lock_style)) {
          return false;
        }
      }

      if (selectedUnlocks.length > 0) {
        const hasAllUnlocks = selectedUnlocks.every((um) => p.unlock_methods?.includes(um));
        if (!hasAllUnlocks) return false;
      }

      if (doorThick !== null && Number.isFinite(doorThick) && doorThick > 0) {
        if (isAccessory) return false;
        if (p.min_door_thickness_mm > doorThick) return false;
      }

      if (stileW !== null && Number.isFinite(stileW) && stileW > 0) {
        if (isAccessory) return false;
        if (p.min_stile_width_mm > stileW) return false;
      }

      if (onlyWithInstall && !p.has_shopee_install) return false;

      return true;
    });

    const sorted = [...matched];
    if (sortBy === 'price_asc') {
      sorted.sort((a, b) => a.price_min - b.price_min);
    } else if (sortBy === 'price_desc') {
      sorted.sort((a, b) => b.price_min - a.price_min);
    } else if (sortBy === 'features') {
      sorted.sort((a, b) => (b.unlock_methods?.length || 0) - (a.unlock_methods?.length || 0));
    } else if (sortBy === 'name_asc') {
      sorted.sort((a, b) => a.model_name.localeCompare(b.model_name, 'th'));
    } else {
      sorted.sort((a, b) => (b.sold_count || 0) - (a.sold_count || 0));
    }
    return sorted;
  }, [
    products,
    onlyInStock,
    category,
    selectedBrands,
    searchQuery,
    minPrice,
    maxPrice,
    selectedDoors,
    selectedStyles,
    selectedUnlocks,
    myDoorThickness,
    myStileWidth,
    onlyWithInstall,
    sortBy,
  ]);

  // Reset to page 1 whenever filters change
  useEffect(() => {
    setPage(1);
  }, [
    category,
    selectedBrands,
    selectedDoors,
    selectedStyles,
    selectedUnlocks,
    minPrice,
    maxPrice,
    myDoorThickness,
    myStileWidth,
    onlyWithInstall,
    onlyInStock,
    searchQuery,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginatedProducts = filteredProducts.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const activeFilterCount =
    (category !== 'all' ? 1 : 0) +
    selectedBrands.length +
    selectedDoors.length +
    selectedStyles.length +
    selectedUnlocks.length +
    (minPrice.trim() || maxPrice.trim() ? 1 : 0) +
    (myDoorThickness.trim() ? 1 : 0) +
    (myStileWidth.trim() ? 1 : 0) +
    (onlyWithInstall ? 1 : 0) +
    (!onlyInStock ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0);

  const resetAllFilters = () => {
    setCategory('all');
    setSelectedBrands([]);
    setSelectedDoors([]);
    setSelectedStyles([]);
    setSelectedUnlocks([]);
    setMinPrice('');
    setMaxPrice('');
    setMyDoorThickness('');
    setMyStileWidth('');
    setOnlyWithInstall(false);
    setOnlyInStock(true);
    setSearchQuery('');
    setSortBy('popular');
    setPage(1);
  };

  const visibleUnlockList = showAllUnlocks
    ? unlockMethodCounts
    : unlockMethodCounts.slice(0, 7);

  const filterSidebarContent = (
    <div className="space-y-5 text-[15px]">
      {/* Sidebar Header */}
      <div className="flex items-center justify-between pb-3 border-b border-hairline">
        <div>
          <span className="font-mono text-xs font-bold text-shopee uppercase tracking-widest block">
            SPEC FILTERS
          </span>
          <h2 className="text-base font-bold text-ink">
            ตัวกรองสินค้าอย่างละเอียด
          </h2>
        </div>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={resetAllFilters}
            className="text-xs font-semibold text-shopee hover:underline"
          >
            ล้าง ({activeFilterCount})
          </button>
        )}
      </div>

      {/* 1. Category */}
      <div className="space-y-2">
        <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-muted">
          1. หมวดหมู่สินค้า
        </h3>
        <div className="grid grid-cols-1 gap-1.5">
          {(
            [
              { id: 'all', label: 'ทั้งหมด (กลอน + อุปกรณ์เสริม)', count: categoryCounts.all },
              { id: 'lock', label: 'กลอนประตูดิจิตอล', count: categoryCounts.lock },
              { id: 'accessory', label: 'อุปกรณ์เสริม / ตู้เซฟ', count: categoryCounts.accessory },
            ] as const
          ).map((opt) => {
            const active = category === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setCategory(opt.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded border text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-ink text-white border-ink'
                    : 'bg-alabaster/70 text-ink border-hairline hover:border-ink'
                }`}
              >
                <span>{opt.label}</span>
                <span
                  className={`font-mono text-xs px-1.5 py-0.5 rounded ${
                    active ? 'bg-white/20 text-white' : 'bg-white text-slate-muted'
                  }`}
                >
                  {opt.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Brands (Multi-select) */}
      <div className="space-y-2 pt-4 border-t border-hairline">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-muted">
            2. แบรนด์ (เลือกได้หลายแบรนด์)
          </h3>
          {selectedBrands.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedBrands([])}
              className="text-xs text-shopee hover:underline font-semibold"
            >
              ทั้งหมด
            </button>
          )}
        </div>
        <div className="space-y-1.5">
          {brands.map((brand) => {
            const checked = selectedBrands.includes(brand.id);
            const count = brandCounts.get(brand.id) || 0;
            return (
              <label
                key={brand.id}
                className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border cursor-pointer text-sm transition-colors ${
                  checked
                    ? 'bg-sand border-ink font-semibold text-ink'
                    : 'bg-white border-hairline/80 text-ink hover:border-ink'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => setSelectedBrands((prev) => toggleItem(prev, brand.id))}
                    className="accent-shopee shrink-0"
                  />
                  <span className="truncate">{brand.name}</span>
                </span>
                <span className="font-mono text-xs text-slate-muted shrink-0">{count}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* 3. Price Range (Presets + Exact Min/Max) */}
      <div className="space-y-2.5 pt-4 border-t border-hairline">
        <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-muted">
          3. ช่วงราคา (บาท)
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {PRICE_PRESETS.map((preset) => {
            const isSelected = minPrice === preset.min && maxPrice === preset.max;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setMinPrice(preset.min);
                  setMaxPrice(preset.max);
                }}
                className={`px-2.5 py-1 rounded text-xs font-semibold border transition-colors ${
                  isSelected
                    ? 'bg-ink text-white border-ink'
                    : 'bg-white text-ink border-hairline hover:border-ink'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-xs text-slate-muted block mb-1">ต่ำสุด (฿)</label>
            <input
              type="number"
              min={0}
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="0"
              className="w-full px-2.5 py-1.5 text-sm font-mono bg-alabaster border border-hairline rounded text-ink focus:outline-none focus:border-ink"
            />
          </div>
          <div>
            <label className="text-xs text-slate-muted block mb-1">สูงสุด (฿)</label>
            <input
              type="number"
              min={0}
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="30000"
              className="w-full px-2.5 py-1.5 text-sm font-mono bg-alabaster border border-hairline rounded text-ink focus:outline-none focus:border-ink"
            />
          </div>
        </div>
      </div>

      {/* 4. Door Types (All 7 types) */}
      {category !== 'accessory' && (
        <div className="space-y-2 pt-4 border-t border-hairline">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-muted">
              4. ประเภทบานประตูที่รองรับ
            </h3>
            {selectedDoors.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedDoors([])}
                className="text-xs text-shopee hover:underline font-semibold"
              >
                ล้าง
              </button>
            )}
          </div>
          <div className="space-y-1.5">
            {ALL_DOOR_TYPES.map((dt) => {
              const checked = selectedDoors.includes(dt);
              const count = doorCounts.get(dt) || 0;
              return (
                <label
                  key={dt}
                  className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border cursor-pointer text-sm transition-colors ${
                    checked
                      ? 'bg-sand border-ink font-semibold text-ink'
                      : 'bg-white border-hairline/80 text-ink hover:border-ink'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => setSelectedDoors((prev) => toggleItem(prev, dt))}
                      className="accent-shopee shrink-0"
                    />
                    <span className="truncate">{DOOR_TYPE_SHORT_LABELS[dt]}</span>
                  </span>
                  <span className="font-mono text-xs text-slate-muted shrink-0">{count}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. Lock Style */}
      {category !== 'accessory' && (
        <div className="space-y-2 pt-4 border-t border-hairline">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-muted">
              5. รูปทรงกลอน (Lock Style)
            </h3>
            {selectedStyles.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedStyles([])}
                className="text-xs text-shopee hover:underline font-semibold"
              >
                ล้าง
              </button>
            )}
          </div>
          <div className="space-y-1.5">
            {LOCK_STYLE_OPTIONS.map((opt) => {
              const checked = selectedStyles.includes(opt.value);
              const count = styleCounts.get(opt.value) || 0;
              return (
                <label
                  key={opt.value}
                  className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border cursor-pointer text-sm transition-colors ${
                    checked
                      ? 'bg-sand border-ink font-semibold text-ink'
                      : 'bg-white border-hairline/80 text-ink hover:border-ink'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => setSelectedStyles((prev) => toggleItem(prev, opt.value))}
                      className="accent-shopee shrink-0"
                    />
                    <span className="truncate">{opt.label}</span>
                  </span>
                  <span className="font-mono text-xs text-slate-muted shrink-0">{count}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* 6. Unlock Methods (AND filter) */}
      <div className="space-y-2 pt-4 border-t border-hairline">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-muted">
            6. ระบบปลดล็อคที่ต้องการ
          </h3>
          {selectedUnlocks.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedUnlocks([])}
              className="text-xs text-shopee hover:underline font-semibold"
            >
              ล้าง ({selectedUnlocks.length})
            </button>
          )}
        </div>
        <div className="space-y-1.5">
          {visibleUnlockList.map((um) => {
            const checked = selectedUnlocks.includes(um.id);
            return (
              <label
                key={um.id}
                className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border cursor-pointer text-sm transition-colors ${
                  checked
                    ? 'bg-sand border-ink font-semibold text-ink'
                    : 'bg-white border-hairline/80 text-ink hover:border-ink'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => setSelectedUnlocks((prev) => toggleItem(prev, um.id))}
                    className="accent-shopee shrink-0"
                  />
                  <span className="truncate">{um.label}</span>
                </span>
                <span className="font-mono text-xs text-slate-muted shrink-0">{um.count}</span>
              </label>
            );
          })}
        </div>
        {unlockMethodCounts.length > 7 && (
          <button
            type="button"
            onClick={() => setShowAllUnlocks((v) => !v)}
            className="text-xs font-semibold text-shopee hover:underline pt-1"
          >
            {showAllUnlocks
              ? 'ซ่อนรายการเพิ่มเติม ▲'
              : `ดูระบบปลดล็อคทั้งหมด (${unlockMethodCounts.length}) ▼`}
          </button>
        )}
      </div>

      {/* 7. Your Door Measurements */}
      {category !== 'accessory' && (
        <div className="space-y-2.5 pt-4 border-t border-hairline">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-muted">
              7. กรอกขนาดประตูบ้านคุณ (มม.)
            </h3>
            <Link
              href="/wiki/door-measurement-guide"
              className="text-xs text-shopee hover:underline font-semibold"
            >
              วิธีวัด
            </Link>
          </div>
          <p className="text-xs text-slate-muted leading-relaxed">
            ระบบจะคัดเฉพาะรุ่นที่ติดตั้งกับความหนาและขอบบังใบประตูของคุณได้จริง
          </p>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-slate-muted block mb-1">ความหนาประตู (มม.)</label>
              <input
                type="number"
                min={8}
                max={120}
                value={myDoorThickness}
                onChange={(e) => setMyDoorThickness(e.target.value)}
                placeholder="เช่น 35"
                className="w-full px-2.5 py-1.5 text-sm font-mono bg-alabaster border border-hairline rounded text-ink focus:outline-none focus:border-ink"
              />
            </div>
            <div>
              <label className="text-xs text-slate-muted block mb-1">ขอบบังใบ/เฟรม (มม.)</label>
              <input
                type="number"
                min={0}
                max={200}
                value={myStileWidth}
                onChange={(e) => setMyStileWidth(e.target.value)}
                placeholder="เช่น 100"
                className="w-full px-2.5 py-1.5 text-sm font-mono bg-alabaster border border-hairline rounded text-ink focus:outline-none focus:border-ink"
              />
            </div>
          </div>
        </div>
      )}

      {/* 8. Service & Stock */}
      <div className="space-y-2 pt-4 border-t border-hairline">
        <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-muted">
          8. บริการติดตั้ง &amp; สถานะสินค้า
        </h3>
        <label className="flex items-center gap-2 text-sm text-ink cursor-pointer select-none">
          <input
            type="checkbox"
            checked={onlyWithInstall}
            onChange={(e) => setOnlyWithInstall(e.target.checked)}
            className="accent-shopee"
          />
          <span>เฉพาะรุ่นที่มีบริการช่างติดตั้ง Shopee</span>
        </label>
        <label className="flex items-center gap-2 text-sm text-ink cursor-pointer select-none">
          <input
            type="checkbox"
            checked={onlyInStock}
            onChange={(e) => setOnlyInStock(e.target.checked)}
            className="accent-shopee"
          />
          <span>แสดงเฉพาะสินค้าพร้อมส่ง</span>
        </label>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col lg:flex-row gap-6 items-start">
      {/* Mobile Filter Toggle Button */}
      <div className="w-full lg:hidden flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setMobileFiltersOpen((v) => !v)}
          className="flex-1 px-4 py-2.5 rounded-lg bg-ink text-white text-[15px] font-semibold flex items-center justify-between"
        >
          <span>
            {mobileFiltersOpen ? 'ซ่อนตัวกรองละเอียด' : 'เปิดตัวกรองสินค้าอย่างละเอียด'}
          </span>
          <span className="font-mono text-xs bg-white/20 px-2 py-0.5 rounded">
            {activeFilterCount > 0 ? `กรองอยู่ ${activeFilterCount}` : '8 หมวดตัวกรอง'}
          </span>
        </button>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={resetAllFilters}
            className="px-3.5 py-2.5 rounded-lg border border-hairline bg-white text-shopee text-sm font-semibold"
          >
            ล้างทั้งหมด
          </button>
        )}
      </div>

      {/* Left Sticky Filter Sidebar */}
      <aside
        className={`w-full lg:w-80 shrink-0 bg-white border border-hairline rounded-lg p-5 lg:sticky lg:top-20 ${
          mobileFiltersOpen ? 'block' : 'hidden lg:block'
        }`}
      >
        {filterSidebarContent}
      </aside>

      {/* Right Main Catalog Area */}
      <div className="flex-1 min-w-0 w-full space-y-5">
        {/* Top Search + Sort + View Mode Bar */}
        <div className="bg-white border border-hairline rounded-lg p-4 space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative flex-1">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาชื่อรุ่น, แบรนด์, ฟีเจอร์, ชนิดถ่าน หรือรหัส Shopee..."
                className="w-full pl-3.5 pr-8 py-2 text-[15px] bg-alabaster border border-hairline rounded-md text-ink focus:outline-none focus:border-ink"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="ล้างคำค้นหา"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-muted hover:text-ink font-bold text-sm"
                >
                  ×
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="เรียงลำดับ"
                className="px-3 py-2 text-sm font-semibold bg-alabaster border border-hairline rounded-md text-ink focus:outline-none focus:border-ink"
              >
                <option value="popular">เรียง: ยอดนิยมสูงสุด</option>
                <option value="price_asc">เรียง: ราคาต่ำ → สูง</option>
                <option value="price_desc">เรียง: ราคาสูง → ต่ำ</option>
                <option value="features">เรียง: ฟังก์ชันปลดล็อคเยอะสุด</option>
                <option value="name_asc">เรียง: ชื่อรุ่น ก-ฮ / A-Z</option>
              </select>

              <div className="inline-flex border border-hairline rounded-md overflow-hidden bg-alabaster shrink-0">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`px-2.5 py-2 text-xs font-semibold transition-colors ${
                    viewMode === 'grid' ? 'bg-ink text-white' : 'text-slate-muted hover:text-ink'
                  }`}
                >
                  การ์ด
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`px-2.5 py-2 text-xs font-semibold transition-colors ${
                    viewMode === 'list' ? 'bg-ink text-white' : 'text-slate-muted hover:text-ink'
                  }`}
                >
                  รายการ
                </button>
              </div>
            </div>
          </div>

          {/* Results Summary & Active Filter Chips */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-hairline text-sm">
            <span className="text-slate-muted">
              แสดง{' '}
              <strong className="font-mono text-ink">
                {filteredProducts.length === 0
                  ? 0
                  : `${(safePage - 1) * ITEMS_PER_PAGE + 1}–${Math.min(
                      safePage * ITEMS_PER_PAGE,
                      filteredProducts.length
                    )}`}
              </strong>{' '}
              จาก <strong className="font-mono text-ink">{filteredProducts.length}</strong> รายการ
            </span>

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-semibold text-shopee hover:underline"
              >
                ล้างตัวกรองทั้งหมด ({activeFilterCount})
              </button>
            )}
          </div>

          {activeFilterCount > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {category !== 'all' && (
                <button
                  type="button"
                  onClick={() => setCategory('all')}
                  className="text-xs px-2.5 py-1 rounded-full bg-sand border border-hairline text-ink font-medium hover:border-ink"
                >
                  หมวด: {category === 'lock' ? 'กลอนประตู' : 'อุปกรณ์เสริม'} ×
                </button>
              )}
              {selectedBrands.map((bId) => (
                <button
                  key={bId}
                  type="button"
                  onClick={() => setSelectedBrands((prev) => prev.filter((id) => id !== bId))}
                  className="text-xs px-2.5 py-1 rounded-full bg-sand border border-hairline text-ink font-medium hover:border-ink"
                >
                  แบรนด์: {brands.find((b) => b.id === bId)?.name || bId} ×
                </button>
              ))}
              {selectedDoors.map((dt) => (
                <button
                  key={dt}
                  type="button"
                  onClick={() => setSelectedDoors((prev) => prev.filter((d) => d !== dt))}
                  className="text-xs px-2.5 py-1 rounded-full bg-sand border border-hairline text-ink font-medium hover:border-ink"
                >
                  ประตู: {DOOR_TYPE_SHORT_LABELS[dt]} ×
                </button>
              ))}
              {selectedStyles.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setSelectedStyles((prev) => prev.filter((s) => s !== st))}
                  className="text-xs px-2.5 py-1 rounded-full bg-sand border border-hairline text-ink font-medium hover:border-ink"
                >
                  ทรง: {LOCK_STYLE_OPTIONS.find((o) => o.value === st)?.label.split(' ')[0]} ×
                </button>
              ))}
              {selectedUnlocks.map((um) => (
                <button
                  key={um}
                  type="button"
                  onClick={() => setSelectedUnlocks((prev) => prev.filter((u) => u !== um))}
                  className="text-xs px-2.5 py-1 rounded-full bg-sand border border-hairline text-ink font-medium hover:border-ink"
                >
                  ปลดล็อค: {UNLOCK_METHOD_LABELS[um]} ×
                </button>
              ))}
              {(minPrice || maxPrice) && (
                <button
                  type="button"
                  onClick={() => {
                    setMinPrice('');
                    setMaxPrice('');
                  }}
                  className="text-xs px-2.5 py-1 rounded-full bg-sand border border-hairline text-ink font-medium hover:border-ink"
                >
                  ราคา: ฿{minPrice || '0'}–฿{maxPrice || '∞'} ×
                </button>
              )}
              {myDoorThickness && (
                <button
                  type="button"
                  onClick={() => setMyDoorThickness('')}
                  className="text-xs px-2.5 py-1 rounded-full bg-sand border border-hairline text-ink font-medium hover:border-ink"
                >
                  ประตูหนา {myDoorThickness} มม. ×
                </button>
              )}
              {myStileWidth && (
                <button
                  type="button"
                  onClick={() => setMyStileWidth('')}
                  className="text-xs px-2.5 py-1 rounded-full bg-sand border border-hairline text-ink font-medium hover:border-ink"
                >
                  ขอบบังใบ {myStileWidth} มม. ×
                </button>
              )}
              {onlyWithInstall && (
                <button
                  type="button"
                  onClick={() => setOnlyWithInstall(false)}
                  className="text-xs px-2.5 py-1 rounded-full bg-[#DCFCE7] border border-[#BBF7D0] text-[#166534] font-medium"
                >
                  มีช่างติดตั้ง Shopee ×
                </button>
              )}
            </div>
          )}
        </div>

        {/* Product Results */}
        {paginatedProducts.length === 0 ? (
          <div className="bg-white border border-dashed border-hairline rounded-lg p-12 text-center space-y-3">
            <h3 className="text-lg font-bold text-ink">ไม่พบสินค้าที่ตรงกับตัวกรองที่เลือก</h3>
            <p className="text-sm text-slate-muted max-w-md mx-auto">
              ลองลดจำนวนตัวกรองบางข้อ เช่น ช่วงราคา ความหนาประตู หรือจำนวนระบบปลดล็อคที่เลือกพร้อมกัน
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="px-5 py-2.5 rounded bg-ink hover:bg-shopee text-white text-sm font-semibold transition-colors"
            >
              ล้างตัวกรองทั้งหมด
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {paginatedProducts.map((product) => {
              const isAccessory = product.product_category === 'accessory';
              return (
                <article
                  key={product.id}
                  className="bg-white border border-hairline rounded-lg p-4 sm:p-5 flex flex-col justify-between hover:border-ink transition-colors group"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3 min-h-[24px]">
                      <div className="flex flex-wrap items-center gap-1">
                        {isAccessory && (
                          <span className="text-xs font-bold px-2 py-0.5 rounded bg-ink text-white">
                            อุปกรณ์เสริม
                          </span>
                        )}
                        {product.promo_badge && (
                          <span className="text-xs font-medium px-2 py-0.5 rounded bg-sand border border-hairline text-ink">
                            {product.promo_badge}
                          </span>
                        )}
                      </div>
                      {product.has_shopee_install && !isAccessory && (
                        <span className="font-mono text-xs font-semibold text-[#166534] shrink-0">
                          ● มีช่าง
                        </span>
                      )}
                    </div>

                    <Link
                      href={`/products/${product.slug}`}
                      className="relative block aspect-square bg-alabaster border border-hairline rounded overflow-hidden mb-3.5"
                    >
                      {product.image_url ? (
                        <Image
                          src={product.image_url}
                          alt={product.model_name}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-200"
                          sizes="(max-width: 768px) 100vw, 300px"
                        />
                      ) : (
                        <span className="text-slate-muted text-sm">ไม่มีรูป</span>
                      )}
                    </Link>

                    <div className="flex items-center justify-between gap-2 text-xs">
                      <Link
                        href={`/brands/${product.brand?.slug || ''}`}
                        className="font-mono font-semibold text-slate-muted hover:text-shopee uppercase tracking-wider truncate"
                      >
                        {product.brand?.name}
                      </Link>
                      {(product.sold_count || 0) > 0 && (
                        <span className="font-mono text-slate-muted shrink-0">
                          ขาย {(product.sold_count || 0).toLocaleString()}+
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-ink mt-1 mb-2.5 line-clamp-2 min-h-[44px]">
                      <Link
                        href={`/products/${product.slug}`}
                        className="hover:text-shopee transition-colors"
                      >
                        {product.model_name}
                      </Link>
                    </h3>

                    {isAccessory ? (
                      <div className="p-2.5 bg-alabaster border border-hairline rounded text-xs mb-3.5 space-y-1">
                        <div className="font-semibold text-ink">หมวด: อุปกรณ์เสริม / ตู้เซฟ</div>
                        <div className="text-slate-muted truncate">{product.battery_type}</div>
                      </div>
                    ) : (
                      <div className="space-y-2 mb-3.5">
                        <div className="grid grid-cols-2 gap-2 p-2.5 bg-alabaster border border-hairline rounded text-xs">
                          <div>
                            <span className="text-slate-muted block">ความหนาประตู</span>
                            <span className="font-mono font-semibold text-ink text-sm">
                              ≥ {product.min_door_thickness_mm} มม.
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-muted block">ขอบบังใบขั้นต่ำ</span>
                            <span className="font-mono font-semibold text-ink text-sm">
                              {product.min_stile_width_mm > 0
                                ? `≥ ${product.min_stile_width_mm} มม.`
                                : 'ไม่ต้องเจาะ'}
                            </span>
                          </div>
                        </div>

                        {product.door_types && product.door_types.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {product.door_types.slice(0, 3).map((dt) => (
                              <span
                                key={dt}
                                className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-alabaster border border-hairline text-slate-muted"
                              >
                                {DOOR_TYPE_SHORT_LABELS[dt] || dt}
                              </span>
                            ))}
                            {product.door_types.length > 3 && (
                              <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-alabaster text-slate-muted">
                                +{product.door_types.length - 3}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-hairline gap-2">
                    <div>
                      <span className="text-xs text-slate-muted block">
                        ราคาเริ่มต้น ({product.unlock_methods?.length || 0} ฟังก์ชัน)
                      </span>
                      <span className="font-mono text-lg font-bold text-shopee">
                        ฿{product.price_min.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Link
                        href={`/products/${product.slug}`}
                        className="border border-hairline hover:border-ink text-ink text-xs font-semibold px-2.5 py-2 rounded transition-colors"
                      >
                        สเปก
                      </Link>
                      <a
                        href={product.shopee_aff_url}
                        target="_blank"
                        rel="sponsored nofollow noopener"
                        className="bg-ink hover:bg-shopee text-white text-xs font-semibold px-3 py-2 rounded transition-colors"
                      >
                        Shopee &rarr;
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          /* Detailed List View */
          <div className="space-y-4">
            {paginatedProducts.map((product) => {
              const isAccessory = product.product_category === 'accessory';
              return (
                <article
                  key={product.id}
                  className="bg-white border border-hairline hover:border-ink rounded-lg p-4 sm:p-5 flex flex-col sm:flex-row gap-5 transition-colors"
                >
                  <Link
                    href={`/products/${product.slug}`}
                    className="relative w-full sm:w-44 aspect-square bg-alabaster border border-hairline rounded overflow-hidden shrink-0"
                  >
                    {product.image_url ? (
                      <Image
                        src={product.image_url}
                        alt={product.model_name}
                        fill
                        className="object-cover"
                        sizes="180px"
                      />
                    ) : (
                      <span className="text-slate-muted text-sm">ไม่มีรูป</span>
                    )}
                  </Link>

                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold uppercase px-2 py-0.5 rounded bg-alabaster border border-hairline text-ink">
                          {product.brand?.name}
                        </span>
                        {isAccessory ? (
                          <span className="text-xs font-bold px-2 py-0.5 rounded bg-ink text-white">
                            อุปกรณ์เสริม
                          </span>
                        ) : (
                          product.has_shopee_install && (
                            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#DCFCE7] text-[#166534]">
                              ● มีช่างติดตั้ง Shopee
                            </span>
                          )
                        )}
                        {product.promo_badge && (
                          <span className="text-xs font-medium px-2 py-0.5 rounded bg-sand text-ink">
                            {product.promo_badge}
                          </span>
                        )}
                        {(product.sold_count || 0) > 0 && (
                          <span className="font-mono text-xs text-slate-muted ml-auto">
                            ขายแล้ว {(product.sold_count || 0).toLocaleString()}+ ชิ้น
                          </span>
                        )}
                      </div>

                      <h3 className="text-lg font-bold text-ink">
                        <Link
                          href={`/products/${product.slug}`}
                          className="hover:text-shopee transition-colors"
                        >
                          {product.model_name}
                        </Link>
                      </h3>

                      {!isAccessory && (
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-muted">
                          <span>
                            ความหนา:{' '}
                            <strong className="font-mono text-ink">
                              ≥ {product.min_door_thickness_mm} มม.
                            </strong>
                          </span>
                          <span>
                            ขอบบังใบ:{' '}
                            <strong className="font-mono text-ink">
                              {product.min_stile_width_mm > 0
                                ? `≥ ${product.min_stile_width_mm} มม.`
                                : 'ไม่ต้องเจาะ'}
                            </strong>
                          </span>
                          <span>
                            ประเภทประตู:{' '}
                            <strong className="text-ink">
                              {(product.door_types || [])
                                .map((dt) => DOOR_TYPE_SHORT_LABELS[dt] || dt)
                                .join(', ') || '-'}
                            </strong>
                          </span>
                        </div>
                      )}

                      {product.unlock_methods && product.unlock_methods.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {product.unlock_methods.slice(0, 6).map((um) => (
                            <span
                              key={um}
                              className="text-xs px-2 py-0.5 rounded bg-alabaster border border-hairline text-ink"
                            >
                              {UNLOCK_METHOD_LABELS[um] || um}
                            </span>
                          ))}
                          {product.unlock_methods.length > 6 && (
                            <span className="text-xs font-mono px-2 py-0.5 rounded bg-sand text-ink">
                              +{product.unlock_methods.length - 6} ระบบ
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-hairline">
                      <div className="flex items-baseline gap-3">
                        <span className="font-mono text-2xl font-bold text-shopee">
                          ฿{product.price_min.toLocaleString()}
                        </span>
                        {product.price_with_install && (
                          <span className="font-mono text-xs text-slate-muted">
                            (พร้อมติดตั้ง ตจว. ฿{product.price_with_install.toLocaleString()})
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/products/${product.slug}`}
                          className="px-3.5 py-2 rounded border border-hairline hover:border-ink text-ink text-sm font-semibold transition-colors"
                        >
                          ดูสเปกเต็ม
                        </Link>
                        {!isAccessory && (
                          <Link
                            href={`/compare?a=${product.slug}`}
                            className="px-3.5 py-2 rounded border border-hairline hover:border-ink text-ink text-sm font-semibold transition-colors"
                          >
                            เทียบรุ่น
                          </Link>
                        )}
                        <a
                          href={product.shopee_aff_url}
                          target="_blank"
                          rel="sponsored nofollow noopener"
                          className="px-4 py-2 rounded bg-shopee hover:bg-shopee-hover text-white text-sm font-semibold transition-colors"
                        >
                          เช็กราคา Shopee &rarr;
                        </a>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 pt-4">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded border border-hairline bg-white hover:border-ink disabled:opacity-40 text-sm font-semibold text-ink"
            >
              &larr; ก่อนหน้า
            </button>
            {Array.from({ length: totalPages }).map((_, idx) => {
              const pageNum = idx + 1;
              return (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => setPage(pageNum)}
                  className={`w-9 h-9 rounded border font-mono text-sm font-semibold transition-colors ${
                    safePage === pageNum
                      ? 'bg-ink text-white border-ink'
                      : 'bg-white text-ink border-hairline hover:border-ink'
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 rounded border border-hairline bg-white hover:border-ink disabled:opacity-40 text-sm font-semibold text-ink"
            >
              ถัดไป &rarr;
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
