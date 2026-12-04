import React from 'react';

export interface BadgeProps {
  children: React.ReactNode;
  variant?: 'neutral' | 'success' | 'warning' | 'danger' | 'brand' | 'shopee' | 'ink';
  size?: 'sm' | 'md';
  className?: string;
}

export function Badge({
  children,
  variant = 'neutral',
  size = 'sm',
  className = '',
}: BadgeProps) {
  const sizeStyles = {
    sm: 'px-2.5 py-0.5 text-sm',
    md: 'px-3 py-1 text-[15px]',
  };

  const variantStyles = {
    neutral: 'bg-sand text-ink border border-hairline',
    success: 'bg-[#F0FDF4] text-[#166534] border border-[#BBF7D0]',
    warning: 'bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A]',
    danger: 'bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]',
    brand: 'bg-alabaster text-ink border border-hairline',
    shopee: 'bg-[#FDEEEB] text-shopee border border-shopee/25 font-semibold',
    ink: 'bg-ink text-white border border-ink font-semibold',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 font-mono font-medium rounded whitespace-nowrap tracking-wide ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
