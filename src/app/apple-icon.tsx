import { ImageResponse } from 'next/og';
import { fetchSeoAnalyticsSettings } from '@/lib/supabase';

export const revalidate = 3600;
export const size = {
  width: 180,
  height: 180,
};

export const contentType = 'image/png';

export default async function AppleIcon() {
  try {
    const seoSettings = await fetchSeoAnalyticsSettings();
    const customFavicon = seoSettings.favicon_url?.trim();
    if (customFavicon && /^https?:\/\//i.test(customFavicon)) {
      const upstream = await fetch(customFavicon, { next: { revalidate: 3600 } });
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
    // Fallback to generated icon
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#18181B',
          borderRadius: 36,
          color: '#FFFFFF',
          borderBottom: '16px solid #EE4D2D',
        }}
      >
        <div
          style={{
            fontSize: 82,
            fontWeight: 800,
            letterSpacing: '-0.04em',
            lineHeight: 1,
          }}
        >
          DL
        </div>
        <div
          style={{
            fontSize: 20,
            fontWeight: 700,
            color: '#EE4D2D',
            marginTop: 6,
            letterSpacing: '0.16em',
          }}
        >
          SPEC
        </div>
      </div>
    ),
    { ...size }
  );
}
