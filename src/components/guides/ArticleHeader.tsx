import React from 'react';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { Badge } from '@/components/ui/Badge';

interface ArticleHeaderProps {
  title: string;
  subtitle?: string;
  slug: string;
  updatedAt: string;
}

export function ArticleHeader({
  title,
  subtitle,
  slug,
  updatedAt,
}: ArticleHeaderProps) {
  return (
    <header className="border-b border-hairline pb-8 my-2">
      <Breadcrumbs
        items={[
          { label: 'คู่มือและจัดอันดับ', href: '/guides' },
          { label: title, href: `/guides/${slug}` },
        ]}
      />

      <div className="flex flex-wrap items-center gap-2 my-3">
        <Badge variant="neutral">คู่มือจัดอันดับอุปกรณ์สมาร์ทโฮม 2026</Badge>
        <Badge variant="shopee">อัปเดตราคาล่าสุด: {updatedAt}</Badge>
        <Badge variant="brand">คัดจากสเปกจริง &amp; ยอดนิยม Shopee Mall</Badge>
      </div>

      <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-ink tracking-tight leading-tight max-w-4xl">
        {title}
      </h1>

      {subtitle && (
        <p className="mt-3 text-base sm:text-lg text-slate-muted leading-relaxed max-w-3xl">
          {subtitle}
        </p>
      )}

      {/* E-E-A-T Editorial Basis Card */}
      <div className="mt-6 bg-white border border-hairline rounded-lg p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-full bg-ink text-white flex items-center justify-center font-mono font-bold text-sm shrink-0">
            SPEC
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-base text-ink">
                ทีมรวบรวมและวิเคราะห์สเปก DoorLockSpec
              </span>
              <span className="font-mono text-sm bg-[#F0FDF4] text-[#166534] border border-[#BBF7D0] font-semibold px-2 py-0.5 rounded-full">
                ✓ Spec &amp; Shopee Data
              </span>
            </div>
            <p className="text-[15px] text-slate-muted mt-0.5">
              สรุปผลการประเมินเชิงเทคนิคจากสเปกโรงงาน เงื่อนไขความหนาประตู และความนิยมบนร้านทางการ Shopee Mall
            </p>
          </div>
        </div>

        <div className="font-mono text-sm bg-alabaster border border-hairline px-3 py-1.5 rounded text-slate-muted self-end sm:self-center shrink-0">
          SPEC INDEX 2026
        </div>
      </div>

      {/* Editorial Disclosure */}
      <div className="mt-3 px-4 py-2.5 bg-sand/70 border border-hairline rounded text-[15px] text-slate-muted flex items-start sm:items-center gap-2">
        <span className="font-mono text-sm text-shopee font-bold shrink-0 uppercase">
          Disclosure:
        </span>
        <span>
          เว็บไซต์นี้ได้รับค่าตอบแทนเมื่อท่านสั่งซื้อผ่านลิงก์ Shopee โดยไม่มีค่าใช้จ่ายเพิ่มเติมแก่ท่าน ข้อมูลทุกรุ่นสรุปตามสเปกเครื่องจริงและความนิยมบน Shopee Mall
        </span>
      </div>
    </header>
  );
}
