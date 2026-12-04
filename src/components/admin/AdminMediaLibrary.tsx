'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Brand, ProductWithBrand } from '@/types/database';
import { resolveMediaUrl } from '@/lib/media';
import { StoredMediaItem } from './adminTypes';

interface MediaEntry {
  key: string;
  url: string;
  label: string;
  subLabel: string;
  brandSlug?: string;
  source: 'hostinger' | 'supabase' | 'catalog';
  storagePath?: string;
}

interface AdminMediaLibraryProps {
  mode: 'page' | 'picker';
  brands: Brand[];
  products: ProductWithBrand[];
  defaultBrandSlug?: string;
  selectedUrl?: string;
  slugHint?: string;
  onSelectUrl?: (url: string) => void;
  onClose?: () => void;
}

function sanitizeSlugInput(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function AdminMediaLibrary({
  mode,
  brands,
  products,
  defaultBrandSlug,
  selectedUrl,
  slugHint,
  onSelectUrl,
  onClose,
}: AdminMediaLibraryProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [storageFiles, setStorageFiles] = useState<StoredMediaItem[]>([]);
  const [hostingerFolders, setHostingerFolders] = useState<string[]>([]);
  const [bridgeConfigured, setBridgeConfigured] = useState(false);
  const [bridgeError, setBridgeError] = useState<string | null>(null);

  const [targetBrandSlug, setTargetBrandSlug] = useState<string>(
    defaultBrandSlug || brands[0]?.slug || 'conlock'
  );
  const [folderFilter, setFolderFilter] = useState<string>('all');
  const [newFolderName, setNewFolderName] = useState('');
  const [creatingFolder, setCreatingFolder] = useState(false);

  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{
    total: number;
    done: number;
    succeeded: number;
    failed: number;
    currentName: string;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [sourceFilter, setSourceFilter] = useState<'all' | 'uploaded' | 'catalog'>('all');
  const [query, setQuery] = useState('');
  const [confirmDeletePath, setConfirmDeletePath] = useState<string | null>(null);
  const [deletingPath, setDeletingPath] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const loadStorageMedia = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/media');
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || 'โหลดคลังรูปภาพไม่สำเร็จ');
      } else {
        setStorageFiles(data.files || []);
        setHostingerFolders(data.folders || []);
        setBridgeConfigured(Boolean(data.bridgeConfigured));
        setBridgeError(data.bridgeError || null);
      }
    } catch {
      setErrorMsg('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์เพื่อโหลดคลังรูปภาพได้');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStorageMedia();
  }, [loadStorageMedia]);

  const availableFolderSlugs = useMemo(() => {
    const set = new Set<string>(['conlock']);
    for (const b of brands) {
      if (b.slug) set.add(b.slug);
    }
    for (const f of hostingerFolders) {
      if (f) set.add(f);
    }
    return Array.from(set).sort();
  }, [brands, hostingerFolders]);

  const handleCreateFolder = async () => {
    const clean = sanitizeSlugInput(newFolderName);
    if (!clean) {
      setErrorMsg('กรุณากรอกชื่อโฟลเดอร์ภาษาอังกฤษ เช่น kadonio');
      return;
    }
    setCreatingFolder(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/admin/media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create_folder', brand: clean }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || 'สร้างโฟลเดอร์บน Hostinger ไม่สำเร็จ');
        return;
      }
      setHostingerFolders(data.folders || [...availableFolderSlugs, clean]);
      setTargetBrandSlug(clean);
      setFolderFilter(clean);
      setNewFolderName('');
      setStatusMsg(`สร้างโฟลเดอร์ /doorlock/${clean}/ บน Hostinger เรียบร้อยแล้ว!`);
    } catch {
      setErrorMsg('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์เพื่อสร้างโฟลเดอร์ได้');
    } finally {
      setCreatingFolder(false);
    }
  };

  const handleUploadFiles = async (fileList: FileList | File[] | null | undefined) => {
    const files = Array.from(fileList || []).filter((f) => f && f.size > 0);
    if (files.length === 0) return;

    setUploading(true);
    setErrorMsg(null);
    setStatusMsg(null);
    setUploadProgress({
      total: files.length,
      done: 0,
      succeeded: 0,
      failed: 0,
      currentName: files[0].name,
    });

    const uploadedItems: StoredMediaItem[] = [];
    const failedMessages: string[] = [];
    let lastBackend: string = 'hostinger';
    let doneCount = 0;
    let successCount = 0;
    let failCount = 0;

    const uploadSingle = async (file: File, index: number) => {
      try {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('brandSlug', targetBrandSlug || 'conlock');
        if (slugHint && files.length === 1) {
          fd.append('slugHint', slugHint);
        } else if (slugHint && files.length > 1) {
          fd.append('slugHint', `${slugHint}-${index + 1}`);
        }

        const res = await fetch('/api/admin/media', {
          method: 'POST',
          body: fd,
        });
        const data = await res.json();

        if (!res.ok || !data.file) {
          failCount++;
          failedMessages.push(`${file.name}: ${data?.error || 'อัปโหลดไม่สำเร็จ'}`);
        } else {
          successCount++;
          lastBackend = data.backend || lastBackend;
          const uploaded: StoredMediaItem = data.file;
          uploadedItems.push(uploaded);
          setStorageFiles((prev) => [uploaded, ...prev]);
          if (uploaded.brand) {
            setHostingerFolders((prev) =>
              prev.includes(uploaded.brand!) ? prev : [...prev, uploaded.brand!]
            );
          }
        }
      } catch {
        failCount++;
        failedMessages.push(`${file.name}: เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ`);
      } finally {
        doneCount++;
        setUploadProgress({
          total: files.length,
          done: doneCount,
          succeeded: successCount,
          failed: failCount,
          currentName: file.name,
        });
      }
    };

    try {
      // อัปโหลดพร้อมกันทีละ 3 รูป เพื่อความรวดเร็วแต่ไม่โหลดเซิร์ฟเวอร์หนักเกินไป
      const CONCURRENCY = 3;
      let cursor = 0;
      const worker = async () => {
        while (cursor < files.length) {
          const currentIndex = cursor++;
          await uploadSingle(files[currentIndex], currentIndex);
        }
      };
      await Promise.all(
        Array.from({ length: Math.min(CONCURRENCY, files.length) }, () => worker())
      );

      const backendLabel = lastBackend === 'hostinger' ? 'Hostinger CDN' : 'Supabase Storage';
      if (successCount > 0) {
        if (files.length === 1 && uploadedItems[0]) {
          const uploaded = uploadedItems[0];
          setStatusMsg(
            `อัปโหลด "${uploaded.name}" ลงโฟลเดอร์ /${uploaded.brand || targetBrandSlug}/ (${backendLabel}) สำเร็จ!`
          );
          if (mode === 'picker' && onSelectUrl) {
            onSelectUrl(uploaded.url);
            onClose?.();
          }
        } else {
          setStatusMsg(
            `อัปโหลดสำเร็จ ${successCount} จาก ${files.length} รูป ลงโฟลเดอร์ /${targetBrandSlug}/ (${backendLabel}) เรียบร้อยแล้ว!`
          );
        }
      }

      if (failedMessages.length > 0) {
        const preview = failedMessages.slice(0, 3).join(' | ');
        const extra = failedMessages.length > 3 ? ` (+อีก ${failedMessages.length - 3} ไฟล์)` : '';
        setErrorMsg(`อัปโหลดไม่สำเร็จ ${failedMessages.length} รูป: ${preview}${extra}`);
      }
    } finally {
      setUploading(false);
      setUploadProgress(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!uploading) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (uploading) return;
    if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
      handleUploadFiles(e.dataTransfer.files);
    }
  };

  const handleDeleteStorageFile = async (item: MediaEntry) => {
    if (!item.storagePath) return;
    setDeletingPath(item.storagePath);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `/api/admin/media?path=${encodeURIComponent(item.storagePath)}&source=${encodeURIComponent(item.source)}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || 'ลบไฟล์ไม่สำเร็จ');
        return;
      }
      setStorageFiles((prev) => prev.filter((f) => f.path !== item.storagePath));
      setConfirmDeletePath(null);
      setStatusMsg(`ลบ "${item.label}" ออกจากระบบแล้ว`);
    } catch {
      setErrorMsg('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
    } finally {
      setDeletingPath(null);
    }
  };

  const handleCopyUrl = async (key: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      setCopiedKey(null);
    }
  };

  const combinedEntries = useMemo<MediaEntry[]>(() => {
    const entries: MediaEntry[] = [];
    const seenUrls = new Set<string>();

    for (const f of storageFiles) {
      seenUrls.add(f.url);
      const sizeKb = f.size ? `${Math.round(f.size / 1024)} KB` : '';
      const srcType = f.source || 'supabase';
      entries.push({
        key: `${srcType}:${f.path}`,
        url: f.url,
        label: f.name,
        brandSlug: f.brand,
        subLabel: `${srcType === 'hostinger' ? 'Hostinger' : 'Supabase'}${f.brand ? ` /${f.brand}/` : ''}${sizeKb ? ` • ${sizeKb}` : ''}`,
        source: srcType,
        storagePath: f.path,
      });
    }

    for (const b of brands) {
      const resolved = resolveMediaUrl(b.banner_url);
      if (!resolved || seenUrls.has(resolved)) continue;
      seenUrls.add(resolved);
      entries.push({
        key: `brand:${b.id}`,
        url: resolved,
        label: `Banner: ${b.name}`,
        brandSlug: b.slug,
        subLabel: `แบนเนอร์หน้าแบรนด์ (${b.slug})`,
        source: 'catalog',
      });
    }

    for (const p of products) {
      const resolved = resolveMediaUrl(p.image_url);
      if (!resolved || seenUrls.has(resolved)) continue;
      seenUrls.add(resolved);
      entries.push({
        key: `catalog:${p.id}`,
        url: resolved,
        label: p.model_name,
        brandSlug: p.brand?.slug,
        subLabel: `รูปเดิมในสินค้า (${p.slug})`,
        source: 'catalog',
      });
    }

    return entries;
  }, [storageFiles, brands, products]);

  const filteredEntries = useMemo(() => {
    return combinedEntries.filter((item) => {
      if (sourceFilter === 'uploaded' && item.source === 'catalog') return false;
      if (sourceFilter === 'catalog' && item.source !== 'catalog') return false;
      if (folderFilter !== 'all' && item.brandSlug !== folderFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          item.label.toLowerCase().includes(q) ||
          item.url.toLowerCase().includes(q) ||
          item.subLabel.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [combinedEntries, sourceFilter, folderFilter, query]);

  const uploadedCount = combinedEntries.filter((i) => i.source !== 'catalog').length;
  const catalogCount = combinedEntries.filter((i) => i.source === 'catalog').length;

  const content = (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`bg-white border rounded-lg overflow-hidden flex flex-col max-h-[88vh] relative transition-colors ${
        isDragging ? 'border-shopee ring-2 ring-shopee/30' : 'border-hairline'
      }`}
    >
      {isDragging && (
        <div className="absolute inset-0 z-20 bg-white/90 backdrop-blur-[1px] flex flex-col items-center justify-center border-2 border-dashed border-shopee rounded-lg pointer-events-none">
          <div className="text-lg font-bold text-shopee">
            วางไฟล์รูปภาพทั้งหมดที่นี่ได้เลย
          </div>
          <div className="text-sm text-ink mt-1 font-mono">
            จะอัปโหลดลงโฟลเดอร์ /doorlock/{targetBrandSlug}/ อัตโนมัติ (รองรับหลายรูปพร้อมกัน)
          </div>
        </div>
      )}
      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-hairline flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-bold text-shopee uppercase tracking-widest">
              MEDIA LIBRARY
            </span>
            <span
              className={`font-mono text-sm px-2 py-0.5 rounded font-semibold ${
                bridgeConfigured
                  ? 'bg-[#DCFCE7] text-[#166534]'
                  : 'bg-[#FFFBEB] text-[#92400E]'
              }`}
            >
              {bridgeConfigured
                ? 'Hostinger CDN (thaimediacdn.com) เชื่อมแล้ว'
                : 'โหมดสำรอง: Supabase Storage'}
            </span>
          </div>
          <h2 className="text-base sm:text-lg font-bold text-ink mt-0.5">
            {mode === 'picker'
              ? 'เลือกรูปที่เคยอัปโหลด หรืออัปโหลดลงโฟลเดอร์แบรนด์'
              : `คลังรูปภาพสินค้า (${combinedEntries.length} รูป)`}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-[15px]">
            <span className="text-slate-muted font-medium">อัปโหลดลงโฟลเดอร์:</span>
            <select
              value={targetBrandSlug}
              onChange={(e) => setTargetBrandSlug(e.target.value)}
              className="px-2.5 py-1.5 font-mono border border-hairline rounded bg-alabaster text-ink"
            >
              {availableFolderSlugs.map((slug) => (
                <option key={slug} value={slug}>
                  /doorlock/{slug}/
                </option>
              ))}
            </select>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            className="hidden"
            onChange={(e) => handleUploadFiles(e.target.files)}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="bg-shopee hover:bg-shopee-hover text-white text-[15px] font-semibold px-3.5 py-2 rounded transition-colors disabled:opacity-50"
          >
            {uploading && uploadProgress
              ? `กำลังอัปโหลด ${uploadProgress.done}/${uploadProgress.total} รูป...`
              : `+ อัปโหลดรูปลง /${targetBrandSlug}/ (เลือกได้หลายรูป)`}
          </button>
          {mode === 'picker' && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 rounded border border-hairline bg-alabaster hover:bg-sand text-ink text-[15px] font-semibold"
            >
              ปิดหน้าต่าง
            </button>
          )}
        </div>
      </div>

      {/* Hostinger Bridge Setup Guide when not configured yet */}
      {!bridgeConfigured && (
        <div className="px-4 py-3 bg-[#FFFBEB] border-b border-[#FDE68A] text-sm text-[#78350F] space-y-1">
          <div className="font-bold">
            วิธีเชื่อมให้หน้าแอดมินสั่งสร้างโฟลเดอร์ (เช่น <code className="bg-white px-1 rounded">kadonio/</code>) และอัปโหลดรูปขึ้น Hostinger โดยตรง:
          </div>
          <div>
            1) เปิดไฟล์{' '}
            <code className="bg-white px-1 rounded">hostinger-media-cdn/doorlock/media-bridge.php</code>{' '}
            แก้ไขรหัสลับ <code className="bg-white px-1 rounded">BRIDGE_SECRET</code> แล้วอัปโหลดไปไว้ที่{' '}
            <code className="bg-white px-1 rounded">public_html/doorlock/media-bridge.php</code> บน Hostinger
          </div>
          <div>
            2) เพิ่ม <code className="bg-white px-1 rounded">HOSTINGER_MEDIA_BRIDGE_URL</code> และ{' '}
            <code className="bg-white px-1 rounded">HOSTINGER_MEDIA_SECRET</code> ใน{' '}
            <code className="bg-white px-1 rounded">.env.local</code> แล้วรีสตาร์ทเซิร์ฟเวอร์ *(ระหว่างนี้ยังอัปโหลดเข้า Supabase Storage ใช้แทนได้ตามปกติ)*
          </div>
        </div>
      )}

      {/* Bridge connection error */}
      {bridgeError && (
        <div className="px-4 py-2.5 bg-rose-50 border-b border-rose-200 text-sm font-semibold text-rose-700">
          Hostinger Bridge Warning: {bridgeError}
        </div>
      )}

      {/* Filters + Create Folder Toolbar */}
      <div className="p-3.5 bg-alabaster border-b border-hairline flex flex-wrap items-center justify-between gap-2.5 text-[15px]">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาชื่อไฟล์ หรือรุ่นสินค้า..."
            className="w-full sm:w-56 px-3 py-1.5 border border-hairline rounded bg-white text-ink focus:outline-none focus:border-ink"
          />

          <select
            value={folderFilter}
            onChange={(e) => setFolderFilter(e.target.value)}
            className="px-2.5 py-1.5 font-mono text-sm border border-hairline rounded bg-white text-ink"
          >
            <option value="all">ทุกโฟลเดอร์แบรนด์</option>
            {availableFolderSlugs.map((slug) => (
              <option key={slug} value={slug}>
                /{slug}/
              </option>
            ))}
          </select>

          {(
            [
              { id: 'all', label: `ทั้งหมด (${combinedEntries.length})` },
              { id: 'uploaded', label: `อัปโหลดบนเว็บ (${uploadedCount})` },
              { id: 'catalog', label: `รูปในสินค้า (${catalogCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSourceFilter(tab.id)}
              className={`px-2.5 py-1.5 rounded border text-sm font-semibold transition-colors ${
                sourceFilter === tab.id
                  ? 'bg-ink text-white border-ink'
                  : 'bg-white text-slate-muted border-hairline hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Create new folder directly on Hostinger */}
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder="สร้างโฟลเดอร์ใหม่ เช่น kadonio"
            className="w-44 px-2.5 py-1.5 font-mono text-sm border border-hairline rounded bg-white text-ink"
          />
          <button
            type="button"
            disabled={creatingFolder}
            onClick={handleCreateFolder}
            className="px-2.5 py-1.5 rounded bg-ink hover:bg-shopee text-white text-sm font-semibold transition-colors disabled:opacity-50"
          >
            {creatingFolder ? 'กำลังสร้าง...' : '+ สร้างโฟลเดอร์'}
          </button>
        </div>
      </div>

      {/* Batch Upload Progress Bar */}
      {uploadProgress && (
        <div className="px-4 pt-3">
          <div className="p-3 rounded-lg bg-alabaster border border-hairline space-y-2">
            <div className="flex items-center justify-between text-sm font-semibold text-ink">
              <span>
                กำลังอัปโหลดลง{' '}
                <code className="font-mono text-shopee">/doorlock/{targetBrandSlug}/</code> (
                {uploadProgress.done}/{uploadProgress.total} รูป)
              </span>
              <span className="font-mono text-xs text-slate-muted">
                สำเร็จ {uploadProgress.succeeded}
                {uploadProgress.failed > 0 ? ` • ล้มเหลว ${uploadProgress.failed}` : ''}
              </span>
            </div>
            <div className="w-full h-2 bg-hairline rounded-full overflow-hidden">
              <div
                className="h-full bg-shopee transition-all duration-200"
                style={{
                  width: `${Math.round((uploadProgress.done / Math.max(1, uploadProgress.total)) * 100)}%`,
                }}
              />
            </div>
            <div className="text-xs font-mono text-slate-muted truncate">
              ล่าสุด: {uploadProgress.currentName}
            </div>
          </div>
        </div>
      )}

      {/* Feedback */}
      {(errorMsg || statusMsg) && (
        <div className="px-4 pt-3">
          {errorMsg && (
            <div className="text-[15px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded">
              {errorMsg}
            </div>
          )}
          {statusMsg && (
            <div className="text-[15px] font-semibold text-[#166534] bg-[#DCFCE7] border border-[#BBF7D0] px-3 py-2 rounded">
              ✓ {statusMsg}
            </div>
          )}
        </div>
      )}

      {/* Gallery Grid */}
      <div className="p-4 overflow-y-auto flex-1">
        {loading ? (
          <div className="py-12 text-center text-[15px] text-slate-muted">กำลังโหลดคลังรูปภาพ...</div>
        ) : filteredEntries.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <div className="text-[15px] text-slate-muted">ยังไม่มีรูปภาพที่ตรงกับเงื่อนไข</div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="text-[15px] font-semibold text-shopee hover:underline"
            >
              คลิกเพื่ออัปโหลดรูปเข้าโฟลเดอร์ /{targetBrandSlug}/
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
            {filteredEntries.map((item) => {
              const isSelected = Boolean(selectedUrl && resolveMediaUrl(selectedUrl) === item.url);
              const badgeClass =
                item.source === 'hostinger'
                  ? 'bg-[#DCFCE7] text-[#166534]'
                  : item.source === 'supabase'
                    ? 'bg-sky-50 text-sky-800 border border-sky-200'
                    : 'bg-white/90 text-ink border border-hairline';

              return (
                <div
                  key={item.key}
                  className={`border rounded-lg overflow-hidden flex flex-col bg-white transition-colors ${
                    isSelected ? 'border-shopee ring-2 ring-shopee/20' : 'border-hairline'
                  }`}
                >
                  <div className="aspect-square bg-alabaster relative overflow-hidden border-b border-hairline">
                    <img
                      src={item.url}
                      alt={item.label}
                      className="w-full h-full object-contain p-2"
                    />
                    <span
                      className={`absolute top-2 left-2 font-mono text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${badgeClass}`}
                    >
                      {item.source}
                    </span>
                  </div>

                  <div className="p-2.5 flex-1 flex flex-col justify-between gap-2 text-sm">
                    <div>
                      <div className="font-bold text-ink line-clamp-1" title={item.label}>
                        {item.label}
                      </div>
                      <div className="text-sm text-slate-muted line-clamp-1 mt-0.5">
                        {item.subLabel}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {mode === 'picker' && onSelectUrl ? (
                        <button
                          type="button"
                          onClick={() => {
                            onSelectUrl(item.url);
                            onClose?.();
                          }}
                          className={`flex-1 py-1.5 rounded font-semibold text-sm transition-colors ${
                            isSelected
                              ? 'bg-ink text-white'
                              : 'bg-shopee hover:bg-shopee-hover text-white'
                          }`}
                        >
                          {isSelected ? 'กำลังใช้อยู่' : 'เลือกรูปนี้'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleCopyUrl(item.key, item.url)}
                          className="flex-1 py-1.5 rounded font-semibold text-sm border border-hairline bg-alabaster hover:bg-sand text-ink"
                        >
                          {copiedKey === item.key ? '✓ คัดลอกแล้ว' : 'คัดลอก URL'}
                        </button>
                      )}

                      {item.storagePath &&
                        (confirmDeletePath === item.storagePath ? (
                          <button
                            type="button"
                            disabled={deletingPath === item.storagePath}
                            onClick={() => handleDeleteStorageFile(item)}
                            className="px-2 py-1.5 rounded text-sm font-bold bg-rose-700 text-white hover:bg-rose-800"
                          >
                            {deletingPath === item.storagePath ? '...' : 'ยืนยันลบ'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeletePath(item.storagePath!)}
                            className="px-2 py-1.5 rounded text-sm font-semibold border border-rose-200 text-rose-700 hover:bg-rose-50"
                          >
                            ลบ
                          </button>
                        ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  if (mode === 'picker') {
    return (
      <div
        className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-[1px] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
      >
        <div className="w-full max-w-4xl">{content}</div>
      </div>
    );
  }

  return content;
}
