'use client';

import React, { useState } from 'react';
import { Brand, ProductWithBrand } from '@/types/database';
import {
  DEFAULT_META_DESCRIPTION,
  DEFAULT_META_TITLE,
  SeoAnalyticsSettings,
} from '@/lib/seoSettings';
import { resolveMediaUrl } from '@/lib/media';
import { AdminImageField } from './AdminImageField';

interface AdminSeoManagerProps {
  brands: Brand[];
  products: ProductWithBrand[];
  initialSettings: SeoAnalyticsSettings;
  activeSiteUrl: string;
  onSettingsChanged?: (next: SeoAnalyticsSettings) => void;
}

export function AdminSeoManager({
  brands,
  products,
  initialSettings,
  activeSiteUrl,
  onSettingsChanged,
}: AdminSeoManagerProps) {
  const [ga4Id, setGa4Id] = useState(initialSettings.ga4_measurement_id || '');
  const [gtmId, setGtmId] = useState(initialSettings.gtm_container_id || '');
  const [googleVerify, setGoogleVerify] = useState(
    initialSettings.google_site_verification || ''
  );
  const [bingVerify, setBingVerify] = useState(initialSettings.bing_site_verification || '');
  const [ogImageUrl, setOgImageUrl] = useState(initialSettings.og_image_url || '');
  const [siteLogoUrl, setSiteLogoUrl] = useState(initialSettings.site_logo_url || '');
  const [faviconUrl, setFaviconUrl] = useState(initialSettings.favicon_url || '');
  const [metaTitle, setMetaTitle] = useState(initialSettings.meta_title || '');
  const [metaDescription, setMetaDescription] = useState(initialSettings.meta_description || '');
  const [trackAffiliateClicks, setTrackAffiliateClicks] = useState(
    initialSettings.track_affiliate_clicks !== false
  );

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const cleanOrigin = activeSiteUrl.replace(/\/+$/, '');
  const quickEndpoints = [
    { key: 'sitemap', label: 'XML Sitemap (ส่งใน Google Search Console)', url: `${cleanOrigin}/sitemap.xml` },
    { key: 'robots', label: 'Robots.txt (สิทธิ์ Bot & AI Crawler)', url: `${cleanOrigin}/robots.txt` },
    { key: 'llms', label: 'llms.txt (AI / GEO Discovery)', url: `${cleanOrigin}/llms.txt` },
  ];

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      setCopiedKey(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/seo-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          settings: {
            ga4_measurement_id: ga4Id,
            gtm_container_id: gtmId,
            google_site_verification: googleVerify,
            bing_site_verification: bingVerify,
            og_image_url: ogImageUrl,
            site_logo_url: siteLogoUrl,
            favicon_url: faviconUrl,
            meta_title: metaTitle,
            meta_description: metaDescription,
            track_affiliate_clicks: trackAffiliateClicks,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data?.error || 'บันทึกไม่สำเร็จ' });
        return;
      }
      if (data?.settings) {
        setGa4Id(data.settings.ga4_measurement_id || '');
        setGtmId(data.settings.gtm_container_id || '');
        setGoogleVerify(data.settings.google_site_verification || '');
        setBingVerify(data.settings.bing_site_verification || '');
        setOgImageUrl(data.settings.og_image_url || '');
        setSiteLogoUrl(data.settings.site_logo_url || '');
        setFaviconUrl(data.settings.favicon_url || '');
        setMetaTitle(data.settings.meta_title || '');
        setMetaDescription(data.settings.meta_description || '');
        setTrackAffiliateClicks(data.settings.track_affiliate_clicks !== false);
        onSettingsChanged?.(data.settings);
      }
      setFeedback({
        type: 'ok',
        text: 'บันทึกการตั้งค่า SEO & Analytics เรียบร้อยแล้ว! มีผลทั่วทั้งเว็บไซต์ทันที (ไม่โหลดสคริปต์ในหน้า /admin)',
      });
    } catch {
      setFeedback({ type: 'err', text: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์เพื่อบันทึกได้' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="bg-white border border-hairline rounded-lg p-5 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm font-bold text-shopee uppercase tracking-widest">
            SEO &amp; ANALYTICS INTEGRATION
          </span>
          <span
            className={`font-mono text-xs font-bold px-2 py-0.5 rounded ${
              ga4Id || gtmId ? 'bg-[#DCFCE7] text-[#166534]' : 'bg-sand text-ink'
            }`}
          >
            {ga4Id || gtmId ? 'Analytics เชื่อมต่อแล้ว' : 'ยังไม่ใส่รหัส Analytics'}
          </span>
          {googleVerify && (
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#DCFCE7] text-[#166534]">
              ✓ GSC Meta Tag พร้อมแล้ว
            </span>
          )}
        </div>
        <h2 className="text-lg font-bold text-ink">
          เชื่อมต่อ Google Search Console, Google Analytics 4 และ Bing Webmaster
        </h2>
        <p className="text-[15px] text-slate-muted leading-relaxed">
          วางโค้ดยืนยันและ Measurement ID ที่นี่ได้ทันทีโดยไม่ต้องแก้โค้ด (และรองรับ Environment Variables บน Vercel เป็นค่าสำรองด้วย) สคริปต์โหลดแบบ <code className="bg-alabaster px-1 rounded">afterInteractive</code> เพื่อไม่ให้หน่วงความเร็วเว็บ
        </p>
      </section>

      {/* Main Form */}
      <form
        onSubmit={handleSave}
        className="bg-white border border-hairline rounded-lg p-5 sm:p-6 space-y-6 text-[15px]"
      >
        {/* 0A. Meta Title & Meta Description + Google SERP Preview */}
        <div className="space-y-4">
          <div className="pb-2 border-b border-hairline">
            <span className="font-mono text-xs font-bold text-shopee uppercase tracking-widest block">
              BASIC SEO • META TITLE &amp; DESCRIPTION
            </span>
            <h3 className="text-base font-bold text-ink">
              Meta Title และ Meta Description หลักของเว็บไซต์ (หน้าแรก &amp; ค่าเริ่มต้น)
            </h3>
            <p className="text-xs text-slate-muted mt-0.5">
              แสดงบนผลการค้นหา Google และเวลาแชร์ลิงก์หน้าแรก (หากเว้นว่างจะใช้ค่าเริ่มต้นของระบบ)
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="font-semibold text-ink">Meta Title</label>
                <span
                  className={`font-mono text-xs ${
                    (metaTitle || DEFAULT_META_TITLE).length > 65
                      ? 'text-amber-700 font-semibold'
                      : 'text-slate-muted'
                  }`}
                >
                  {(metaTitle || DEFAULT_META_TITLE).length} ตัวอักษร (แนะนำ 50–65)
                </span>
              </div>
              <input
                type="text"
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                placeholder={DEFAULT_META_TITLE}
                className="w-full px-3 py-2 border border-hairline rounded bg-alabaster text-ink"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="font-semibold text-ink">Meta Description</label>
                <span
                  className={`font-mono text-xs ${
                    (metaDescription || DEFAULT_META_DESCRIPTION).length > 165
                      ? 'text-amber-700 font-semibold'
                      : 'text-slate-muted'
                  }`}
                >
                  {(metaDescription || DEFAULT_META_DESCRIPTION).length} ตัวอักษร (แนะนำ 120–160)
                </span>
              </div>
              <textarea
                rows={3}
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                placeholder={DEFAULT_META_DESCRIPTION}
                className="w-full p-3 border border-hairline rounded bg-alabaster text-ink leading-relaxed"
              />
            </div>

            {/* Live Google SERP Preview */}
            <div className="p-4 rounded-lg bg-alabaster border border-hairline space-y-1.5">
              <span className="font-mono text-xs font-bold text-slate-muted uppercase block mb-2">
                ตัวอย่างการแสดงผลบน Google Search:
              </span>
              <div className="flex items-center gap-2">
                <img
                  src={resolveMediaUrl(faviconUrl) || '/icon'}
                  alt="Favicon Preview"
                  className="w-6 h-6 rounded-full border border-hairline bg-white object-contain p-0.5 shrink-0"
                />
                <div className="leading-tight min-w-0">
                  <div className="text-xs font-semibold text-ink">DoorLockSpec Thailand</div>
                  <div className="text-[11px] font-mono text-slate-muted truncate">
                    {cleanOrigin}
                  </div>
                </div>
              </div>
              <div className="text-lg font-medium text-[#1a0dab] leading-snug line-clamp-1 pt-0.5">
                {metaTitle.trim() || DEFAULT_META_TITLE}
              </div>
              <div className="text-sm text-[#4d5156] leading-relaxed line-clamp-2">
                {metaDescription.trim() || DEFAULT_META_DESCRIPTION}
              </div>
            </div>
          </div>
        </div>

        {/* 0B. Site Logo & Favicon */}
        <div className="space-y-4 pt-4 border-t border-hairline">
          <div className="pb-2 border-b border-hairline flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-mono text-xs font-bold text-shopee uppercase tracking-widest block">
                BRANDING • LOGO &amp; FAVICON
              </span>
              <h3 className="text-base font-bold text-ink">
                โลโก้เว็บไซต์ (Header / Footer) และ Favicon (ไอคอนแท็บเบราว์เซอร์)
              </h3>
              <p className="text-xs text-slate-muted mt-0.5">
                อัปโหลดไฟล์ PNG / WebP / SVG ได้ทันที (เว้นว่างจะใช้โลโก้ตัวอักษร DL อัตโนมัติ)
              </p>
            </div>
            <a
              href="/icon"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold text-shopee hover:underline shrink-0"
            >
              เปิดดู /icon ปัจจุบัน &rarr;
            </a>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <AdminImageField
              label="โลโก้เว็บไซต์ (แนะนำ PNG พื้นหลังโปร่งใส สูง 80–120 px)"
              value={siteLogoUrl}
              onChange={setSiteLogoUrl}
              brands={brands}
              products={products}
              brandSlug="site"
              slugHint="site-logo"
              placeholder="https://thaimediacdn.com/doorlock/site/logo.png"
              variant="square"
            />

            <AdminImageField
              label="Favicon &amp; Apple Touch Icon (แนะนำสี่เหลี่ยม 512×512 หรือ 180×180 px)"
              value={faviconUrl}
              onChange={setFaviconUrl}
              brands={brands}
              products={products}
              brandSlug="site"
              slugHint="site-favicon"
              placeholder="https://thaimediacdn.com/doorlock/site/favicon.png"
              variant="square"
            />
          </div>
        </div>

        {/* 0C. Default OG Image (Social Share Cover 1200x630) */}
        <div className="space-y-4 pt-4 border-t border-hairline">
          <div className="pb-2 border-b border-hairline flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-mono text-xs font-bold text-shopee uppercase tracking-widest block">
                OPEN GRAPH • SOCIAL SHARE IMAGE
              </span>
              <h3 className="text-base font-bold text-ink">
                ภาพ OG Image หลักของเว็บไซต์ (แนะนำขนาด 1200 × 630 px)
              </h3>
              <p className="text-xs text-slate-muted mt-0.5">
                แสดงเวลาแชร์ลิงก์หน้าแรก/หน้าหมวดหมู่ลง Facebook, LINE หรือ X (ส่วนหน้าสินค้าแต่ละรุ่นจะใช้รูปสินค้านั้นเอง) • หากเว้นว่างจะใช้ภาพ OG อัตโนมัติของระบบ
              </p>
            </div>
            <a
              href="/opengraph-image"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold text-shopee hover:underline shrink-0"
            >
              เปิดดู /opengraph-image ปัจจุบัน &rarr;
            </a>
          </div>

          <AdminImageField
            label="อัปโหลดหรือเลือกรูป OG Image (PNG / JPG / WebP ขนาด 1200×630)"
            value={ogImageUrl}
            onChange={setOgImageUrl}
            brands={brands}
            products={products}
            brandSlug="site"
            slugHint="og-image-cover"
            placeholder="https://thaimediacdn.com/doorlock/site/og-image.png (เว้นว่างเพื่อใช้ภาพอัตโนมัติ)"
            variant="banner"
          />

          {/* Live Social Share Card Preview */}
          <div className="p-3.5 rounded-lg bg-alabaster border border-hairline space-y-2">
            <span className="font-mono text-xs font-bold text-slate-muted uppercase">
              ตัวอย่างเวลาแชร์ลิงก์ลง Facebook / LINE:
            </span>
            <div className="max-w-md rounded-lg overflow-hidden border border-hairline bg-white shadow-sm">
              <div className="aspect-[1200/630] bg-sand overflow-hidden">
                <img
                  src={resolveMediaUrl(ogImageUrl) || '/opengraph-image'}
                  alt="OG Image Preview"
                  className="w-full h-full object-cover block"
                />
              </div>
              <div className="p-3 border-t border-hairline">
                <div className="font-mono text-[11px] text-slate-muted uppercase truncate">
                  {cleanOrigin.replace(/^https?:\/\//i, '')}
                </div>
                <div className="font-bold text-sm text-ink line-clamp-1 mt-0.5">
                  {metaTitle.trim() || DEFAULT_META_TITLE}
                </div>
                <div className="text-xs text-slate-muted line-clamp-1 mt-0.5">
                  {metaDescription.trim() || DEFAULT_META_DESCRIPTION}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 1. Search Console Verification */}
        <div className="space-y-4 pt-4 border-t border-hairline">
          <div className="pb-2 border-b border-hairline">
            <span className="font-mono text-xs font-bold text-shopee uppercase tracking-widest block">
              STEP 1 • SEARCH ENGINE VERIFICATION
            </span>
            <h3 className="text-base font-bold text-ink">
              ยืนยันความเป็นเจ้าของโดเมน (Google Search Console &amp; Bing / ChatGPT Search)
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="font-semibold text-ink block mb-1">
                Google Search Console Verification Code (HTML Meta Tag)
              </label>
              <input
                type="text"
                value={googleVerify}
                onChange={(e) => setGoogleVerify(e.target.value)}
                placeholder='วางเฉพาะรหัส หรือวางเต็มๆ <meta name="google-site-verification" content="..." /> ก็ได้'
                className="w-full px-3 py-2 font-mono text-sm border border-hairline rounded bg-alabaster text-ink"
              />
              <span className="text-xs text-slate-muted block mt-1">
                ระบบจะตัดเฉพาะค่า <code>content</code> ไปใส่ใน <code>&lt;head&gt;</code> ให้อัตโนมัติ (หรือใช้ยืนยันแบบ DNS TXT Record ที่ผู้ให้บริการโดเมนก็ได้)
              </span>
            </div>

            <div>
              <label className="font-semibold text-ink block mb-1">
                Bing Webmaster Verification Code (msvalidate.01 — ช่วยให้ ChatGPT Search &amp; Bing เก็บข้อมูลเร็วขึ้น)
              </label>
              <input
                type="text"
                value={bingVerify}
                onChange={(e) => setBingVerify(e.target.value)}
                placeholder='วางเฉพาะรหัส หรือวาง <meta name="msvalidate.01" content="..." /> (ไม่บังคับ)'
                className="w-full px-3 py-2 font-mono text-sm border border-hairline rounded bg-alabaster text-ink"
              />
            </div>
          </div>
        </div>

        {/* 2. Google Analytics 4 & GTM */}
        <div className="space-y-4 pt-4 border-t border-hairline">
          <div className="pb-2 border-b border-hairline">
            <span className="font-mono text-xs font-bold text-shopee uppercase tracking-widest block">
              STEP 2 • TRAFFIC &amp; AFFILIATE CLICK TRACKING
            </span>
            <h3 className="text-base font-bold text-ink">
              Google Analytics 4 (GA4) และ Google Tag Manager (GTM)
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-semibold text-ink block mb-1">
                Google Analytics 4 Measurement ID
              </label>
              <input
                type="text"
                value={ga4Id}
                onChange={(e) => setGa4Id(e.target.value)}
                placeholder="เช่น G-XXXXXXXXXX"
                className="w-full px-3 py-2 font-mono text-sm border border-hairline rounded bg-alabaster text-ink"
              />
              <span className="text-xs text-slate-muted block mt-1">
                ดูได้ใน GA4 &rarr; Admin &rarr; Data Streams &rarr; Measurement ID
              </span>
            </div>

            <div>
              <label className="font-semibold text-ink block mb-1">
                Google Tag Manager Container ID (ไม่บังคับ)
              </label>
              <input
                type="text"
                value={gtmId}
                onChange={(e) => setGtmId(e.target.value)}
                placeholder="เช่น GTM-XXXXXXX"
                className="w-full px-3 py-2 font-mono text-sm border border-hairline rounded bg-alabaster text-ink"
              />
              <span className="text-xs text-slate-muted block mt-1">
                หากใช้ GA4 ผ่าน GTM แล้ว สามารถเว้นช่อง GA4 ด้านซ้ายว่างไว้เพื่อไม่ให้ยิงซ้ำ
              </span>
            </div>
          </div>

          <label className="flex items-start gap-2.5 p-3.5 rounded-lg border border-hairline bg-alabaster cursor-pointer">
            <input
              type="checkbox"
              checked={trackAffiliateClicks}
              onChange={(e) => setTrackAffiliateClicks(e.target.checked)}
              className="accent-shopee w-4 h-4 mt-0.5 shrink-0"
            />
            <div>
              <span className="font-semibold text-ink block">
                ติดตามยอดคลิกลิงก์ Shopee Affiliate อัตโนมัติ (GA4 Event:{' '}
                <code className="font-mono text-shopee">click_shopee_affiliate</code>)
              </span>
              <span className="text-xs text-slate-muted block mt-0.5">
                ทุกครั้งที่ผู้เยี่ยมชมกดปุ่มไป Shopee บนหน้าเว็บ ระบบจะส่งชื่อปุ่ม, ลิงก์ปลายทาง และหน้าที่คลิกเข้า GA4 / dataLayer ให้ทันที (ไม่เก็บคลิกในหน้า /admin)
              </span>
            </div>
          </label>
        </div>

        {/* Save Bar */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex-1 min-w-[220px]">
            {feedback && (
              <div
                className={`text-sm font-semibold px-3 py-2 rounded border ${
                  feedback.type === 'ok'
                    ? 'bg-[#DCFCE7] border-[#BBF7D0] text-[#166534]'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
              >
                {feedback.type === 'ok' ? '✓ ' : '⚠ '}
                {feedback.text}
              </div>
            )}
          </div>
          <button
            type="submit"
            disabled={saving}
            className="bg-shopee hover:bg-shopee-hover disabled:opacity-60 text-white font-bold text-[15px] px-6 py-2.5 rounded transition-colors shrink-0"
          >
            {saving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า SEO & Analytics'}
          </button>
        </div>
      </form>

      {/* Launch Checklist & Quick Copy URLs */}
      <section className="bg-white border border-hairline rounded-lg p-5 space-y-4">
        <div>
          <span className="font-mono text-xs font-bold text-shopee uppercase tracking-widest block">
            DOMAIN LAUNCH CHECKLIST
          </span>
          <h3 className="text-base font-bold text-ink mt-0.5">
            เช็กลิสต์ตอนผูกโดเมนจริง (โดเมนปัจจุบันในระบบ: <code className="font-mono text-shopee">{cleanOrigin}</code>)
          </h3>
          <p className="text-sm text-slate-muted mt-0.5">
            ตั้งค่า <code className="bg-alabaster px-1 rounded">NEXT_PUBLIC_SITE_URL</code> บน Vercel เป็นโดเมนจริงของคุณก่อน แล้วส่งลิงก์ด้านล่างใน Google Search Console / Bing Webmaster:
          </p>
        </div>

        <div className="space-y-2">
          {quickEndpoints.map((ep) => (
            <div
              key={ep.key}
              className="p-3 rounded border border-hairline bg-alabaster flex flex-wrap items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-muted">{ep.label}</div>
                <div className="font-mono text-sm text-ink font-semibold truncate">{ep.url}</div>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(ep.key, ep.url)}
                className="px-3 py-1.5 rounded border border-hairline bg-white hover:border-ink text-xs font-semibold text-ink shrink-0"
              >
                {copiedKey === ep.key ? '✓ คัดลอกแล้ว' : 'คัดลอก URL'}
              </button>
            </div>
          ))}
        </div>

        <div className="p-3.5 rounded bg-[#FFFBEB] border border-[#FDE68A] text-sm text-[#78350F] space-y-1">
          <div className="font-bold">ตัวแปร ENV บน Vercel ที่รองรับ (เผื่อตั้งค่าไว้ระดับเซิร์ฟเวอร์):</div>
          <div className="font-mono text-xs leading-relaxed">
            NEXT_PUBLIC_SITE_URL • NEXT_PUBLIC_GA_MEASUREMENT_ID • NEXT_PUBLIC_GTM_ID •
            NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION • NEXT_PUBLIC_BING_SITE_VERIFICATION
          </div>
        </div>
      </section>
    </div>
  );
}
