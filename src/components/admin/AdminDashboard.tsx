'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Brand, ProductWithBrand } from '@/types/database';
import { DOOR_TYPE_SHORT_LABELS } from '@/lib/doorLockLabels';
import { parseShopeeDescription } from '@/lib/shopeeTextParser';
import {
  AdminDashboardStats,
  AdminProductFormState,
  AdminView,
  ALL_DOOR_TYPES,
  createEmptyProductForm,
  GRANT_SQL_SNIPPET,
  isProductSpecIncomplete,
  productToFormState,
} from './adminTypes';
import { AdminOverview } from './AdminOverview';
import { AdminProductTable } from './AdminProductTable';
import { AdminProductEditor } from './AdminProductEditor';
import { AdminMediaLibrary } from './AdminMediaLibrary';
import { AdminBrandsManager } from './AdminBrandsManager';
import { AdminComparisonsManager } from './AdminComparisonsManager';
import { AdminGuidesManager } from './AdminGuidesManager';
import { AdminArticlesManager } from './AdminArticlesManager';
import { AdminAdsManager } from './AdminAdsManager';
import { AdminHomeFeaturedManager } from './AdminHomeFeaturedManager';
import { AdminSeoManager } from './AdminSeoManager';
import { ComparisonWithMeta } from '@/lib/compareArticles';
import { GuideWithMeta } from '@/lib/guideArticles';
import { WikiWithMeta } from '@/lib/wikiArticles';
import {
  AdBannerItem,
  DEFAULT_GOOGLE_FOLLOW_SETTINGS,
  GoogleFollowSettings,
} from '@/lib/ads';
import { DEFAULT_HOME_TOP_PICKS, HomeTopPicksSettings } from '@/lib/homeFeatured';
import { ProductCustomFaqsMap } from '@/lib/productFaqs';
import { SeoAnalyticsSettings } from '@/lib/seoSettings';
import { ShopeeClickStats, createEmptyShopeeClickStats } from '@/lib/shopeeClicks';
import { FaqItem } from '@/types/database';

interface AdminDashboardProps {
  initialBrands: Brand[];
  initialProducts: ProductWithBrand[];
  initialComparisons?: ComparisonWithMeta[];
  initialGuideArticles?: GuideWithMeta[];
  initialWikiArticles?: WikiWithMeta[];
  initialAds?: AdBannerItem[];
  initialGoogleSettings?: GoogleFollowSettings;
  initialHomeTopPicks?: HomeTopPicksSettings;
  initialProductCustomFaqsMap?: ProductCustomFaqsMap;
  initialSeoSettings?: SeoAnalyticsSettings;
  initialShopeeClickStats?: ShopeeClickStats;
  activeSiteUrl?: string;
  dbWriteError?: string | null;
  initialView?: AdminView;
  initialEditSlug?: string | null;
  initialBridgeConfigured?: boolean;
  needsBrandBannerColumn?: boolean;
}

export function AdminDashboard({
  initialBrands,
  initialProducts,
  initialComparisons = [],
  initialGuideArticles = [],
  initialWikiArticles = [],
  initialAds = [],
  initialGoogleSettings = DEFAULT_GOOGLE_FOLLOW_SETTINGS,
  initialHomeTopPicks = DEFAULT_HOME_TOP_PICKS,
  initialProductCustomFaqsMap = {},
  initialSeoSettings = {
    ga4_measurement_id: '',
    gtm_container_id: '',
    google_site_verification: '',
    bing_site_verification: '',
    og_image_url: '',
    site_logo_url: '',
    favicon_url: '',
    meta_title: '',
    meta_description: '',
    track_affiliate_clicks: true,
  },
  initialShopeeClickStats = createEmptyShopeeClickStats(),
  activeSiteUrl = 'https://digitaldoorlockth.com',
  dbWriteError = null,
  initialView = 'overview',
  initialEditSlug = null,
  initialBridgeConfigured = false,
  needsBrandBannerColumn = false,
}: AdminDashboardProps) {
  const router = useRouter();
  const defaultBrandId = initialBrands[0]?.id || '';

  const initialEditProduct = useMemo(() => {
    if (!initialEditSlug) return null;
    return initialProducts.find((p) => p.slug === initialEditSlug) || null;
  }, [initialProducts, initialEditSlug]);

  const [products, setProducts] = useState<ProductWithBrand[]>(initialProducts);
  const [brands, setBrands] = useState<Brand[]>(initialBrands);
  const [ads, setAds] = useState<AdBannerItem[]>(initialAds);
  const [homeTopPicks, setHomeTopPicks] = useState<HomeTopPicksSettings>(initialHomeTopPicks);
  const [customFaqsMap, setCustomFaqsMap] = useState<ProductCustomFaqsMap>(
    initialProductCustomFaqsMap
  );
  const [seoSettings, setSeoSettings] = useState<SeoAnalyticsSettings>(initialSeoSettings);
  const [selectedMediaBrandSlug, setSelectedMediaBrandSlug] = useState<string>(
    initialBrands[0]?.slug || 'conlock'
  );
  const [activeView, setActiveView] = useState<AdminView>(
    initialEditProduct ? 'edit' : initialView
  );
  const [copiedSql, setCopiedSql] = useState(false);

  // Table Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'lock' | 'accessory'>('all');
  const [brandFilter, setBrandFilter] = useState<string>('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'in_stock' | 'out_of_stock'>('all');
  const [onlyUnverified, setOnlyUnverified] = useState(false);

  // Editor & Parser State
  const [form, setForm] = useState<AdminProductFormState>(() =>
    initialEditProduct
      ? productToFormState(
          initialEditProduct,
          initialProductCustomFaqsMap[initialEditProduct.id] ||
            initialProductCustomFaqsMap[initialEditProduct.slug] ||
            []
        )
      : createEmptyProductForm(defaultBrandId)
  );
  const [rawShopeeText, setRawShopeeText] = useState('');
  const [parserFeedback, setParserFeedback] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<{
    type: 'ok' | 'err';
    text: string;
    slug?: string;
  } | null>(null);

  const stats = useMemo<AdminDashboardStats>(() => {
    const locks = products.filter((p) => p.product_category === 'lock');
    const accessories = products.filter((p) => p.product_category === 'accessory');
    const inStock = products.filter((p) => p.is_in_stock);
    const outOfStock = products.length - inStock.length;
    const incompleteItems = products.filter((p) => isProductSpecIncomplete(p));
    const completeCount = products.length - incompleteItems.length;
    const totalSold = products.reduce((sum, p) => sum + (p.sold_count || 0), 0);

    return {
      total: products.length,
      lockCount: locks.length,
      accessoryCount: accessories.length,
      inStockCount: inStock.length,
      outOfStockCount: outOfStock,
      completeCount,
      incompleteCount: incompleteItems.length,
      totalSold,
      incompleteItems,
      doorBreakdown: ALL_DOOR_TYPES.map((dt) => ({
        type: dt,
        label: DOOR_TYPE_SHORT_LABELS[dt],
        count: locks.filter((p) => p.door_types?.includes(dt)).length,
      })),
      brandBreakdown: brands.map((b) => ({
        id: b.id,
        name: b.name,
        count: products.filter((p) => p.brand_id === b.id).length,
      })),
    };
  }, [products, brands]);

  const syncUrlParams = (view: AdminView, slug?: string | null) => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    params.set('view', view);
    if (view === 'edit' && slug) {
      params.set('slug', slug);
    }
    window.history.replaceState(null, '', `/admin?${params.toString()}`);
  };

  const navigateView = (view: AdminView, slug?: string | null) => {
    setActiveView(view);
    syncUrlParams(view, slug);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenProducts = (preset?: {
    category?: 'all' | 'lock' | 'accessory';
    brandId?: string;
    onlyUnverified?: boolean;
  }) => {
    if (preset?.category !== undefined) setCategoryFilter(preset.category);
    if (preset?.brandId !== undefined) setBrandFilter(preset.brandId);
    if (preset?.onlyUnverified !== undefined) setOnlyUnverified(preset.onlyUnverified);
    navigateView('products');
  };

  const handleEditProduct = (p: ProductWithBrand) => {
    const existingFaqs = customFaqsMap[p.id] || customFaqsMap[p.slug] || [];
    setForm(productToFormState(p, existingFaqs));
    setSaveMessage(null);
    setParserFeedback(null);
    navigateView('edit', p.slug);
  };

  const handleOpenNewProduct = () => {
    setForm(createEmptyProductForm(defaultBrandId));
    setSaveMessage(null);
    setParserFeedback(null);
    setRawShopeeText('');
    navigateView('new');
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(GRANT_SQL_SNIPPET);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2500);
    } catch {
      setCopiedSql(false);
    }
  };

  const handleSmartParse = () => {
    if (!rawShopeeText.trim()) return;
    const parsed = parseShopeeDescription(rawShopeeText);

    setForm((prev) => {
      const next = { ...prev };
      const isEditing = Boolean(prev.editingId);

      if (parsed.model_name && !isEditing) {
        next.modelName = parsed.model_name;
        if (!prev.slug) {
          const brandSlugPrefix =
            brands.find((b) => b.id === prev.brandId)?.slug || 'doorlock';
          next.slug = `${brandSlugPrefix}-${parsed.model_name
            .toLowerCase()
            .replace(/[^a-z0-9\s-]/g, '')
            .trim()
            .replace(/\s+/g, '-')}`;
        }
      }
      if (parsed.product_category && !isEditing) {
        next.productCategory = parsed.product_category;
      }
      if (parsed.lock_style && next.productCategory === 'lock') {
        next.lockStyle = parsed.lock_style;
      }
      // ไม่ทับราคาและป้ายโปรโมชั่นเดิมเมื่ออยู่ในโหมดแก้ไข (ป้องกันราคาคูปอง/ส่วนลดในรายละเอียดมาทับราคาจริง)
      if (!isEditing && parsed.price_min !== undefined) {
        next.priceMin = String(parsed.price_min);
      }
      if (!isEditing && parsed.price_with_install !== undefined) {
        next.priceWithInstall =
          parsed.price_with_install !== null ? String(parsed.price_with_install) : '';
      }
      if (parsed.door_types.length > 0 && next.productCategory === 'lock') {
        next.doorTypes = parsed.door_types;
      }
      if (parsed.min_door_thickness_mm !== undefined) {
        next.minThickness = String(parsed.min_door_thickness_mm);
      }
      if (parsed.min_stile_width_mm !== undefined) {
        next.minStile = String(parsed.min_stile_width_mm);
      }
      if (parsed.unlock_methods.length > 0) {
        next.unlockMethods = parsed.unlock_methods;
      }
      if (parsed.battery_type) {
        next.batteryType = parsed.battery_type;
      }
      if (parsed.has_shopee_install !== undefined) {
        next.hasShopeeInstall = parsed.has_shopee_install;
      }
      if (!isEditing && parsed.promo_badge) {
        next.promoBadge = parsed.promo_badge;
      }
      if (parsed.pros.length > 0) {
        next.prosText = parsed.pros.join('\n');
      }
      const cleanedPrevCons = prev.consText
        .split('\n')
        .map((s) => s.trim())
        .filter((s) => s && !s.includes('รอเติมรายละเอียดสเปกเพิ่มเติม'));
      if (parsed.cons_from_reviews.length > 0) {
        next.consText = parsed.cons_from_reviews.join('\n');
      } else if (cleanedPrevCons.length !== prev.consText.split('\n').filter(Boolean).length) {
        next.consText = cleanedPrevCons.join('\n');
      }
      return next;
    });

    const summaryParts = [
      `ปลดล็อค ${parsed.unlock_methods.length} ข้อ`,
      parsed.door_types.length > 0
        ? `ประตู ${parsed.door_types.map((d) => DOOR_TYPE_SHORT_LABELS[d] || d).join(', ')}`
        : 'ไม่พบชนิดประตูในข้อความ (คงค่าเดิม)',
      parsed.min_door_thickness_mm ? `หนา ≥${parsed.min_door_thickness_mm} มม.` : null,
      parsed.min_stile_width_mm ? `ขอบ ≥${parsed.min_stile_width_mm} มม.` : null,
      parsed.battery_type ? `ไฟ: ${parsed.battery_type}` : null,
      `จุดเด่น ${parsed.pros.length} ข้อ`,
      `ข้อสังเกต ${parsed.cons_from_reviews.length} ข้อ`,
    ].filter(Boolean);
    setParserFeedback(`แกะสเปกสำเร็จ (${summaryParts.join(' • ')})`);
  };

  // รับข้อมูลสินค้าที่ส่งตรงมาจาก Chrome Extension (จับคู่ตาม shopee_item_id อัตโนมัติ)
  const applyExtensionPayload = useCallback(
    (payload: {
      shopeeItemId?: string;
      title?: string;
      priceMin?: number | null;
      priceWithInstall?: number | null;
      soldCount?: number | null;
      rawText?: string;
      sourceUrl?: string;
    }) => {
      if (!payload || (!payload.rawText && !payload.title && !payload.shopeeItemId)) return;

      const cleanItemId = String(payload.shopeeItemId || '').trim();
      const rawText = String(payload.rawText || payload.title || '').trim();
      const parsed = rawText ? parseShopeeDescription(rawText) : null;

      const matchedExisting = cleanItemId
        ? products.find((p) => (p.shopee_item_id || '').trim() === cleanItemId)
        : undefined;

      setRawShopeeText(rawText);
      setSaveMessage(null);

      if (matchedExisting) {
        const existingFaqs =
          customFaqsMap[matchedExisting.id] || customFaqsMap[matchedExisting.slug] || [];
        const base = productToFormState(matchedExisting, existingFaqs);
        const next: AdminProductFormState = { ...base };
        const isCsvStub = base.consText.includes('รอเติมรายละเอียดสเปกเพิ่มเติม');

        if (parsed) {
          if (parsed.door_types.length > 0 && base.productCategory === 'lock') {
            next.doorTypes = parsed.door_types;
          }
          if (parsed.min_door_thickness_mm !== undefined) {
            next.minThickness = String(parsed.min_door_thickness_mm);
          }
          if (parsed.min_stile_width_mm !== undefined) {
            next.minStile = String(parsed.min_stile_width_mm);
          }
          if (parsed.unlock_methods.length > 0) {
            // ถ้ารุ่นนี้เป็นโครงร่างจาก CSV ให้แทนที่ด้วยระบบปลดล็อคจริงที่แกะได้ (ไม่ปนค่าเดาเดิม)
            next.unlockMethods = isCsvStub
              ? parsed.unlock_methods
              : Array.from(new Set([...base.unlockMethods, ...parsed.unlock_methods]));
          }
          if (parsed.battery_type) next.batteryType = parsed.battery_type;
          if (parsed.lock_style && base.productCategory === 'lock') {
            next.lockStyle = isCsvStub ? parsed.lock_style : base.lockStyle || parsed.lock_style;
          }
          if (parsed.has_shopee_install) next.hasShopeeInstall = true;
          if (!base.priceWithInstall && parsed.price_with_install) {
            next.priceWithInstall = String(parsed.price_with_install);
          }
          if (parsed.pros.length > 0) {
            if (isCsvStub) {
              next.prosText = parsed.pros.join('\n');
            } else {
              const existingPros = base.prosText
                .split('\n')
                .map((s) => s.trim())
                .filter(Boolean);
              next.prosText = Array.from(new Set([...existingPros, ...parsed.pros])).join('\n');
            }
          }
          const existingCons = base.consText
            .split('\n')
            .map((s) => s.trim())
            .filter((s) => s && !s.includes('รอเติมรายละเอียดสเปกเพิ่มเติม'));
          if (parsed.cons_from_reviews.length > 0) {
            next.consText = Array.from(
              new Set([...existingCons, ...parsed.cons_from_reviews])
            ).join('\n');
          } else {
            next.consText = existingCons.join('\n');
          }
        }

        setForm(next);
        const detailSummary = parsed
          ? [
              `ปลดล็อค ${parsed.unlock_methods.length} ข้อ`,
              parsed.door_types.length > 0
                ? `ประตู ${parsed.door_types.map((d) => DOOR_TYPE_SHORT_LABELS[d] || d).join(', ')}`
                : null,
              parsed.min_door_thickness_mm ? `หนา ≥${parsed.min_door_thickness_mm} มม.` : null,
              parsed.min_stile_width_mm ? `ขอบ ≥${parsed.min_stile_width_mm} มม.` : null,
              parsed.battery_type ? `ไฟ: ${parsed.battery_type}` : null,
            ]
              .filter(Boolean)
              .join(' • ')
          : '';
        setParserFeedback(
          `รับข้อมูลจาก Chrome Extension สำเร็จ! จับคู่รุ่นเดิม: "${matchedExisting.model_name}" (ID: ${cleanItemId}) — คงราคา, ลิงก์ Affiliate และรูป CDN เดิมไว้ครบ${
            detailSummary ? ` (${detailSummary})` : ''
          }`
        );
        setActiveView('edit');
        syncUrlParams('edit', matchedExisting.slug);
        if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      // ไม่พบรุ่นเดิม -> เปิดโหมดเพิ่มสินค้าใหม่และเติมข้อมูลให้ครบ
      const lowerHay = `${payload.title || ''} ${rawText}`.toLowerCase();
      const detectedBrand =
        brands.find(
          (b) =>
            lowerHay.includes(b.slug.toLowerCase()) ||
            lowerHay.includes(b.name.toLowerCase())
        ) || brands[0];
      const next = createEmptyProductForm(detectedBrand?.id || defaultBrandId);
      const brandPrefix = detectedBrand?.slug || 'doorlock';
      const titleCandidate = parsed?.model_name || String(payload.title || '').trim();

      if (cleanItemId) next.shopeeItemId = cleanItemId;
      if (titleCandidate) {
        next.modelName = titleCandidate;
        const asciiSlug = titleCandidate
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, '')
          .trim()
          .replace(/\s+/g, '-')
          .replace(/-+/g, '-');
        next.slug = asciiSlug
          ? asciiSlug.startsWith(brandPrefix)
            ? asciiSlug
            : `${brandPrefix}-${asciiSlug}`
          : cleanItemId
            ? `${brandPrefix}-${cleanItemId}`
            : '';
      }
      if (payload.priceMin && payload.priceMin > 0) {
        next.priceMin = String(Math.round(payload.priceMin));
      } else if (parsed?.price_min !== undefined) {
        next.priceMin = String(parsed.price_min);
      }
      if (payload.priceWithInstall && payload.priceWithInstall > 0) {
        next.priceWithInstall = String(Math.round(payload.priceWithInstall));
      } else if (parsed?.price_with_install) {
        next.priceWithInstall = String(parsed.price_with_install);
      }
      if (payload.soldCount && payload.soldCount > 0) {
        next.soldCount = String(Math.round(payload.soldCount));
      }
      if (parsed) {
        if (parsed.product_category) next.productCategory = parsed.product_category;
        if (parsed.lock_style) next.lockStyle = parsed.lock_style;
        if (parsed.door_types.length > 0) next.doorTypes = parsed.door_types;
        if (parsed.min_door_thickness_mm !== undefined) {
          next.minThickness = String(parsed.min_door_thickness_mm);
        }
        if (parsed.min_stile_width_mm !== undefined) {
          next.minStile = String(parsed.min_stile_width_mm);
        }
        if (parsed.unlock_methods.length > 0) next.unlockMethods = parsed.unlock_methods;
        if (parsed.battery_type) next.batteryType = parsed.battery_type;
        if (parsed.has_shopee_install !== undefined) {
          next.hasShopeeInstall = parsed.has_shopee_install;
        }
        if (parsed.promo_badge) next.promoBadge = parsed.promo_badge;
        if (parsed.pros.length > 0) next.prosText = parsed.pros.join('\n');
        if (parsed.cons_from_reviews.length > 0) {
          next.consText = parsed.cons_from_reviews.join('\n');
        }
      }

      setForm(next);
      setParserFeedback(
        `รับข้อมูลสินค้าใหม่จาก Chrome Extension สำเร็จ!${cleanItemId ? ` (ID: ${cleanItemId})` : ''} — กรุณาวางลิงก์ Affiliate & รูปภาพแล้วกดบันทึก`
      );
      setActiveView('new');
      syncUrlParams('new');
      if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [brands, customFaqsMap, defaultBrandId, products]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // 1) อ่าน payload ที่ Extension ฝากไว้ใน sessionStorage (กรณีเปิดแท็บ /admin ใหม่)
    try {
      const pending = window.sessionStorage.getItem('doorlockspec_ext_import');
      if (pending) {
        window.sessionStorage.removeItem('doorlockspec_ext_import');
        const parsedPayload = JSON.parse(pending);
        applyExtensionPayload(parsedPayload);
      }
    } catch {
      // ignore invalid storage payload
    }

    // 2) รับ Event สดจาก Extension กรณีเปิดแท็บ /admin ค้างไว้อยู่แล้ว
    const handleExtensionEvent = (event: Event) => {
      const customEvent = event as CustomEvent;
      if (customEvent?.detail) {
        try {
          window.sessionStorage.removeItem('doorlockspec_ext_import');
        } catch {
          // ignore
        }
        applyExtensionPayload(customEvent.detail);
      }
    };

    window.addEventListener('doorlockspec-extension-import', handleExtensionEvent);
    return () => {
      window.removeEventListener('doorlockspec-extension-import', handleExtensionEvent);
    };
  }, [applyExtensionPayload]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveMessage(null);

    try {
      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: form.editingId,
          previous_slug: form.editingSlug,
          brand_id: form.brandId,
          model_name: form.modelName,
          slug: form.slug,
          shopee_item_id: form.shopeeItemId || null,
          product_category: form.productCategory,
          lock_style: form.lockStyle || null,
          image_url: form.imageUrl,
          shopee_aff_url: form.shopeeAffUrl,
          price_min: Number(form.priceMin),
          price_with_install: form.priceWithInstall ? Number(form.priceWithInstall) : null,
          door_types: form.doorTypes,
          min_door_thickness_mm: Number(form.minThickness),
          min_stile_width_mm: Number(form.minStile),
          unlock_methods: form.unlockMethods,
          battery_type: form.batteryType,
          has_shopee_install: form.hasShopeeInstall,
          promo_badge: form.promoBadge || null,
          commission_rate: form.commissionRate ? Number(form.commissionRate) : null,
          sold_count: Number(form.soldCount) || 0,
          pros: form.prosText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          cons_from_reviews: form.consText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          is_in_stock: form.isInStock,
          custom_faqs: form.customFaqs
            .map((f) => ({
              question: f.question.trim(),
              answer: f.answer.trim(),
            }))
            .filter((f) => f.question && f.answer),
        }),
      });

      const rawText = await res.text();
      let data: { product?: ProductWithBrand; customFaqs?: FaqItem[]; error?: string } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        // Non-JSON response (e.g. Next.js error page)
      }

      if (!res.ok) {
        setSaveMessage({
          type: 'err',
          text: data?.error || `บันทึกไม่สำเร็จ (HTTP ${res.status})`,
        });
        setSaving(false);
        return;
      }

      if (!data.product) {
        setSaveMessage({
          type: 'err',
          text: 'เซิร์ฟเวอร์ไม่ส่งข้อมูลสินค้ากลับมา กรุณาลองใหม่อีกครั้ง',
        });
        setSaving(false);
        return;
      }

      const savedProduct: ProductWithBrand = data.product;
      const savedFaqs: FaqItem[] = Array.isArray(data.customFaqs)
        ? data.customFaqs
        : form.customFaqs.filter((f) => f.question.trim() && f.answer.trim());

      setCustomFaqsMap((prev) => {
        const next = { ...prev };
        if (savedFaqs.length > 0) {
          next[savedProduct.id] = savedFaqs;
          delete next[savedProduct.slug];
        } else {
          delete next[savedProduct.id];
          delete next[savedProduct.slug];
        }
        return next;
      });
      setProducts((prev) => {
        const exists = prev.some((p) => p.id === savedProduct.id || p.slug === savedProduct.slug);
        if (exists) {
          return prev.map((p) =>
            p.id === savedProduct.id || p.slug === savedProduct.slug ? savedProduct : p
          );
        }
        return [savedProduct, ...prev];
      });
      setForm(productToFormState(savedProduct, savedFaqs));
      setActiveView('edit');
      syncUrlParams('edit', savedProduct.slug);
      setSaveMessage({
        type: 'ok',
        text: `บันทึก "${savedProduct.model_name}" ลง Supabase เรียบร้อยแล้ว!`,
        slug: savedProduct.slug,
      });
    } catch {
      setSaveMessage({
        type: 'err',
        text: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ (กรุณาเช็กว่า npm run dev ยังรันอยู่ แล้วลองกดบันทึกอีกครั้ง)',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: ProductWithBrand) => {
    setDeletingId(p.id);
    setSaveMessage(null);
    try {
      const res = await fetch(`/api/admin/products?id=${encodeURIComponent(p.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveMessage({ type: 'err', text: data?.error || 'ลบสินค้าไม่สำเร็จ' });
        setDeletingId(null);
        return;
      }
      setProducts((prev) => prev.filter((item) => item.id !== p.id));
      if (form.editingId === p.id) {
        setForm(createEmptyProductForm(defaultBrandId));
      }
      setSaveMessage({ type: 'ok', text: `ลบ "${p.model_name}" ออกจาก Supabase แล้ว` });
    } catch {
      setSaveMessage({ type: 'err', text: 'เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์' });
    } finally {
      setDeletingId(null);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    router.refresh();
  };

  const menuItems: {
    id: string;
    label: string;
    badge?: number | string;
    active: boolean;
    onClick: () => void;
    accent?: boolean;
  }[] = [
    {
      id: 'overview',
      label: 'ภาพรวมแดชบอร์ด',
      active: activeView === 'overview',
      onClick: () => navigateView('overview'),
    },
    {
      id: 'featured',
      label: '3 รุ่นแนะนำหน้าแรก',
      badge: 3,
      active: activeView === 'featured',
      onClick: () => navigateView('featured'),
    },
    {
      id: 'products',
      label: 'รายการสินค้าทั้งหมด',
      badge: stats.total,
      active: activeView === 'products' && !onlyUnverified,
      onClick: () =>
        handleOpenProducts({ category: 'all', brandId: 'all', onlyUnverified: false }),
    },
    {
      id: 'incomplete',
      label: 'รุ่นรอเติมสเปก',
      badge: stats.incompleteCount,
      active: activeView === 'products' && onlyUnverified,
      onClick: () => handleOpenProducts({ category: 'all', brandId: 'all', onlyUnverified: true }),
    },
    {
      id: 'new',
      label: '+ เพิ่มสินค้าใหม่',
      active: activeView === 'new',
      onClick: handleOpenNewProduct,
      accent: true,
    },
    {
      id: 'edit',
      label: 'แก้ไขรายละเอียดสินค้า',
      badge: form.editingId ? 'เลือกแล้ว' : undefined,
      active: activeView === 'edit',
      onClick: () => {
        if (!form.editingId && products[0]) {
          handleEditProduct(products[0]);
        } else {
          navigateView('edit', form.editingSlug);
        }
      },
    },
    {
      id: 'brands',
      label: 'จัดการแบรนด์',
      badge: brands.length,
      active: activeView === 'brands',
      onClick: () => navigateView('brands'),
    },
    {
      id: 'comparisons',
      label: 'คู่เปรียบเทียบ (SEO)',
      badge: initialComparisons.length,
      active: activeView === 'comparisons',
      onClick: () => navigateView('comparisons'),
    },
    {
      id: 'guides',
      label: 'คู่มือจัดอันดับ (/guides)',
      badge: initialGuideArticles.length,
      active: activeView === 'guides',
      onClick: () => navigateView('guides'),
    },
    {
      id: 'articles',
      label: 'บทความ & คู่มือ',
      badge: initialWikiArticles.length,
      active: activeView === 'articles',
      onClick: () => navigateView('articles'),
    },
    {
      id: 'ads',
      label: 'แอดโฆษณา & Google',
      badge: ads.length,
      active: activeView === 'ads',
      onClick: () => navigateView('ads'),
    },
    {
      id: 'seo',
      label: 'SEO & Analytics',
      badge: seoSettings.ga4_measurement_id || seoSettings.gtm_container_id ? 'ON' : undefined,
      active: activeView === 'seo',
      onClick: () => navigateView('seo'),
    },
    {
      id: 'media',
      label: 'คลังรูปภาพ',
      active: activeView === 'media',
      onClick: () => navigateView('media'),
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Separated Admin Sidebar / Menu */}
        <aside className="w-full lg:w-72 shrink-0 bg-white border border-hairline rounded-lg p-4 lg:sticky lg:top-20 space-y-4">
          <div className="pb-3 border-b border-hairline">
            <span className="font-mono text-sm font-bold text-shopee uppercase tracking-widest block">
              ADMIN BACK-OFFICE
            </span>
            <h1 className="text-base font-bold text-ink mt-0.5">
              ระบบจัดการสินค้า ({stats.total} ชิ้น)
            </h1>
          </div>

          <nav aria-label="เมนูระบบหลังบ้าน" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1.5">
            {menuItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded text-[15px] font-semibold transition-colors text-left ${
                  item.active
                    ? 'bg-ink text-white'
                    : item.accent
                      ? 'bg-shopee/10 text-shopee hover:bg-shopee hover:text-white'
                      : 'bg-alabaster/60 text-ink hover:bg-sand'
                }`}
              >
                <span className="truncate">{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    className={`font-mono text-sm px-1.5 py-0.5 rounded shrink-0 ${
                      item.active
                        ? 'bg-white/20 text-white'
                        : 'bg-white border border-hairline text-slate-muted'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="pt-3 border-t border-hairline flex lg:flex-col gap-2">
            <Link
              href="/"
              target="_blank"
              className="flex-1 text-center bg-alabaster hover:bg-sand border border-hairline text-ink text-[15px] font-semibold px-3 py-2 rounded transition-colors"
            >
              เปิดดูหน้าเว็บหลัก &rarr;
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex-1 bg-white hover:bg-rose-50 border border-hairline hover:border-rose-200 text-slate-muted hover:text-rose-700 text-[15px] font-semibold px-3 py-2 rounded transition-colors"
            >
              ออกจากระบบ
            </button>
          </div>
        </aside>

        {/* Main Active Menu Content */}
        <div className="flex-1 min-w-0 w-full space-y-6">
          {/* Warning Banner when service_role lacks SQL GRANT */}
          {dbWriteError && (
            <div className="bg-rose-50 border border-rose-300 rounded-lg p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="font-mono text-sm font-bold text-rose-700 uppercase tracking-wider block">
                    SUPABASE PERMISSION CHECK ({dbWriteError})
                  </span>
                  <h2 className="text-base sm:text-base font-bold text-rose-900 mt-0.5">
                    ดูรายการสินค้าได้แล้ว ({stats.total} ชิ้น) — แต่ต้องเปิดสิทธิ์เขียนข้อมูลให้คีย์หลังบ้านก่อนจึงจะกดบันทึก/แก้ไขได้
                  </h2>
                  <p className="text-[15px] text-rose-800 mt-1">
                    คัดลอกคำสั่ง SQL ด้านล่างไปวางใน{' '}
                    <strong>Supabase Dashboard &rarr; SQL Editor &rarr; Run</strong> ครั้งเดียว จากนั้นกดปุ่มรีเฟรชครับ
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopySql}
                    className="bg-rose-700 hover:bg-rose-800 text-white text-[15px] font-semibold px-3 py-1.5 rounded transition-colors"
                  >
                    {copiedSql ? '✓ คัดลอก SQL แล้ว' : 'คัดลอกคำสั่ง SQL'}
                  </button>
                  <button
                    type="button"
                    onClick={() => router.refresh()}
                    className="bg-white hover:bg-rose-100 border border-rose-300 text-rose-900 text-[15px] font-semibold px-3 py-1.5 rounded transition-colors"
                  >
                    รีเฟรชตรวจสิทธิ์
                  </button>
                </div>
              </div>
              <pre className="bg-ink text-white p-3 rounded font-mono text-sm overflow-x-auto leading-relaxed">
                {GRANT_SQL_SNIPPET}
              </pre>
            </div>
          )}

          {activeView === 'overview' && (
            <AdminOverview
              stats={stats}
              products={products}
              wikiArticles={initialWikiArticles}
              shopeeClickStats={initialShopeeClickStats}
              onOpenProducts={handleOpenProducts}
              onOpenNewProduct={handleOpenNewProduct}
              onEditProduct={handleEditProduct}
            />
          )}

          {activeView === 'featured' && (
            <AdminHomeFeaturedManager
              brands={brands}
              products={products}
              initialSettings={homeTopPicks}
              onSettingsChanged={setHomeTopPicks}
            />
          )}

          {activeView === 'products' && (
            <AdminProductTable
              products={products}
              brands={brands}
              searchQuery={searchQuery}
              onSearchQueryChange={setSearchQuery}
              categoryFilter={categoryFilter}
              onCategoryFilterChange={setCategoryFilter}
              brandFilter={brandFilter}
              onBrandFilterChange={setBrandFilter}
              stockFilter={stockFilter}
              onStockFilterChange={setStockFilter}
              onlyUnverified={onlyUnverified}
              onOnlyUnverifiedChange={setOnlyUnverified}
              editingId={form.editingId}
              deletingId={deletingId}
              onEditProduct={handleEditProduct}
              onDeleteProduct={handleDelete}
              onOpenNewProduct={handleOpenNewProduct}
              onProductsImported={setProducts}
            />
          )}

          {(activeView === 'new' || activeView === 'edit') && (
            <AdminProductEditor
              mode={activeView}
              brands={brands}
              products={products}
              form={form}
              setForm={setForm}
              rawShopeeText={rawShopeeText}
              setRawShopeeText={setRawShopeeText}
              parserFeedback={parserFeedback}
              onSmartParse={handleSmartParse}
              onSave={handleSave}
              saving={saving}
              saveMessage={saveMessage}
              onSelectProductToEdit={handleEditProduct}
              onSwitchToNew={handleOpenNewProduct}
              onBackToCatalog={() => navigateView('products')}
            />
          )}

          {activeView === 'brands' && (
            <AdminBrandsManager
              brands={brands}
              products={products}
              bridgeConfigured={initialBridgeConfigured}
              needsBannerColumn={needsBrandBannerColumn}
              onBrandsChanged={setBrands}
              onOpenBrandProducts={(bId) =>
                handleOpenProducts({ category: 'all', brandId: bId, onlyUnverified: false })
              }
              onOpenBrandMedia={(bSlug) => {
                setSelectedMediaBrandSlug(bSlug);
                navigateView('media');
              }}
            />
          )}

          {activeView === 'comparisons' && (
            <AdminComparisonsManager
              products={products}
              initialComparisons={initialComparisons}
            />
          )}

          {activeView === 'guides' && (
            <AdminGuidesManager
              brands={brands}
              products={products}
              initialGuides={initialGuideArticles}
            />
          )}

          {activeView === 'articles' && (
            <AdminArticlesManager
              brands={brands}
              products={products}
              ads={ads}
              initialArticles={initialWikiArticles}
            />
          )}

          {activeView === 'ads' && (
            <AdminAdsManager
              brands={brands}
              products={products}
              initialAds={ads}
              initialGoogleSettings={initialGoogleSettings}
              onAdsChanged={setAds}
            />
          )}

          {activeView === 'seo' && (
            <AdminSeoManager
              brands={brands}
              products={products}
              initialSettings={seoSettings}
              activeSiteUrl={activeSiteUrl}
              onSettingsChanged={setSeoSettings}
            />
          )}

          {activeView === 'media' && (
            <AdminMediaLibrary
              mode="page"
              brands={brands}
              products={products}
              defaultBrandSlug={selectedMediaBrandSlug}
            />
          )}
        </div>
      </div>
    </div>
  );
}
