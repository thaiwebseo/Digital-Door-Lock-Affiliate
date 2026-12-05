'use client';

import React, { useEffect, useState } from 'react';

interface ShareButtonsProps {
  url: string;
  title: string;
  label?: string;
  compact?: boolean;
  className?: string;
}

export function ShareButtons({
  url,
  title,
  label = 'แชร์หน้านี้:',
  compact = false,
  className = '',
}: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      setCanNativeShare(true);
    }
  }, []);

  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  const facebookHref = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
  const lineHref = `https://social-plugins.line.me/lineit/share?url=${encodedUrl}&text=${encodedTitle}`;
  const xHref = `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`;

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(url);
      } else {
        const input = document.createElement('input');
        input.value = url;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleNativeShare = async () => {
    try {
      await navigator.share({ title, url });
    } catch {
      // User dismissed share sheet
    }
  };

  const btnBase = compact
    ? 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs sm:text-sm font-semibold transition-colors'
    : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-sm font-semibold transition-colors';

  return (
    <div
      className={`flex flex-wrap items-center gap-2 ${
        compact ? '' : 'bg-white border border-hairline rounded-lg px-4 py-3'
      } ${className}`}
    >
      {label && (
        <span className="text-sm font-semibold text-slate-muted mr-1 whitespace-nowrap">
          {label}
        </span>
      )}

      {/* Facebook */}
      <a
        href={facebookHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="แชร์ไปยัง Facebook"
        className={`${btnBase} bg-[#1877F2] hover:bg-[#1465D1] text-white`}
      >
        <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.52 1.49-3.91 3.78-3.91 1.1 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.44 2.91h-2.34V22c4.78-.76 8.43-4.92 8.43-9.94z" />
        </svg>
        <span>Facebook</span>
      </a>

      {/* LINE */}
      <a
        href={lineHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="แชร์ไปยัง LINE"
        className={`${btnBase} bg-[#06C755] hover:bg-[#05B14C] text-white`}
      >
        <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63h2.386c.346 0 .627.285.627.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63.346 0 .628.285.628.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.282.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314" />
        </svg>
        <span>LINE</span>
      </a>

      {/* X (Twitter) */}
      <a
        href={xHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="แชร์ไปยัง X"
        className={`${btnBase} bg-ink hover:bg-zinc-800 text-white`}
      >
        <svg className="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
        <span>X</span>
      </a>

      {/* Copy Link */}
      <button
        type="button"
        onClick={handleCopy}
        className={`${btnBase} border ${
          copied
            ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#166534]'
            : 'bg-alabaster hover:bg-sand border-hairline text-ink'
        }`}
      >
        {copied ? (
          <>
            <svg className="w-4 h-4 stroke-current shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2.2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
            <span>คัดลอกลิงก์แล้ว</span>
          </>
        ) : (
          <>
            <svg className="w-4 h-4 stroke-current shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} aria-hidden="true">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
              />
            </svg>
            <span>คัดลอกลิงก์</span>
          </>
        )}
      </button>

      {/* Native Mobile Share (when supported) */}
      {canNativeShare && (
        <button
          type="button"
          onClick={handleNativeShare}
          className={`${btnBase} bg-white hover:bg-alabaster border border-hairline text-ink`}
        >
          <svg className="w-4 h-4 stroke-current shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} aria-hidden="true">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8M16 6l-4-4-4 4M12 2v13"
            />
          </svg>
          <span>แชร์อื่นๆ</span>
        </button>
      )}
    </div>
  );
}
