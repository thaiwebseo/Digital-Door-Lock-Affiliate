'use client';

import React from 'react';

interface GooglePreferredSourceButtonProps {
  eyebrow: string;
  headline: string;
  domain: string;
  position?: string;
  compact?: boolean;
  className?: string;
}

/** Pill CTA styled like Google Follow / Preferred Source, opening Google's source preference popup. */
export function GooglePreferredSourceButton({
  eyebrow,
  headline,
  domain,
  position = 'bottom',
  compact = false,
  className = '',
}: GooglePreferredSourceButtonProps) {
  const targetUrl = `https://www.google.com/preferences/source?q=${encodeURIComponent(domain)}`;

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const width = 520;
    const height = 680;
    const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - width) / 2));
    const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - height) / 2));
    const popup = window.open(
      targetUrl,
      'googlePreferredSourcePopup',
      `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`
    );
    if (!popup) {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className={className}>
      <a
        href={targetUrl}
        target="_blank"
        rel="noopener noreferrer"
        data-google-follow="1"
        data-follow-position={position}
        onClick={handleClick}
        className="block rounded-full p-[1.5px] bg-gradient-to-r from-[#EA4335] via-[#FBBC05] via-[#34A853] to-[#4285F4] shadow-sm hover:shadow transition-shadow group"
      >
        <div
          className={`flex items-center justify-center bg-white group-hover:bg-alabaster rounded-full transition-colors ${
            compact ? 'gap-2.5 px-4 py-2.5' : 'gap-3.5 px-5 py-3'
          }`}
        >
          <svg
            className={compact ? 'w-7 h-7 shrink-0' : 'w-8 h-8 shrink-0'}
            viewBox="0 0 48 48"
            aria-hidden="true"
          >
            <path
              fill="#EA4335"
              d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
            />
            <path
              fill="#4285F4"
              d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
            />
            <path
              fill="#FBBC05"
              d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
            />
            <path
              fill="#34A853"
              d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
            />
          </svg>
          <div className="text-left min-w-0">
            <span className="text-sm text-slate-muted block leading-tight">
              {eyebrow}
            </span>
            <span
              className={`${
                compact ? 'text-[15px]' : 'text-base sm:text-lg'
              } font-bold text-ink leading-snug block`}
            >
              {headline}
            </span>
          </div>
        </div>
      </a>
    </div>
  );
}
