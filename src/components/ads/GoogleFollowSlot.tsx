import React from 'react';
import {
  GoogleFollowPlacement,
  GoogleFollowPosition,
  GoogleFollowSettings,
} from '@/lib/ads';
import { DEFAULT_SITE_URL, getSiteUrl } from '@/lib/site';
import { fetchGoogleFollowSettings } from '@/lib/supabase';
import { GooglePreferredSourceButton } from './GooglePreferredSourceButton';

interface GoogleFollowSlotProps {
  placement: GoogleFollowPlacement;
  position?: GoogleFollowPosition;
  settings?: GoogleFollowSettings;
  className?: string;
}

function resolveHostname(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname;
  } catch {
    return 'digitaldoorlockth.com';
  }
}

/** Server wrapper checking Admin page + position visibility before rendering Google Follow CTA. */
export async function GoogleFollowSlot({
  placement,
  position = 'bottom',
  settings: providedSettings,
  className = '',
}: GoogleFollowSlotProps) {
  const settings = providedSettings ?? (await fetchGoogleFollowSettings());

  if (
    !settings.enabled ||
    !settings.placements.includes(placement) ||
    !settings.positions.includes(position)
  ) {
    return null;
  }

  const siteHostname = resolveHostname(getSiteUrl());
  const resolvedDomain =
    settings.domain.trim() ||
    (siteHostname === 'localhost' ? resolveHostname(DEFAULT_SITE_URL) : siteHostname);

  return (
    <GooglePreferredSourceButton
      eyebrow={settings.eyebrow}
      headline={settings.headline}
      domain={resolvedDomain}
      position={position}
      compact={position === 'sidebar'}
      className={className}
    />
  );
}
