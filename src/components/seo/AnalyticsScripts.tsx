'use client';

import React, { useEffect } from 'react';
import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { SeoAnalyticsSettings } from '@/lib/seoSettings';

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
    gtag?: (...args: unknown[]) => void;
  }
}

interface AnalyticsScriptsProps {
  settings: SeoAnalyticsSettings;
}

export function AnalyticsScripts({ settings }: AnalyticsScriptsProps) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith('/admin');

  const ga4Id = settings.ga4_measurement_id?.trim() || '';
  const gtmId = settings.gtm_container_id?.trim() || '';
  const shouldLoadExternalScripts = !isAdminRoute && Boolean(ga4Id || gtmId);
  const shouldTrackClicks = !isAdminRoute && settings.track_affiliate_clicks !== false;

  // Automatic Shopee Affiliate click tracking -> Internal Supabase Stats + GA4 & dataLayer
  useEffect(() => {
    if (!shouldTrackClicks) return;

    const handleClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest?.('a') as HTMLAnchorElement | null;
      if (!anchor || !anchor.href) return;

      const href = anchor.href;
      const isGoogleFollow =
        anchor.getAttribute('data-google-follow') === '1' ||
        href.includes('google.com/preferences/source');

      if (isGoogleFollow) {
        const position = anchor.getAttribute('data-follow-position') || 'unknown';
        const gfPayload = {
          event: 'click_google_follow',
          kind: 'google_follow',
          link_url: href,
          link_text: (anchor.textContent || '').trim().slice(0, 120),
          page_path: window.location.pathname,
          position,
        };

        try {
          const bodyStr = JSON.stringify({
            kind: 'google_follow',
            link_url: gfPayload.link_url,
            link_text: gfPayload.link_text,
            page_path: gfPayload.page_path,
            position: gfPayload.position,
          });
          if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
            const blob = new Blob([bodyStr], { type: 'application/json' });
            navigator.sendBeacon('/api/track/shopee-click', blob);
          } else {
            fetch('/api/track/shopee-click', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: bodyStr,
              keepalive: true,
            }).catch(() => {});
          }
        } catch {
          // Never block popup
        }

        if (typeof window.gtag === 'function') {
          window.gtag('event', 'click_google_follow', {
            link_url: gfPayload.link_url,
            link_text: gfPayload.link_text,
            page_path: gfPayload.page_path,
            position: gfPayload.position,
          });
        }
        if (Array.isArray(window.dataLayer)) {
          window.dataLayer.push(gfPayload);
        }
        return;
      }

      const isShopeeAff =
        href.includes('shopee.co.th') ||
        href.includes('s.shopee.co.th') ||
        (anchor.rel || '').toLowerCase().includes('sponsored');

      if (!isShopeeAff) return;

      const productSlugAttr = anchor.getAttribute('data-product-slug') || null;
      const payload = {
        event: 'click_shopee_affiliate',
        link_url: href,
        link_text: (anchor.textContent || '').trim().slice(0, 120),
        page_path: window.location.pathname,
        product_slug: productSlugAttr,
      };

      // 1. Send lightweight beacon to internal Supabase click stats (0ms delay on navigation)
      try {
        const bodyStr = JSON.stringify({
          link_url: payload.link_url,
          link_text: payload.link_text,
          page_path: payload.page_path,
          product_slug: payload.product_slug,
        });
        if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
          const blob = new Blob([bodyStr], { type: 'application/json' });
          navigator.sendBeacon('/api/track/shopee-click', blob);
        } else {
          fetch('/api/track/shopee-click', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: bodyStr,
            keepalive: true,
          }).catch(() => {});
        }
      } catch {
        // Never block outbound navigation
      }

      // 2. Forward to GA4 & GTM dataLayer if connected
      if (typeof window.gtag === 'function') {
        window.gtag('event', 'click_shopee_affiliate', {
          link_url: payload.link_url,
          link_text: payload.link_text,
          page_path: payload.page_path,
        });
      }
      if (Array.isArray(window.dataLayer)) {
        window.dataLayer.push(payload);
      }
    };

    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, [shouldTrackClicks]);

  if (!shouldLoadExternalScripts) return null;

  return (
    <>
      {/* Google Analytics 4 (GA4) */}
      {ga4Id && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4Id)}`}
            strategy="afterInteractive"
          />
          <Script id="doorlockspec-ga4-init" strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${ga4Id.replace(/'/g, '')}', { send_page_view: true });`}
          </Script>
        </>
      )}

      {/* Google Tag Manager (GTM) */}
      {gtmId && (
        <Script id="doorlockspec-gtm-init" strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${gtmId.replace(/'/g, '')}');`}
        </Script>
      )}
    </>
  );
}
