'use client';

import React, { useState } from 'react';

export interface AccordionItem {
  id: string;
  question: string;
  answer: string;
}

interface AccordionProps {
  items: AccordionItem[];
  allowMultiple?: boolean;
  className?: string;
}

/**
 * 💡 Client Component: Accordion สำหรับส่วน FAQ ตามดีไซน์ Editorial Architectural Precision
 */
export function Accordion({ items, allowMultiple = false, className = '' }: AccordionProps) {
  const [openIds, setOpenIds] = useState<string[]>(items[0] ? [items[0].id] : []);

  const toggleItem = (id: string) => {
    if (allowMultiple) {
      setOpenIds((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      );
    } else {
      setOpenIds((prev) => (prev.includes(id) ? [] : [id]));
    }
  };

  return (
    <div
      className={`bg-white border border-hairline rounded-lg divide-y divide-hairline overflow-hidden ${className}`}
    >
      {items.map((item) => {
        const isOpen = openIds.includes(item.id);
        return (
          <div key={item.id} className="transition-colors">
            <button
              type="button"
              onClick={() => toggleItem(item.id)}
              className="w-full px-5 py-4 text-left flex justify-between items-center gap-4 hover:bg-alabaster transition-colors"
              aria-expanded={isOpen}
            >
              <span className="font-semibold text-ink text-base md:text-base">
                {item.question}
              </span>
              <span
                className={`shrink-0 w-6 h-6 flex items-center justify-center rounded border border-hairline bg-alabaster text-ink text-[15px] transition-transform duration-200 ${
                  isOpen ? 'rotate-180 bg-ink text-white border-ink' : ''
                }`}
              >
                ▾
              </span>
            </button>
            {isOpen && (
              <div className="px-5 pb-5 pt-2 text-slate-muted text-base leading-relaxed border-t border-hairline/70 bg-alabaster/40">
                {item.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
