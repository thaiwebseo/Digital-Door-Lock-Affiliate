import React from 'react';
import { AdBannerItem, AdPlacement } from '@/lib/ads';
import { fetchAdBanners } from '@/lib/supabase';
import { resolveMediaUrl } from '@/lib/media';

interface AdBannerGridProps {
  ads: AdBannerItem[];
  isSidebar?: boolean;
  className?: string;
}

/** Pure banner grid shared by both AdSlot placements and inline [AD] article shortcodes. */
export function AdBannerGrid({
  ads,
  isSidebar = false,
  className = '',
}: AdBannerGridProps) {
  if (ads.length === 0) {
    return null;
  }

  const gridClass = isSidebar
    ? 'grid grid-cols-1 gap-4'
    : ads.length > 1
      ? 'grid grid-cols-1 sm:grid-cols-2 gap-4'
      : 'grid grid-cols-1 gap-4';

  return (
    <aside aria-label="พื้นที่โฆษณาและประชาสัมพันธ์" className={className}>
      <div className={gridClass}>
        {ads.map((ad) => (
          <a
            key={ad.id}
            href={ad.link_url}
            target="_blank"
            rel="sponsored nofollow noopener"
            aria-label={ad.title}
            className="group relative block bg-white border border-hairline hover:border-ink/40 rounded-lg overflow-hidden shadow-sm transition-all"
          >
            {ad.badge_text && (
              <span className="absolute top-2 right-2 z-10 bg-white/90 backdrop-blur-sm text-ink/80 font-mono text-xs font-bold px-1.5 py-0.5 rounded border border-hairline">
                {ad.badge_text}
              </span>
            )}
            <img
              src={resolveMediaUrl(ad.image_url) || ''}
              alt={ad.title}
              className="w-full h-auto block object-cover group-hover:opacity-95 transition-opacity"
              loading="lazy"
              decoding="async"
            />
          </a>
        ))}
      </div>
    </aside>
  );
}

interface AdSlotProps {
  placement: AdPlacement;
  ads?: AdBannerItem[];
  className?: string;
}

/** Server Component rendering active PR/ad banners assigned to a specific placement. */
export async function AdSlot({ placement, ads, className = '' }: AdSlotProps) {
  const matchingAds = ads
    ? ads.filter((ad) => ad.is_active && ad.placements.includes(placement))
    : await fetchAdBanners({ placement, activeOnly: true });

  return (
    <AdBannerGrid
      ads={matchingAds}
      isSidebar={placement === 'article_sidebar'}
      className={className}
    />
  );
}
