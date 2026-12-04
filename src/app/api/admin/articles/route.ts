import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { revalidateSeoDiscovery } from '@/lib/revalidateSeo';
import { getSupabaseAdminClient, verifyAdminSessionCookie } from '@/lib/adminAuth';
import { Article } from '@/types/database';
import { articleRowToWiki, serializeWikiArticlePayload } from '@/lib/wikiArticles';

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
    return NextResponse.json(
      { error: 'Supabase Admin Client not configured' },
      { status: 500 }
    );
  }

  const { data, error } = await supabase
    .from('articles')
    .select('*')
    .eq('silo', 'wiki')
    .order('updated_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const articles = ((data as Article[]) || [])
    .map(articleRowToWiki)
    .filter(Boolean);

  return NextResponse.json({ articles });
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
    const title = String(body.title || '').trim();
    const slug = sanitizeSlug(String(body.slug || ''));

    if (!title || !slug) {
      return NextResponse.json(
        { error: 'กรุณากรอกหัวข้อบทความและ URL Slug ให้ครบถ้วน' },
        { status: 400 }
      );
    }

    const payload = serializeWikiArticlePayload({
      slug,
      title,
      target_keyword: body.target_keyword || null,
      category: body.category || 'general',
      cover_image: typeof body.cover_image === 'string' ? body.cover_image : null,
      excerpt: String(body.excerpt || ''),
      content: String(body.content || ''),
      featured_product_ids: Array.isArray(body.featured_product_ids)
        ? body.featured_product_ids
        : [],
      product_notes:
        body.product_notes && typeof body.product_notes === 'object' ? body.product_notes : {},
      steps: Array.isArray(body.steps) ? body.steps : [],
      faqs: Array.isArray(body.faqs) ? body.faqs : [],
      show_blueprint: Boolean(body.show_blueprint),
      is_indexable: body.is_indexable !== false,
    });

    const editingId = body.id ? String(body.id).trim() : null;
    const previousSlug = body.previous_slug ? String(body.previous_slug).trim() : null;

    const query = editingId
      ? supabase.from('articles').update(payload).eq('id', editingId).select('*').single()
      : supabase
          .from('articles')
          .upsert(payload, { onConflict: 'slug' })
          .select('*')
          .single();

    const { data, error } = await query;
    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || 'บันทึกบทความไม่สำเร็จ' },
        { status: 500 }
      );
    }

    revalidatePath('/wiki');
    revalidatePath('/guides');
    revalidatePath(`/wiki/${slug}`);
    if (previousSlug && previousSlug !== slug) {
      revalidatePath(`/wiki/${previousSlug}`);
    }
    revalidateSeoDiscovery();

    return NextResponse.json({
      article: articleRowToWiki(data as Article),
    });
  } catch {
    return NextResponse.json(
      { error: 'เกิดข้อผิดพลาดในการบันทึกบทความ' },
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
    return NextResponse.json({ error: 'Missing article id' }, { status: 400 });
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

  revalidatePath('/wiki');
  revalidatePath('/guides');
  if (deleted?.slug) {
    revalidatePath(`/wiki/${deleted.slug}`);
  }
  revalidateSeoDiscovery();

  return NextResponse.json({ ok: true });
}
