import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { revalidateSeoDiscovery } from '@/lib/revalidateSeo';
import { getSupabaseAdminClient, verifyAdminSessionCookie } from '@/lib/adminAuth';
import {
  createHostingerBrandFolder,
  getHostingerBridgeConfig,
  sanitizeBrandSlug,
} from '@/lib/hostingerBridge';
import {
  BRAND_STORE_LINKS_SLUG,
  articleRowToBrandStoreLinks,
  attachStoreLinkToBrand,
  serializeBrandStoreLinksPayload,
} from '@/lib/brandStoreLinks';
import { Article, Brand } from '@/types/database';

export async function GET() {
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

  const [brandsRes, storeLinksRes] = await Promise.all([
    supabase.from('brands').select('*').order('name', { ascending: true }),
    supabase
      .from('articles')
      .select('*')
      .eq('silo', 'site_settings')
      .eq('slug', BRAND_STORE_LINKS_SLUG)
      .maybeSingle(),
  ]);

  if (brandsRes.error) {
    return NextResponse.json({ error: brandsRes.error.message }, { status: 500 });
  }

  const linksMap = articleRowToBrandStoreLinks((storeLinksRes.data as Article | null) || null);
  const hydratedBrands = ((brandsRes.data as Brand[]) || []).map((b) =>
    attachStoreLinkToBrand(b, linksMap)
  );

  return NextResponse.json({
    brands: hydratedBrands,
    bridgeConfigured: getHostingerBridgeConfig().isConfigured,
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

  try {
    const body = await req.json();

    // รองรับคำสั่งสร้างโฟลเดอร์บน Hostinger อย่างเดียว
    if (body.action === 'create_folder') {
      const slug = sanitizeBrandSlug(String(body.slug || ''));
      if (!slug) {
        return NextResponse.json(
          { error: 'กรุณาระบุชื่อโฟลเดอร์แบรนด์ (a-z, 0-9, ขีดกลาง)' },
          { status: 400 }
        );
      }
      const folderResult = await createHostingerBrandFolder(slug);
      if (!folderResult.ok) {
        return NextResponse.json(
          { error: folderResult.error || 'สร้างโฟลเดอร์บน Hostinger ไม่สำเร็จ' },
          { status: folderResult.skipped ? 400 : 500 }
        );
      }
      return NextResponse.json({
        ok: true,
        brand: folderResult.brand,
        url: folderResult.url,
        folders: folderResult.folders,
      });
    }

    const name = String(body.name || '').trim();
    const rawSlug = String(body.slug || '').trim();
    const slug = sanitizeBrandSlug(rawSlug || name);

    if (!name || !slug) {
      return NextResponse.json(
        { error: 'กรุณากรอกชื่อแบรนด์และ URL Slug (ภาษาอังกฤษ) ให้ครบถ้วน' },
        { status: 400 }
      );
    }

    const payload = {
      name,
      slug,
      warranty_info: body.warranty_info ? String(body.warranty_info).trim() : null,
      description: body.description ? String(body.description).trim() : null,
      banner_url: body.banner_url ? String(body.banner_url).trim() : null,
    };

    const editingId = body.id ? String(body.id).trim() : null;
    const previousSlug = body.previous_slug ? String(body.previous_slug).trim() : null;

    const query = editingId
      ? supabase.from('brands').update(payload).eq('id', editingId).select('*').single()
      : supabase
          .from('brands')
          .upsert(payload, { onConflict: 'slug' })
          .select('*')
          .single();

    const { data, error } = await query;
    if (error) {
      const msg = error.message || '';
      if (
        error.code === '42703' ||
        error.code === 'PGRST204' ||
        msg.toLowerCase().includes('banner_url')
      ) {
        return NextResponse.json(
          {
            error:
              'ตาราง brands ใน Supabase ยังไม่มีคอลัมน์ banner_url — กรุณารันคำสั่ง SQL: ALTER TABLE public.brands ADD COLUMN IF NOT EXISTS banner_url TEXT;',
          },
          { status: 500 }
        );
      }
      return NextResponse.json({ error: msg }, { status: 500 });
    }

    // บันทึกลิงก์ร้านค้าทางการ Shopee Mall ของแบรนด์ลง site_settings (ไม่ต้องรัน ALTER TABLE)
    const officialStoreUrl = body.official_store_url
      ? String(body.official_store_url).trim()
      : '';
    const { data: existingLinksRow } = await supabase
      .from('articles')
      .select('*')
      .eq('silo', 'site_settings')
      .eq('slug', BRAND_STORE_LINKS_SLUG)
      .maybeSingle();

    const nextLinksMap = articleRowToBrandStoreLinks(
      (existingLinksRow as Article | null) || null
    );
    if (previousSlug && previousSlug !== slug) {
      delete nextLinksMap[previousSlug];
    }
    if (officialStoreUrl) {
      nextLinksMap[data.id] = officialStoreUrl;
      nextLinksMap[slug] = officialStoreUrl;
    } else {
      delete nextLinksMap[data.id];
      delete nextLinksMap[slug];
    }

    await supabase
      .from('articles')
      .upsert(serializeBrandStoreLinksPayload(nextLinksMap), { onConflict: 'slug' });

    // หากเชื่อมต่อ Hostinger Bridge ไว้ ให้สั่งสร้างโฟลเดอร์ /doorlock/<slug>/ ให้อัตโนมัติด้วย
    const folderResult = await createHostingerBrandFolder(slug);

    revalidatePath('/');
    revalidatePath('/brands');
    revalidatePath(`/brands/${slug}`);
    if (previousSlug && previousSlug !== slug) {
      revalidatePath(`/brands/${previousSlug}`);
    }
    revalidateSeoDiscovery();

    return NextResponse.json({
      brand: attachStoreLinkToBrand(data as Brand, nextLinksMap),
      hostingerFolder: folderResult,
    });
  } catch {
    return NextResponse.json(
      { error: 'เกิดข้อผิดพลาดในการบันทึกข้อมูลแบรนด์' },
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

  const id = req.nextUrl.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Missing brand id' }, { status: 400 });
  }

  const { count } = await supabase
    .from('products')
    .select('id', { count: 'exact', head: true })
    .eq('brand_id', id);

  if (count && count > 0) {
    return NextResponse.json(
      { error: `ไม่สามารถลบแบรนด์นี้ได้ เนื่องจากยังมีสินค้า ${count} ชิ้นผูกอยู่` },
      { status: 400 }
    );
  }

  const { data: deleted, error } = await supabase
    .from('brands')
    .delete()
    .eq('id', id)
    .select('slug')
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  revalidatePath('/');
  revalidatePath('/brands');
  if (deleted?.slug) {
    revalidatePath(`/brands/${deleted.slug}`);
  }
  revalidateSeoDiscovery();

  return NextResponse.json({ ok: true });
}
