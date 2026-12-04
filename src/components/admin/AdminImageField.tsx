'use client';

import React, { useRef, useState } from 'react';
import { Brand, ProductWithBrand } from '@/types/database';
import { resolveMediaUrl } from '@/lib/media';
import { AdminMediaLibrary } from './AdminMediaLibrary';

interface AdminImageFieldProps {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  brands: Brand[];
  products: ProductWithBrand[];
  brandSlug: string;
  slugHint?: string;
  placeholder?: string;
  variant?: 'square' | 'banner';
}

export function AdminImageField({
  label,
  value,
  onChange,
  brands,
  products,
  brandSlug,
  slugHint,
  placeholder = 'https://... หรือกดอัปโหลด/เลือกรูปด้านบน',
  variant = 'square',
}: AdminImageFieldProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadOk, setUploadOk] = useState<string | null>(null);
  const [showMediaPicker, setShowMediaPicker] = useState(false);

  const previewUrl = resolveMediaUrl(value);
  const cleanBrandSlug = brandSlug || 'conlock';

  const handleDirectUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingImage(true);
    setUploadError(null);
    setUploadOk(null);

    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('brandSlug', cleanBrandSlug);
      if (slugHint) fd.append('slugHint', slugHint);

      const res = await fetch('/api/admin/media', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok || !data.file?.url) {
        setUploadError(data?.error || 'อัปโหลดรูปภาพไม่สำเร็จ');
        return;
      }
      onChange(data.file.url);
      setUploadOk(`อัปโหลด "${data.file.name}" และใส่ลงฟอร์มเรียบร้อยแล้ว`);
    } catch {
      setUploadError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์เพื่ออัปโหลดรูปได้');
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2.5 bg-alabaster/70 p-4 rounded-lg border border-hairline">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="font-semibold text-ink">{label}</label>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            className="hidden"
            onChange={(e) => handleDirectUpload(e.target.files?.[0])}
          />
          <button
            type="button"
            disabled={uploadingImage}
            onClick={() => fileInputRef.current?.click()}
            className="bg-ink hover:bg-shopee text-white text-sm font-semibold px-3 py-1.5 rounded transition-colors disabled:opacity-50"
          >
            {uploadingImage ? 'กำลังอัปโหลด...' : `+ อัปโหลดรูปลง /${cleanBrandSlug}/`}
          </button>
          <button
            type="button"
            onClick={() => setShowMediaPicker(true)}
            className="bg-white hover:bg-sand border border-hairline text-ink text-sm font-semibold px-3 py-1.5 rounded transition-colors"
          >
            เลือกรูปที่เคยอัปโหลด / คลังรูป
          </button>
        </div>
      </div>

      {variant === 'banner' ? (
        <div className="space-y-2.5">
          {previewUrl && (
            <div className="bg-white border border-hairline rounded overflow-hidden">
              <img
                src={previewUrl}
                alt="brand banner preview"
                className="w-full max-h-44 object-cover block"
              />
            </div>
          )}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              className="flex-1 px-3 py-2 font-mono border border-hairline rounded bg-white text-ink"
            />
            {value && (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setUploadOk(null);
                  setUploadError(null);
                }}
                className="px-2.5 py-2 text-sm font-semibold border border-hairline rounded bg-white text-slate-muted hover:text-rose-700"
              >
                ลบรูป
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="preview"
              className="w-16 h-16 rounded border border-hairline object-contain shrink-0 bg-white p-1"
            />
          ) : (
            <div className="w-16 h-16 rounded border border-hairline bg-white flex items-center justify-center font-mono text-sm text-slate-muted shrink-0">
              NO IMG
            </div>
          )}
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="flex-1 px-3 py-2 font-mono border border-hairline rounded bg-white text-ink"
          />
        </div>
      )}

      {uploadError && (
        <div className="text-sm font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded">
          {uploadError}
        </div>
      )}
      {uploadOk && (
        <div className="text-sm font-semibold text-[#166534] bg-[#DCFCE7] border border-[#BBF7D0] px-3 py-1.5 rounded">
          ✓ {uploadOk}
        </div>
      )}

      {showMediaPicker && (
        <AdminMediaLibrary
          mode="picker"
          brands={brands}
          products={products}
          defaultBrandSlug={cleanBrandSlug}
          selectedUrl={value}
          slugHint={slugHint}
          onSelectUrl={(url) => {
            onChange(url);
            setUploadError(null);
            setUploadOk('เลือกรูปภาพลงฟอร์มเรียบร้อยแล้ว');
          }}
          onClose={() => setShowMediaPicker(false)}
        />
      )}
    </div>
  );
}
