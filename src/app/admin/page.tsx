import React from 'react';
import { Metadata } from 'next';
import {
  getAdminConfigStatus,
  getSupabaseAdminClient,
  verifyAdminSessionCookie,
} from '@/lib/adminAuth';
import { getSupabaseClient } from '@/lib/supabase';
import { AdminLoginForm } from '@/components/admin/AdminLoginForm';
import { AdminDashboard } from '@/components/admin/AdminDashboard';
import { AdminView } from '@/components/admin/adminTypes';
import { getHostingerBridgeConfig } from '@/lib/hostingerBridge';
import { articleRowToComparison, ComparisonWithMeta } from '@/lib/compareArticles';
import {
  DEFAULT_GUIDES,
  GUIDE_SILO,
  GuideWithMeta,
  articleRowToGuide,
  mergeGuideArticles,
} from '@/lib/guideArticles';
import { articleRowToWiki, WikiWithMeta } from '@/lib/wikiArticles';
import {
  AdBannerItem,
  GOOGLE_SETTINGS_SLUG,
  articleRowToAdBanner,
  articleRowToGoogleSettings,
} from '@/lib/ads';
import {
  HOME_TOP_PICKS_SLUG,
  articleRowToHomeTopPicks,
} from '@/lib/homeFeatured';
import {
  BRAND_STORE_LINKS_SLUG,
  articleRowToBrandStoreLinks,
  attachStoreLinkToBrand,
} from '@/lib/brandStoreLinks';
import {
  PRODUCT_CUSTOM_FAQS_SLUG,
  articleRowToProductCustomFaqs,
} from '@/lib/productFaqs';
import {
  SEO_ANALYTICS_SETTINGS_SLUG,
  articleRowToSeoSettings,
} from '@/lib/seoSettings';
import {
  SHOPEE_CLICK_STATS_SILO,
  SHOPEE_CLICK_STATS_SLUG,
  articleRowToShopeeClickStats,
} from '@/lib/shopeeClicks';
import { getSiteUrl } from '@/lib/site';
import { Article, Brand, ProductWithBrand } from '@/types/database';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Admin Back-Office | DoorLockSpec',
  robots: {
    index: false,
    follow: false,
  },
};

const VALID_VIEWS: AdminView[] = [
  'overview',
  'featured',
  'products',
  'new',
  'edit',
  'brands',
  'comparisons',
  'guides',
  'articles',
  'ads',
  'seo',
  'media',
];

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; slug?: string }>;
}) {
  const resolvedSearchParams = await searchParams;
  const rawView = resolvedSearchParams?.view;
  const initialView: AdminView = VALID_VIEWS.includes(rawView as AdminView)
    ? (rawView as AdminView)
    : 'overview';
  const initialEditSlug = resolvedSearchParams?.slug || null;
  const configStatus = getAdminConfigStatus();

  // 1. กรณียังไม่ได้ตั้งค่า ENV ฝั่ง Server (Supabase Service Role Key / Admin Password)
  if (!configStatus.isReady) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-white border border-hairline rounded-lg p-6 sm:p-8 space-y-5">
          <div>
            <span className="font-mono text-sm font-bold text-shopee uppercase tracking-widest block mb-1">
              ADMIN SETUP REQUIRED
            </span>
            <h1 className="text-2xl font-bold text-ink">
              ตั้งค่าคีย์ความปลอดภัยก่อนเปิดใช้งานหลังบ้าน
            </h1>
            <p className="text-[15px] sm:text-base text-slate-muted mt-2 leading-relaxed">
              เพื่อความปลอดภัย ไม่ให้บุคคลภายนอกแอบแก้ไขสินค้าใน Supabase ได้ ระบบหลังบ้านจำเป็นต้องใช้คีย์ฝั่ง Server 2 ตัวในไฟล์ <code className="bg-alabaster px-1.5 py-0.5 rounded border border-hairline">.env.local</code>:
            </p>
          </div>

          <div className="bg-ink text-white p-4 rounded font-mono text-[15px] space-y-1.5 overflow-x-auto">
            <div className="text-slate-400"># เพิ่ม 2 บรรทัดนี้ต่อท้ายในไฟล์ .env.local</div>
            <div>SUPABASE_SERVICE_ROLE_KEY=วาง_Secret_หรือ_service_role_key_จาก_Supabase</div>
            <div>ADMIN_SECRET_PASSWORD=ตั้งรหัสผ่านเข้าหลังบ้านของคุณ</div>
          </div>

          <div className="text-[15px] text-slate-muted space-y-1.5">
            <p>
              <strong>วิธีดูค่า <code>SUPABASE_SERVICE_ROLE_KEY</code>:</strong> เข้า Supabase Dashboard &rarr; <strong>Project Settings &rarr; API Keys</strong> &rarr; กดคัดลอกคีย์ช่อง <strong>Secret key</strong> (หรือ <code>service_role</code>)
            </p>
            <p>
              <strong>ยังขาดตัวแปร:</strong>{' '}
              <span className="text-shopee font-mono font-semibold">
                {configStatus.missing.join(', ')}
              </span>
            </p>
          </div>
        </div>
      </div>
    );
  }

  // 2. ตรวจสอบการ Login ผ่าน Signed HTTP-only Cookie
  const isAuthed = await verifyAdminSessionCookie();
  if (!isAuthed) {
    return <AdminLoginForm />;
  }

  // 3. โหลดข้อมูลสินค้าและแบรนด์ทั้งหมดจาก Supabase ด้วยสิทธิ์ Admin
  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return <AdminLoginForm />;
  }

  const [
    brandsRes,
    productsRes,
    bannerColCheck,
    compareRes,
    guidesRes,
    wikiRes,
    adsRes,
    googleSettingsRes,
    homeTopPicksRes,
    brandStoreLinksRes,
    productCustomFaqsRes,
    seoSettingsRes,
    shopeeClicksRes,
  ] = await Promise.all([
    supabase.from('brands').select('*').order('name', { ascending: true }),
    supabase
      .from('products')
      .select('*, brand:brands(*)')
      .order('sold_count', { ascending: false }),
    supabase.from('brands').select('banner_url').limit(1),
    supabase
      .from('articles')
      .select('*')
      .eq('silo', 'compare')
      .order('updated_at', { ascending: false }),
    supabase
      .from('articles')
      .select('*')
      .eq('silo', GUIDE_SILO)
      .order('updated_at', { ascending: false }),
    supabase
      .from('articles')
      .select('*')
      .eq('silo', 'wiki')
      .order('updated_at', { ascending: false }),
    supabase
      .from('articles')
      .select('*')
      .eq('silo', 'ad_banner')
      .order('updated_at', { ascending: false }),
    supabase
      .from('articles')
      .select('*')
      .eq('silo', 'site_settings')
      .eq('slug', GOOGLE_SETTINGS_SLUG)
      .maybeSingle(),
    supabase
      .from('articles')
      .select('*')
      .eq('silo', 'site_settings')
      .eq('slug', HOME_TOP_PICKS_SLUG)
      .maybeSingle(),
    supabase
      .from('articles')
      .select('*')
      .eq('silo', 'site_settings')
      .eq('slug', BRAND_STORE_LINKS_SLUG)
      .maybeSingle(),
    supabase
      .from('articles')
      .select('*')
      .eq('silo', 'site_settings')
      .eq('slug', PRODUCT_CUSTOM_FAQS_SLUG)
      .maybeSingle(),
    supabase
      .from('articles')
      .select('*')
      .eq('silo', 'site_settings')
      .eq('slug', SEO_ANALYTICS_SETTINGS_SLUG)
      .maybeSingle(),
    supabase
      .from('articles')
      .select('*')
      .eq('silo', SHOPEE_CLICK_STATS_SILO)
      .eq('slug', SHOPEE_CLICK_STATS_SLUG)
      .maybeSingle(),
  ]);

  const brandStoreLinksMap = articleRowToBrandStoreLinks(
    (brandStoreLinksRes.data as Article | null) || null
  );
  const initialProductCustomFaqsMap = articleRowToProductCustomFaqs(
    (productCustomFaqsRes.data as Article | null) || null
  );
  const initialSeoSettings = articleRowToSeoSettings(
    (seoSettingsRes.data as Article | null) || null,
    false
  );
  const initialShopeeClickStats = articleRowToShopeeClickStats(
    (shopeeClicksRes.data as Article | null) || null
  );
  let brands = ((brandsRes.data as Brand[]) || []).map((b) =>
    attachStoreLinkToBrand(b, brandStoreLinksMap)
  );
  let products = (productsRes.data as ProductWithBrand[]) || [];
  const initialComparisons = ((compareRes.data as Article[]) || [])
    .map(articleRowToComparison)
    .filter((item): item is ComparisonWithMeta => Boolean(item));
  const dbGuides = ((guidesRes.data as Article[]) || [])
    .map(articleRowToGuide)
    .filter((item): item is GuideWithMeta => Boolean(item));
  const initialGuideArticles = mergeGuideArticles(dbGuides, DEFAULT_GUIDES);
  const initialWikiArticles = ((wikiRes.data as Article[]) || [])
    .map(articleRowToWiki)
    .filter((item): item is WikiWithMeta => Boolean(item));
  const initialAds = ((adsRes.data as Article[]) || [])
    .map(articleRowToAdBanner)
    .filter((item): item is AdBannerItem => Boolean(item))
    .sort((a, b) => a.sort_order - b.sort_order);
  const initialGoogleSettings = articleRowToGoogleSettings(
    (googleSettingsRes.data as Article | null) || null
  );
  const initialHomeTopPicks = articleRowToHomeTopPicks(
    (homeTopPicksRes.data as Article | null) || null
  );
  const adminDbError = brandsRes.error?.message || productsRes.error?.message || null;
  const bannerErrMsg = (bannerColCheck.error?.message || '').toLowerCase();
  const needsBrandBannerColumn = Boolean(
    bannerColCheck.error &&
      (bannerColCheck.error.code === '42703' ||
        bannerColCheck.error.code === 'PGRST204' ||
        bannerErrMsg.includes('banner_url'))
  );

  // หาก service_role ยังติด permission denied ให้ Fallback ไปใช้ public read client อ่านรายการสินค้ามาโชว์ในแดชบอร์ดได้ก่อน
  if (adminDbError && products.length === 0) {
    const publicClient = getSupabaseClient();
    if (publicClient) {
      const [pubBrands, pubProducts] = await Promise.all([
        publicClient.from('brands').select('*').order('name', { ascending: true }),
        publicClient
          .from('products')
          .select('*, brand:brands(*)')
          .order('sold_count', { ascending: false }),
      ]);
      if (pubBrands.data) brands = pubBrands.data as Brand[];
      if (pubProducts.data) products = pubProducts.data as ProductWithBrand[];
    }
  }

  return (
    <AdminDashboard
      initialBrands={brands}
      initialProducts={products}
      initialComparisons={initialComparisons}
      initialGuideArticles={initialGuideArticles}
      initialWikiArticles={initialWikiArticles}
      initialAds={initialAds}
      initialGoogleSettings={initialGoogleSettings}
      initialHomeTopPicks={initialHomeTopPicks}
      initialProductCustomFaqsMap={initialProductCustomFaqsMap}
      initialSeoSettings={initialSeoSettings}
      initialShopeeClickStats={initialShopeeClickStats}
      activeSiteUrl={getSiteUrl()}
      dbWriteError={adminDbError}
      initialView={initialView}
      initialEditSlug={initialEditSlug}
      initialBridgeConfigured={getHostingerBridgeConfig().isConfigured}
      needsBrandBannerColumn={needsBrandBannerColumn}
    />
  );
}
