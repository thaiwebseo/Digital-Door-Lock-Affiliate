'use client';

import React, { useState } from 'react';

export interface FilterState {
  doorType: string;
  maxBudget: number;
  needWaterproof: boolean;
  selectedUnlockMethods: string[];
}

interface FilterSidebarProps {
  onFilterChange?: (filters: FilterState) => void;
  className?: string;
}

const unlockOptions = [
  { id: 'fingerprint', label: 'สแกนลายนิ้วมือ' },
  { id: 'face_recognition', label: 'สแกนใบหน้า 3D' },
  { id: 'mobile_app', label: 'ปลดล็อคผ่านแอป / WiFi' },
  { id: 'rfid_card', label: 'คีย์การ์ด' },
  { id: 'one_time_pin', label: 'รหัสชั่วคราว Airbnb' },
];

export function FilterSidebar({ onFilterChange, className = '' }: FilterSidebarProps) {
  const [doorType, setDoorType] = useState<string>('all');
  const [maxBudget, setMaxBudget] = useState<number>(25000);
  const [needWaterproof, setNeedWaterproof] = useState<boolean>(false);
  const [selectedUnlockMethods, setSelectedUnlockMethods] = useState<string[]>([]);

  const handleMethodToggle = (id: string) => {
    const updated = selectedUnlockMethods.includes(id)
      ? selectedUnlockMethods.filter((item) => item !== id)
      : [...selectedUnlockMethods, id];
    setSelectedUnlockMethods(updated);
    notifyChange({ selectedUnlockMethods: updated });
  };

  const notifyChange = (override?: Partial<FilterState>) => {
    if (!onFilterChange) return;
    onFilterChange({
      doorType: override?.doorType ?? doorType,
      maxBudget: override?.maxBudget ?? maxBudget,
      needWaterproof: override?.needWaterproof ?? needWaterproof,
      selectedUnlockMethods: override?.selectedUnlockMethods ?? selectedUnlockMethods,
    });
  };

  return (
    <div className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm ${className}`}>
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 mb-4">
        <h4 className="font-bold text-slate-900 dark:text-slate-100 text-base">
          🔍 กรองรุ่นที่ตรงกับประตูของคุณ
        </h4>
        <button
          type="button"
          onClick={() => {
            setDoorType('all');
            setMaxBudget(25000);
            setNeedWaterproof(false);
            setSelectedUnlockMethods([]);
            if (onFilterChange) {
              onFilterChange({
                doorType: 'all',
                maxBudget: 25000,
                needWaterproof: false,
                selectedUnlockMethods: [],
              });
            }
          }}
          className="text-[15px] text-amber-600 hover:text-amber-700 font-medium"
        >
          ล้างตัวกรอง
        </button>
      </div>

      {/* 1. ประเภทประตู (สำคัญที่สุด) */}
      <div className="mb-5">
        <label className="text-[15px] font-semibold uppercase tracking-wider text-slate-500 block mb-2">
          1. ชนิดบานประตูของคุณ
        </label>
        <select
          value={doorType}
          onChange={(e) => {
            setDoorType(e.target.value);
            notifyChange({ doorType: e.target.value });
          }}
          className="w-full text-base bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
        >
          <option value="all">ทุกประเภทประตู</option>
          <option value="wooden-door">ประตูไม้ทั่วไป / บานเปิดทุกประเภท / คอนโด</option>
          <option value="sliding-door">ประตูบานเลื่อน / อะลูมิเนียมกรอบแคบ</option>
          <option value="sliding_double">ประตูบานเลื่อนคู่ (ชนกลาง)</option>
          <option value="sliding_single">ประตูบานเลื่อนเดี่ยว (ชนริม)</option>
          <option value="swing">ประตูบานสวิง</option>
          <option value="glass-door">ประตูกระจกบานเปลือย (ไม่ต้องเจาะ)</option>
          <option value="outdoor-door">ประตูรั้วภายนอก / ทนแดดกันฝน</option>
        </select>
      </div>

      {/* 2. งบประมาณสูงสุด */}
      <div className="mb-5">
        <div className="flex justify-between items-center mb-1.5">
          <label className="text-[15px] font-semibold uppercase tracking-wider text-slate-500">
            2. งบประมาณสูงสุด
          </label>
          <span className="text-base font-bold text-[#EE4D2D]">
            ฿{maxBudget.toLocaleString()}
          </span>
        </div>
        <input
          type="range"
          min={2500}
          max={35000}
          step={500}
          value={maxBudget}
          onChange={(e) => {
            const val = Number(e.target.value);
            setMaxBudget(val);
            notifyChange({ maxBudget: val });
          }}
          className="w-full accent-[#EE4D2D] cursor-pointer"
        />
        <div className="flex justify-between text-sm text-slate-400 mt-1">
          <span>฿2,500</span>
          <span>฿35,000+</span>
        </div>
      </div>

      {/* 3. ฟังก์ชันปลดล็อคที่ต้องการ */}
      <div className="mb-5">
        <label className="text-[15px] font-semibold uppercase tracking-wider text-slate-500 block mb-2">
          3. ระบบปลดล็อคที่จำเป็น
        </label>
        <div className="space-y-2">
          {unlockOptions.map((opt) => (
            <label
              key={opt.id}
              className="flex items-center gap-2.5 text-[15px] text-slate-700 dark:text-slate-300 cursor-pointer select-none"
            >
              <input
                type="checkbox"
                checked={selectedUnlockMethods.includes(opt.id)}
                onChange={() => handleMethodToggle(opt.id)}
                className="rounded border-slate-300 text-amber-600 focus:ring-amber-500 w-4 h-4"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* 4. ติดตั้งภายนอก / ทนฝน */}
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
        <label className="flex items-center gap-2.5 text-[15px] text-slate-700 dark:text-slate-300 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={needWaterproof}
            onChange={(e) => {
              setNeedWaterproof(e.target.checked);
              notifyChange({ needWaterproof: e.target.checked });
            }}
            className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
          />
          <span className="font-medium text-slate-900 dark:text-slate-100">
            ต้องกันน้ำกันฝน (IP65 / ติดตั้งนอกชายคา)
          </span>
        </label>
      </div>
    </div>
  );
}
