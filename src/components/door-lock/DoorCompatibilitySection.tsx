'use client';

import React, { useState, useMemo } from 'react';
import { ProductWithBrand, DoorTypeOption, UnlockMethodOption } from '@/types/database';
import { productMatchesDoorType } from '@/lib/doorLockLabels';
import { RankedProductCard } from '@/components/door-lock/RankedProductCard';

interface DoorCompatibilitySectionProps {
  products: ProductWithBrand[];
  className?: string;
}

type DoorFilterType = 'all' | DoorTypeOption;
type InstallFilterType = 'all' | 'with_install';
type UnlockFilterType = 'all' | '3d_face' | 'otp_remote';

export function DoorCompatibilitySection({
  products,
  className = '',
}: DoorCompatibilitySectionProps) {
  const [doorType, setDoorType] = useState<DoorFilterType>('all');
  const [installOption, setInstallOption] = useState<InstallFilterType>('all');
  const [unlockOption, setUnlockOption] = useState<UnlockFilterType>('all');

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      if (doorType !== 'all' && !productMatchesDoorType(product.door_types, doorType)) {
        return false;
      }
      if (installOption === 'with_install' && !product.has_shopee_install) {
        return false;
      }
      if (unlockOption !== 'all' && !product.unlock_methods.includes(unlockOption as UnlockMethodOption)) {
        return false;
      }
      return true;
    });
  }, [products, doorType, installOption, unlockOption]);

  const hasActiveFilters =
    doorType !== 'all' || installOption !== 'all' || unlockOption !== 'all';

  const resetFilters = () => {
    setDoorType('all');
    setInstallOption('all');
    setUnlockOption('all');
  };

  return (
    <section className={`my-10 ${className}`}>
      {/* Interactive Filter Pill Bar — Editorial Light Architectural Surface */}
      <div className="bg-white border border-hairline rounded-lg p-5 md:p-6 mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-hairline">
          <div>
            <span className="font-mono text-sm font-semibold text-shopee uppercase tracking-widest block mb-1">
              INTERACTIVE SPEC FILTER
            </span>
            <h3 className="text-lg md:text-xl font-bold tracking-tight text-ink">
              กรองเฉพาะรุ่นที่ติดตั้งกับประตูบ้านคุณได้จริง
            </h3>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-[15px] font-semibold text-shopee hover:underline self-start sm:self-center"
            >
              ล้างตัวกรองทั้งหมด
            </button>
          )}
        </div>

        {/* 3 Filter Dimensions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-5">
          {/* 1. Door Type */}
          <div>
            <label className="font-mono text-sm font-semibold uppercase tracking-wider text-slate-muted block mb-2">
              1. ประเภทบานประตู
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'all', label: 'ทั้งหมด' },
                { id: 'wooden', label: 'บานเปิด/ไม้' },
                { id: 'sliding', label: 'บานเลื่อน' },
                { id: 'sliding_double', label: 'เลื่อนคู่(ชนกลาง)' },
                { id: 'sliding_single', label: 'เลื่อนเดี่ยว(ชนริม)' },
                { id: 'swing', label: 'บานสวิง' },
                { id: 'glass', label: 'กระจกเปลือย' },
                { id: 'outdoor', label: 'ภายนอกกันน้ำ' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDoorType(opt.id as DoorFilterType)}
                  className={`px-3 py-2 text-[15px] font-semibold rounded border transition-colors ${
                    doorType === opt.id
                      ? 'bg-ink text-white border-ink'
                      : 'bg-alabaster hover:bg-sand text-ink border-hairline'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Installation Service */}
          <div>
            <label className="font-mono text-sm font-semibold uppercase tracking-wider text-slate-muted block mb-2">
              2. บริการช่างติดตั้ง
            </label>
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => setInstallOption('all')}
                className={`px-3 py-2 text-[15px] font-semibold rounded border transition-colors text-left ${
                  installOption === 'all'
                    ? 'bg-ink text-white border-ink'
                    : 'bg-alabaster hover:bg-sand text-ink border-hairline'
                }`}
              >
                ทั้งหมด (รวมเครื่องเปล่า)
              </button>
              <button
                type="button"
                onClick={() => setInstallOption('with_install')}
                className={`px-3 py-2 text-[15px] font-semibold rounded border transition-colors text-left flex items-center justify-between ${
                  installOption === 'with_install'
                    ? 'bg-ink text-white border-ink'
                    : 'bg-alabaster hover:bg-sand text-ink border-hairline'
                }`}
              >
                <span>มีช่างติดตั้งใน Shopee</span>
                <span className="font-mono text-sm text-shopee">แนะนำ</span>
              </button>
            </div>
          </div>

          {/* 3. Unlock Method */}
          <div>
            <label className="font-mono text-sm font-semibold uppercase tracking-wider text-slate-muted block mb-2">
              3. ระบบปลดล็อคสำคัญ
            </label>
            <div className="flex flex-col gap-1.5">
              {[
                { id: 'all', label: 'ทั้งหมด (ทุกระบบ)' },
                { id: '3d_face', label: 'สแกนใบหน้า 3D (Hands-Free)' },
                { id: 'otp_remote', label: 'ส่งรหัส OTP ผ่านแอป' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setUnlockOption(opt.id as UnlockFilterType)}
                  className={`px-3 py-2 text-[15px] font-semibold rounded border transition-colors text-left ${
                    unlockOption === opt.id
                      ? 'bg-ink text-white border-ink'
                      : 'bg-alabaster hover:bg-sand text-ink border-hairline'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Summary Bar */}
        <div className="mt-5 pt-4 border-t border-hairline flex items-center justify-between text-[15px] text-slate-muted">
          <span>
            แสดงผล <strong className="font-mono text-ink">{filteredProducts.length}</strong> จากทั้งหมด{' '}
            {products.length} รุ่น
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-shopee" />
            <span>คัดกรองเฉพาะสินค้าศูนย์ไทย</span>
          </span>
        </div>
      </div>

      {/* Ranked Product Cards */}
      <div className="space-y-8">
        {filteredProducts.length > 0 ? (
          filteredProducts.map((product, index) => (
            <RankedProductCard
              key={product.id}
              product={product}
              rank={index + 1}
              highlightTitle={
                index === 0
                  ? "THE WIRECUTTER CHOICE 2026"
                  : index === 1
                  ? 'BEST SMART HOME PICK'
                  : index === 2
                  ? 'SECURITY GRADE'
                  : undefined
              }
            />
          ))
        ) : (
          <div className="text-center py-14 bg-white border border-dashed border-hairline rounded-lg p-6">
            <h4 className="text-base font-bold text-ink">
              ไม่พบรุ่นที่ตรงกับเงื่อนไขตัวกรองที่คุณเลือก
            </h4>
            <p className="text-[15px] text-slate-muted max-w-md mx-auto mt-1 mb-4">
              ลองปรับลดเงื่อนไข หรือกดล้างตัวกรองเพื่อดูรายการกลอนประตูดิจิตอลทั้งหมด
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="bg-ink hover:bg-neutral-800 text-white font-semibold text-[15px] px-4 py-2.5 rounded transition-colors"
            >
              ล้างตัวกรองทั้งหมด
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
