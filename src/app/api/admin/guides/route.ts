import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { revalidateSeoDiscovery } from '@/lib/revalidateSeo';
import { getSupabaseAdminClient, verifyAdminSessionCookie } from '@/lib/adminAuth';
import { Article } from '@/types/database';
import {
  DEFAULT_GUIDES,
  GUIDE_SILO,
  articleRowToGuide,
  mergeGuideArticles,
  serializeGuideArticlePayload,
} from '@/lib/guideArticles';

function sanitizeSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export async function GET() {
  const isAuthed = await verifyAdminSessionCookie();
  if (!isAuthed) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase Admin Client not configured' }, { status: 500 });
  }

  const { data, error } = await supabase
    .from('articles')
    .select('*')
    .eq('silo', GUIDE_SILO)
    .order('updated_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const dbGuides = ((data as Article[]) || [])
    .map(articleRowToGuide)
    .filter((g): g is NonNullable<typeof g> => Boolean(g));

  return NextResponse.json({
    guides: mergeGuideArticles(dbGuides, DEFAULT_GUIDES),
  });
}

export async function POST(req: NextRequest) {
  const isAuthed = await verifyAdminSessionCookie();
  if (!isAuthed) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase Admin Client not configured' }, { status: 500 });
  }

  try {
    const body = await req.json();
    const title = String(body.title || '').trim();
    const slug = sanitizeSlug(String(body.slug || ''));

    if (!title || !slug) {
      return NextResponse.json(
        { error: 'กรุณากรอกหัวข้อคู่มือและ URL Slug ให้ครบถ้วน' },
        { status: 400 }
      );
    }

    const payload = serializeGuideArticlePayload({
      slug,
      title,
      subtitle: String(body.subtitle || ''),
      cover_image: typeof body.cover_image === 'string' ? body.cover_image : null,
      excerpt: String(body.excerpt || ''),
      intro_heading: String(body.intro_heading || ''),
      intro_content: String(body.intro_content || ''),
      updated_label: String(body.updated_label || ''),
      badge_label: String(body.badge_label || ''),
      target_keyword: body.target_keyword || null,
      featured_product_ids: Array.isArray(body.featured_product_ids)
        ? body.featured_product_ids
        : [],
      product_notes:
        body.product_notes && typeof body.product_notes === 'object' ? body.product_notes : {},
      faqs: Array.isArray(body.faqs) ? body.faqs : [],
      is_indexable: body.is_indexable !== false,
    });

    const rawId = body.id ? String(body.id).trim() : null;
    const isUuid = rawId ? /^[0-9a-f-]{36}$/i.test(rawId) : false;
    const previousSlug = body.previous_slug ? String(body.previous_slug).trim() : null;

    const query = isUuid
      ? supabase.from('articles').update(payload).eq('id', rawId).select('*').single()
      : supabase
          .from('articles')
          .upsert(payload, { onConflict: 'slug' })
          .select('*')
          .single();

    const { data, error } = await query;
    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || 'บันทึกคู่มือจัดอันดับไม่สำเร็จ' },
        { status: 500 }
      );
    }

    revalidatePath('/guides');
    revalidatePath(`/guides/${slug}`);
    if (previousSlug && previousSlug !== slug) {
      revalidatePath(`/guides/${previousSlug}`);
    }
    revalidateSeoDiscovery();

    return NextResponse.json({
      guide: articleRowToGuide(data as Article),
    });
  } catch {
    return NextResponse.json(
      { error: 'เกิดข้อผิดพลาดในการบันทึกคู่มือจัดอันดับ' },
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
    return NextResponse.json({ error: 'Supabase Admin Client not configured' }, { status: 500 });
  }

  const id = req.nextUrl.searchParams.get('id');
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: 'ไม่สามารถลบคู่มือเริ่มต้นของระบบได้ (แก้ไขทับได้)' }, { status: 400 });
  }

  const { data: deleted, error } = await supabase
    .from('articles')
    .delete()
    .eq('id', id)
    .select('slug')
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  revalidatePath('/guides');
  if (deleted?.slug) {
    revalidatePath(`/guides/${deleted.slug}`);
  }
  revalidateSeoDiscovery();

  return NextResponse.json({ ok: true });
}
