import React from 'react';

export interface AffiliateButtonProps {
  href: string;
  children?: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'shopee' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  trackingSubId?: string;
  className?: string;
}

/**
 * 🔒 PROJECT RULE COMPLIANCE:
 * ทุกลิงก์ Affiliate ต้องมี rel="sponsored nofollow noopener" และ target="_blank" เสมอ
 */
export function AffiliateButton({
  href,
  children = 'เช็คราคาและโปรโมชั่นบน Shopee',
  variant = 'shopee',
  size = 'md',
  fullWidth = false,
  trackingSubId,
  className = '',
}: AffiliateButtonProps) {
  const finalUrl = trackingSubId
    ? `${href}${href.includes('?') ? '&' : '?'}sub_id=${encodeURIComponent(trackingSubId)}`
    : href;

  const baseStyles =
    'inline-flex items-center justify-center font-semibold rounded transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 active:translate-y-px';

  const sizeStyles = {
    sm: 'px-3 py-1.5 text-[15px] gap-1.5',
    md: 'px-4 py-2.5 text-[15px] sm:text-base gap-2',
    lg: 'px-6 py-3.5 text-base gap-2',
  };

  const variantStyles = {
    shopee: 'bg-shopee hover:bg-shopee-hover text-white focus:ring-shopee',
    primary: 'bg-ink hover:bg-neutral-800 text-white focus:ring-ink',
    secondary: 'bg-sand hover:bg-hairline text-ink border border-hairline focus:ring-ink',
    outline: 'bg-white hover:bg-ink hover:text-white text-ink border border-ink focus:ring-ink',
  };

  const widthStyle = fullWidth ? 'w-full' : '';

  return (
    <a
      href={finalUrl}
      target="_blank"
      rel="sponsored nofollow noopener"
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${widthStyle} ${className}`}
    >
      <svg
        className="w-4 h-4 shrink-0 fill-current"
        viewBox="0 0 24 24"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M19.5 7.05h-2.58A4.92 4.92 0 0 0 12 2.5a4.92 4.92 0 0 0-4.92 4.55H4.5A2.5 2.5 0 0 0 2 9.55v10A2.5 2.5 0 0 0 4.5 22h15a2.5 2.5 0 0 0 2.5-2.45v-10a2.5 2.5 0 0 0-2.5-2.5zM12 4.5a2.92 2.92 0 0 1 2.9 2.55H9.1A2.92 2.92 0 0 1 12 4.5zm8 15a.5.5 0 0 1-.5.5h-15a.5.5 0 0 1-.5-.5v-10a.5.5 0 0 1 .5-.5h15a.5.5 0 0 1 .5.5z" />
      </svg>
      <span>{children}</span>
    </a>
  );
}
