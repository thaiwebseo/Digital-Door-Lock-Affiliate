'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { MAIN_NAV_LINKS } from '@/lib/navigation';

export function MobileNavMenu() {
  const [open, setOpen] = useState(false);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="เปิดเมนูนำทาง"
        className="p-2 rounded border border-hairline bg-white hover:bg-sand text-ink transition-colors"
      >
        {open ? (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        )}
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full bg-white border-b border-hairline shadow-md px-4 py-4 z-50">
          <nav aria-label="Mobile Navigation" className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {MAIN_NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="px-3.5 py-2.5 rounded border border-hairline bg-alabaster hover:bg-sand text-[15px] font-semibold text-ink transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </div>
  );
}
