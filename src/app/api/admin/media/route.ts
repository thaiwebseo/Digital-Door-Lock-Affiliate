import { NextRequest, NextResponse } from 'next/server';
import { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseAdminClient, verifyAdminSessionCookie } from '@/lib/adminAuth';
import {
  createHostingerBrandFolder,
  deleteFromHostingerBridge,
  getHostingerBridgeConfig,
  listHostingerMedia,
  sanitizeBrandSlug,
  uploadToHostingerBridge,
} from '@/lib/hostingerBridge';

const MEDIA_BUCKET = 'product-images';
const MEDIA_FOLDER = 'products';
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
};

export interface StoredMediaItem {
  name: string;
  brand?: string;
  path: string;
  url: string;
  size: number | null;
  createdAt: string | null;
  source?: 'hostinger' | 'supabase';
}

async function ensureProductImagesBucket(supabase: SupabaseClient): Promise<string | null> {
  const { data: bucket, error: getErr } = await supabase.storage.getBucket(MEDIA_BUCKET);
  if (bucket && !getErr) {
    return null;
  }

  const { error: createErr } = await supabase.storage.createBucket(MEDIA_BUCKET, {
    public: true,
    fileSizeLimit: MAX_FILE_SIZE_BYTES,
    allowedMimeTypes: Object.keys(MIME_TO_EXT),
  });

  if (createErr && !createErr.message.toLowerCase().includes('already exists')) {
    return createErr.message;
  }
  return null;
}

function sanitizeBaseName(value: string): string {
  const cleaned = value
    .toLowerCase()
    .replace(/\.[^/.]+$/, '')
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
  return cleaned || 'doorlock-image';
}

async function listSupabaseMedia(supabase: SupabaseClient): Promise<StoredMediaItem[]> {
  const bucketErr = await ensureProductImagesBucket(supabase);
  if (bucketErr) return [];

  const { data, error } = await supabase.storage.from(MEDIA_BUCKET).list(MEDIA_FOLDER, {
    limit: 200,
    sortBy: { column: 'created_at', order: 'desc' },
  });

  if (error || !data) return [];

  return data
    .filter((item) => item.name && !item.name.startsWith('.') && item.id)
    .map((item) => {
      const objectPath = `${MEDIA_FOLDER}/${item.name}`;
      const { data: pub } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(objectPath);
      return {
        name: item.name,
        path: objectPath,
        url: pub.publicUrl,
        size: typeof item.metadata?.size === 'number' ? item.metadata.size : null,
        createdAt: item.created_at || item.updated_at || null,
        source: 'supabase' as const,
      };
    });
}

export async function GET(req: NextRequest) {
  const isAuthed = await verifyAdminSessionCookie();
  if (!isAuthed) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json(
      { error: 'Supabase Admin Client not configured' },
      { status: 500 }
    );
  }

  const brandFilter = sanitizeBrandSlug(req.nextUrl.searchParams.get('brand') || '');
  const bridgeCfg = getHostingerBridgeConfig();

  let hostingerFiles: StoredMediaItem[] = [];
  let folders: string[] = [];
  let bridgeError: string | null = null;

  if (bridgeCfg.isConfigured) {
    try {
      const res = await listHostingerMedia(brandFilter || undefined);
      folders = res.folders;
      hostingerFiles = res.files.map((f) => ({
        ...f,
        source: 'hostinger' as const,
      }));
    } catch (err) {
      bridgeError = err instanceof Error ? err.message : 'เชื่อมต่อ Hostinger Bridge ไม่ได้';
    }
  }

  const supabaseFiles = await listSupabaseMedia(supabase);
  const files = [...hostingerFiles, ...supabaseFiles];

  return NextResponse.json({
    backend: bridgeCfg.isConfigured ? 'hostinger' : 'supabase',
    bridgeConfigured: bridgeCfg.isConfigured,
    bridgeError,
    folders,
    files,
  });
}

export async function POST(req: NextRequest) {
  const isAuthed = await verifyAdminSessionCookie();
  if (!isAuthed) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json(
      { error: 'Supabase Admin Client not configured' },
      { status: 500 }
    );
  }

  const contentType = req.headers.get('content-type') || '';

  // รองรับ JSON action: create_folder
  if (contentType.includes('application/json')) {
    try {
      const body = await req.json();
      if (body.action === 'create_folder') {
        const brandSlug = sanitizeBrandSlug(String(body.brand || ''));
        if (!brandSlug) {
          return NextResponse.json(
            { error: 'กรุณาระบุชื่อโฟลเดอร์แบรนด์ (a-z, 0-9, ขีดกลาง)' },
            { status: 400 }
          );
        }
        const res = await createHostingerBrandFolder(brandSlug);
        if (!res.ok) {
          return NextResponse.json(
            { error: res.error || 'สร้างโฟลเดอร์ไม่สำเร็จ' },
            { status: res.skipped ? 400 : 500 }
          );
        }
        return NextResponse.json(res);
      }
      return NextResponse.json({ error: 'Invalid JSON action' }, { status: 400 });
    } catch {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file');
    const slugHint = String(formData.get('slugHint') || '').trim();
    const brandSlug = sanitizeBrandSlug(String(formData.get('brandSlug') || '')) || 'conlock';

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'กรุณาเลือกไฟล์รูปภาพก่อนอัปโหลด' }, { status: 400 });
    }

    const ext = MIME_TO_EXT[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: 'รองรับเฉพาะไฟล์รูปภาพ .jpg, .png, .webp, .gif, .avif เท่านั้น' },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: 'ขนาดไฟล์เกิน 5 MB กรุณาย่อขนาดภาพก่อนอัปโหลด' },
        { status: 400 }
      );
    }

    // ถ้าเชื่อมต่อ Hostinger Bridge ไว้ ให้อัปโหลดขึ้น Hostinger โฟลเดอร์ /doorlock/<brandSlug>/
    const bridgeCfg = getHostingerBridgeConfig();
    if (bridgeCfg.isConfigured) {
      const uploaded = await uploadToHostingerBridge({
        brandSlug,
        file,
        slugHint,
      });
      return NextResponse.json({
        backend: 'hostinger',
        file: {
          ...uploaded,
          source: 'hostinger',
        },
      });
    }

    // Fallback: Supabase Storage
    const bucketErr = await ensureProductImagesBucket(supabase);
    if (bucketErr) {
      return NextResponse.json(
        { error: `ไม่สามารถเตรียม Storage Bucket ได้: ${bucketErr}` },
        { status: 500 }
      );
    }

    const baseName = sanitizeBaseName(slugHint || file.name);
    const fileName = `${baseName}-${Date.now()}.${ext}`;
    const objectPath = `${MEDIA_FOLDER}/${fileName}`;

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const { error: uploadErr } = await supabase.storage
      .from(MEDIA_BUCKET)
      .upload(objectPath, buffer, {
        contentType: file.type,
        cacheControl: '31536000',
        upsert: false,
      });

    if (uploadErr) {
      return NextResponse.json(
        { error: `อัปโหลดรูปไม่สำเร็จ: ${uploadErr.message}` },
        { status: 500 }
      );
    }

    const { data: pub } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(objectPath);

    const item: StoredMediaItem = {
      name: fileName,
      brand: brandSlug,
      path: objectPath,
      url: pub.publicUrl,
      size: file.size,
      createdAt: new Date().toISOString(),
      source: 'supabase',
    };

    return NextResponse.json({ backend: 'supabase', file: item });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'เกิดข้อผิดพลาดในการประมวลผลไฟล์รูปภาพ',
      },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const isAuthed = await verifyAdminSessionCookie();
  if (!isAuthed) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json(
      { error: 'Supabase Admin Client not configured' },
      { status: 500 }
    );
  }

  const objectPath = (req.nextUrl.searchParams.get('path') || '').trim();
  const source = req.nextUrl.searchParams.get('source') || '';

  if (!objectPath || objectPath.includes('..') || objectPath.includes('\\')) {
    return NextResponse.json({ error: 'Invalid media path' }, { status: 400 });
  }

  if (source === 'hostinger' || !objectPath.startsWith(`${MEDIA_FOLDER}/`)) {
    try {
      await deleteFromHostingerBridge(objectPath);
      return NextResponse.json({ ok: true });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : 'ลบไฟล์บน Hostinger ไม่สำเร็จ' },
        { status: 500 }
      );
    }
  }

  const { error } = await supabase.storage.from(MEDIA_BUCKET).remove([objectPath]);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
