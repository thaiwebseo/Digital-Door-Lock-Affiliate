import { ImageResponse } from 'next/og';
import { fetchSeoAnalyticsSettings } from '@/lib/supabase';

export const revalidate = 3600;
export const alt = 'DoorLockSpec Thailand — Digital Door Lock Spec & Buying Guide 2026';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default async function OpenGraphImage() {
  // หากแอดมินตั้งค่า OG Image เองไว้ใน /admin?view=seo ให้ส่งไฟล์ภาพนั้นกลับทันที
  try {
    const seoSettings = await fetchSeoAnalyticsSettings();
    const customOgUrl = seoSettings.og_image_url?.trim();
    if (customOgUrl && /^https?:\/\//i.test(customOgUrl)) {
      const upstream = await fetch(customOgUrl, { next: { revalidate: 3600 } });
      if (upstream.ok) {
        const buf = await upstream.arrayBuffer();
        const ct = upstream.headers.get('content-type') || 'image/png';
        return new Response(buf, {
          status: 200,
          headers: {
            'Content-Type': ct,
            'Cache-Control': 'public, max-age=3600, s-maxage=3600',
          },
        });
      }
    }
  } catch {
    // Fallback to generated ImageResponse below
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#FAF9F6',
          padding: '64px 72px',
          borderTop: '12px solid #EE4D2D',
          color: '#18181B',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div
            style={{
              width: 68,
              height: 68,
              borderRadius: 12,
              background: '#18181B',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 32,
              fontWeight: 800,
            }}
          >
            DL
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: 30, fontWeight: 800, letterSpacing: '0.06em' }}>
              DOORLOCKSPEC THAILAND
            </div>
            <div style={{ fontSize: 20, color: '#52525B', marginTop: 2 }}>
              Editorial Architectural Precision • Updated 2026
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div
            style={{
              fontSize: 58,
              fontWeight: 800,
              lineHeight: 1.12,
              letterSpacing: '-0.02em',
            }}
          >
            Digital Door Lock Spec Lab &amp; Buying Guide
          </div>
          <div style={{ fontSize: 26, color: '#52525B', lineHeight: 1.4 }}>
            Door Thickness • Mortise 6068 • Stile Width • Official Shopee Mall Pricing
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '2px solid #E4E4E7',
            paddingTop: 24,
            fontSize: 22,
            fontWeight: 700,
          }}
        >
          <div style={{ display: 'flex', gap: 18, color: '#18181B' }}>
            <span>Wooden &amp; HDF</span>
            <span>•</span>
            <span>Sliding Narrow</span>
            <span>•</span>
            <span>Frameless Glass</span>
            <span>•</span>
            <span>Outdoor IP65</span>
          </div>
          <div style={{ color: '#EE4D2D' }}>LOCKGUIDE.TH</div>
        </div>
      </div>
    ),
    { ...size }
  );
}
