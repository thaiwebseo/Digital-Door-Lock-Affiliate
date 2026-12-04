import React from 'react';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
      <div className="bg-white border border-hairline rounded-lg p-8 md:p-12 text-center space-y-6">
        <span className="inline-block font-mono text-sm font-bold text-shopee bg-shopee/10 px-3 py-1 rounded-full uppercase tracking-widest">
          ERROR 404 • PAGE NOT FOUND
        </span>

        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-ink tracking-tight">
          ไม่พบหน้าที่คุณกำลังค้นหา
        </h1>

        <p className="text-base text-slate-muted leading-relaxed max-w-xl mx-auto">
          ลิงก์นี้อาจถูกย้าย เปลี่ยนชื่อรุ่นสินค้า หรือยังไม่ได้เผยแพร่ คุณสามารถเลือกดูรุ่นแนะนำหรือใช้เครื่องมือคัดกรองด้านล่างแทนได้ครับ
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="bg-ink hover:bg-neutral-800 text-white font-semibold text-[15px] px-5 py-2.5 rounded transition-colors"
          >
            กลับหน้าแรก
          </Link>
          <Link
            href="/guides/best-digital-door-locks-condo"
            className="bg-shopee hover:bg-shopee-hover text-white font-semibold text-[15px] px-5 py-2.5 rounded transition-colors"
          >
            ดู 10 อันดับยอดนิยม &rarr;
          </Link>
          <Link
            href="/compare"
            className="bg-alabaster hover:bg-sand border border-hairline text-ink font-semibold text-[15px] px-5 py-2.5 rounded transition-colors"
          >
            เปรียบเทียบรุ่น
          </Link>
          <Link
            href="/wiki"
            className="bg-alabaster hover:bg-sand border border-hairline text-ink font-semibold text-[15px] px-5 py-2.5 rounded transition-colors"
          >
            คลังความรู้ &amp; คู่มือ
          </Link>
        </div>
      </div>
    </div>
  );
}
