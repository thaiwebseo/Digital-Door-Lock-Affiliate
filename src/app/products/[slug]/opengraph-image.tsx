import { ImageResponse } from 'next/og';
import sharp from 'sharp';
import { fetchProductBySlug } from '@/lib/supabase';
import { DOOR_TYPE_LABELS } from '@/lib/doorLockLabels';
import { resolveMediaUrl } from '@/lib/media';

export const runtime = 'nodejs';
export const revalidate = 3600;
export const alt = 'DoorLockSpec Product Spec Card';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

interface FontEntry {
  name: string;
  data: ArrayBuffer;
  weight: 500 | 700;
  style: 'normal';
}

let cachedFontsPromise: Promise<FontEntry[]> | null = null;

async function loadThaiFonts(): Promise<FontEntry[]> {
  if (cachedFontsPromise) return cachedFontsPromise;

  cachedFontsPromise = (async () => {
    try {
      // Request Google Fonts CSS with a legacy Safari UA so Google returns direct TTF URLs (required by Satori)
      const cssRes = await fetch(
        'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@500;700&display=swap',
        {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1',
          },
          next: { revalidate: 86400 },
        }
      );
      if (!cssRes.ok) return [];
      const css = await cssRes.text();

      const blocks = css.split('@font-face').slice(1);
      const urlsByWeight = new Map<500 | 700, string>();

      for (const block of blocks) {
        const weightMatch = block.match(/font-weight:\s*(\d+)/);
        const urlMatch = block.match(/src:\s*url\((https?:\/\/[^)]+\.(?:ttf|otf))\)/);
        if (!weightMatch || !urlMatch) continue;
        const w = Number(weightMatch[1]);
        if (w === 500 || w === 700) {
          // Prefer Thai / later subset if multiple blocks exist, or take first valid full TTF
          if (!urlsByWeight.has(w)) {
            urlsByWeight.set(w, urlMatch[1]);
          }
        }
      }

      const entries: FontEntry[] = [];
      for (const [weight, url] of urlsByWeight.entries()) {
        const fontRes = await fetch(url, { next: { revalidate: 86400 } });
        if (fontRes.ok) {
          entries.push({
            name: 'IBM Plex Sans Thai',
            data: await fontRes.arrayBuffer(),
            weight,
            style: 'normal',
          });
        }
      }
      return entries;
    } catch {
      return [];
    }
  })();

  const result = await cachedFontsPromise;
  if (result.length === 0) {
    cachedFontsPromise = null;
  }
  return result;
}

async function fetchProductPngDataUri(imageUrl: string | null | undefined): Promise<string | null> {
  const resolved = resolveMediaUrl(imageUrl);
  if (!resolved || !/^https?:\/\//i.test(resolved)) return null;

  try {
    const safeUrl = new URL(resolved).toString();
    const res = await fetch(safeUrl, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    const rawBuf = Buffer.from(await res.arrayBuffer());

    // Convert any WebP/AVIF/JPEG/PNG into a crisp, uncropped 520x520 PNG on pure white background
    try {
      const pngBuf = await sharp(rawBuf)
        .resize(520, 520, {
          fit: 'contain',
          background: { r: 255, g: 255, b: 255, alpha: 1 },
        })
        .png({ compressionLevel: 6 })
        .toBuffer();

      return `data:image/png;base64,${pngBuf.toString('base64')}`;
    } catch {
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (ct.includes('png') || ct.includes('jpeg') || ct.includes('jpg')) {
        return `data:${ct.split(';')[0]};base64,${rawBuf.toString('base64')}`;
      }
      return null;
    }
  } catch {
    return null;
  }
}

function truncateText(text: string, maxLen: number): string {
  const clean = text.trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trim()}…`;
}

export default async function ProductOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [product, fonts] = await Promise.all([fetchProductBySlug(slug), loadThaiFonts()]);

  if (!product) {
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
            background: '#FAF9F6',
            borderTop: '12px solid #EE4D2D',
            color: '#18181B',
            fontFamily: fonts.length > 0 ? '"IBM Plex Sans Thai", sans-serif' : 'sans-serif',
          }}
        >
          <div style={{ fontSize: 48, fontWeight: 700 }}>DOORLOCKSPEC.COM</div>
          <div style={{ fontSize: 26, color: '#52525B', marginTop: 12 }}>
            Digital Door Lock Spec &amp; Buying Guide Thailand
          </div>
        </div>
      ),
      {
        ...size,
        ...(fonts.length > 0 ? { fonts } : {}),
      }
    );
  }

  const productImageUri = await fetchProductPngDataUri(product.image_url);
  const isAccessory = product.product_category === 'accessory';
  const brandName = (product.brand?.name || 'OFFICIAL STORE').toUpperCase();
  const modelTitle = truncateText(product.model_name, 78);
  const fontFamily = fonts.length > 0 ? '"IBM Plex Sans Thai", sans-serif' : 'sans-serif';

  const doorLabels = (product.door_types || [])
    .slice(0, 2)
    .map((dt) => DOOR_TYPE_LABELS[dt] || dt)
    .join(' • ');

  const unlockCount = product.unlock_methods?.length || 0;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          background: '#FAF9F6',
          borderTop: '10px solid #EE4D2D',
          padding: '38px 46px',
          gap: '42px',
          color: '#18181B',
          fontFamily,
        }}
      >
        {/* Left: Full-Frame Sharp Product Image Card (Zero Cropping!) */}
        <div
          style={{
            width: '544px',
            height: '544px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#FFFFFF',
            border: '2px solid #E4E4E7',
            borderRadius: '20px',
            padding: '12px',
            flexShrink: 0,
            boxShadow: '0 8px 24px rgba(24, 24, 27, 0.06)',
          }}
        >
          {productImageUri ? (
            <img
              src={productImageUri}
              alt={product.model_name}
              width={520}
              height={520}
              style={{
                width: '520px',
                height: '520px',
                objectFit: 'contain',
                borderRadius: '12px',
              }}
            />
          ) : (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#71717A',
                fontSize: 28,
                fontWeight: 700,
              }}
            >
              DOORLOCKSPEC
            </div>
          )}
        </div>

        {/* Right: Editorial Spec Summary */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            minWidth: 0,
            paddingTop: '6px',
            paddingBottom: '6px',
          }}
        >
          {/* Top Brand + Site Header */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  background: '#18181B',
                  color: '#FFFFFF',
                  padding: '6px 14px',
                  borderRadius: '8px',
                  fontSize: '18px',
                  fontWeight: 700,
                  letterSpacing: '0.04em',
                }}
              >
                {brandName}
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  fontSize: '19px',
                  fontWeight: 700,
                  color: '#EE4D2D',
                  letterSpacing: '0.03em',
                }}
              >
                DOORLOCKSPEC.COM
              </div>
            </div>

            {/* Product Model Title */}
            <div
              style={{
                fontSize: modelTitle.length > 48 ? '32px' : '38px',
                fontWeight: 700,
                lineHeight: 1.24,
                color: '#18181B',
                display: 'flex',
              }}
            >
              {modelTitle}
            </div>

            {/* Spec Chips */}
            {!isAccessory ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '6px' }}>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <div
                    style={{
                      display: 'flex',
                      background: '#FFFFFF',
                      border: '1.5px solid #E4E4E7',
                      borderRadius: '10px',
                      padding: '8px 14px',
                      fontSize: '20px',
                      fontWeight: 500,
                      color: '#27272A',
                    }}
                  >
                    {`หนาประตู ≥ ${product.min_door_thickness_mm} มม.`}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      background: '#FFFFFF',
                      border: '1.5px solid #E4E4E7',
                      borderRadius: '10px',
                      padding: '8px 14px',
                      fontSize: '20px',
                      fontWeight: 500,
                      color: '#27272A',
                    }}
                  >
                    {`ขอบบังใบ ≥ ${product.min_stile_width_mm} มม.`}
                  </div>
                </div>

                {doorLabels && (
                  <div
                    style={{
                      display: 'flex',
                      fontSize: '20px',
                      color: '#52525B',
                      fontWeight: 500,
                      lineHeight: 1.35,
                    }}
                  >
                    {`รองรับ: ${truncateText(doorLabels, 48)}`}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '2px' }}>
                  {unlockCount > 0 && (
                    <div
                      style={{
                        display: 'flex',
                        background: '#FFF7ED',
                        border: '1.5px solid #FED7AA',
                        color: '#C2410C',
                        borderRadius: '8px',
                        padding: '6px 12px',
                        fontSize: '18px',
                        fontWeight: 700,
                      }}
                    >
                      {`ปลดล็อก ${unlockCount} ระบบ`}
                    </div>
                  )}
                  {product.has_shopee_install && (
                    <div
                      style={{
                        display: 'flex',
                        background: '#F0FDF4',
                        border: '1.5px solid #BBF7D0',
                        color: '#166534',
                        borderRadius: '8px',
                        padding: '6px 12px',
                        fontSize: '18px',
                        fontWeight: 700,
                      }}
                    >
                      มีบริการช่างติดตั้ง
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                <div
                  style={{
                    display: 'flex',
                    background: '#F0FDF4',
                    border: '1.5px solid #BBF7D0',
                    color: '#166534',
                    borderRadius: '8px',
                    padding: '8px 14px',
                    fontSize: '20px',
                    fontWeight: 700,
                  }}
                >
                  อุปกรณ์เสริมแท้จากร้านทางการ Shopee Mall
                </div>
              </div>
            )}
          </div>

          {/* Bottom Price & CTA Strip */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              borderTop: '2px solid #E4E4E7',
              paddingTop: '18px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '18px', color: '#71717A', fontWeight: 500 }}>
                  ราคาอ้างอิงเริ่มต้น (Shopee Mall)
                </span>
                <span style={{ fontSize: '46px', fontWeight: 700, color: '#EE4D2D', lineHeight: 1.1 }}>
                  {`฿${product.price_min.toLocaleString()}`}
                </span>
              </div>

              {product.price_with_install && !isAccessory && (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-end',
                  }}
                >
                  <span style={{ fontSize: '16px', color: '#71717A', fontWeight: 500 }}>
                    พร้อมช่างติดตั้ง
                  </span>
                  <span style={{ fontSize: '28px', fontWeight: 700, color: '#18181B' }}>
                    {`฿${product.price_with_install.toLocaleString()}`}
                  </span>
                </div>
              )}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '18px',
                color: '#52525B',
                fontWeight: 500,
              }}
            >
              <span>สรุปสเปกละเอียด &amp; เช็กความเข้ากันได้ของประตู</span>
              <span style={{ color: '#EE4D2D', fontWeight: 700 }}>อ่านรีวิวเต็ม →</span>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      ...(fonts.length > 0 ? { fonts } : {}),
    }
  );
}
