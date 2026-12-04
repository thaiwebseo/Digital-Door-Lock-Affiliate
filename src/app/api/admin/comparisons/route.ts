import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { revalidateSeoDiscovery } from '@/lib/revalidateSeo';
import { getSupabaseAdminClient, verifyAdminSessionCookie } from '@/lib/adminAuth';
import { Article } from '@/types/database';
import {
  articleRowToComparison,
  serializeComparisonArticlePayload,
} from '@/lib/compareArticles';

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
    .eq('silo', 'compare')
    .order('updated_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const comparisons = ((data as Article[]) || [])
    .map(articleRowToComparison)
    .filter(Boolean);

  return NextResponse.json({ comparisons });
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
    const productAId = String(body.product_a_id || '').trim();
    const productBId = String(body.product_b_id || '').trim();

    if (!title || !slug || !productAId || !productBId) {
      return NextResponse.json(
        { error: 'กรุณากรอกชื่อเรื่อง, Slug และเลือกสินค้าทั้ง 2 รุ่นให้ครบถ้วน' },
        { status: 400 }
      );
    }

    if (productAId === productBId) {
      return NextResponse.json(
        { error: 'กรุณาเลือกรุ่นสินค้า 2 รุ่นที่แตกต่างกัน' },
        { status: 400 }
      );
    }

    const payload = serializeComparisonArticlePayload({
      slug,
      title,
      target_keyword: body.target_keyword || null,
      summary: String(body.summary || ''),
      product_a_id: productAId,
      product_b_id: productBId,
      winner_id: body.winner_id || null,
      winner_reason: String(body.winner_reason || ''),
      comparison_points: Array.isArray(body.comparison_points) ? body.comparison_points : [],
      faqs: Array.isArray(body.faqs) ? body.faqs : [],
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
        { error: error?.message || 'บันทึกบทความเปรียบเทียบไม่สำเร็จ' },
        { status: 500 }
      );
    }

    revalidatePath('/compare');
    revalidatePath(`/compare/${slug}`);
    if (previousSlug && previousSlug !== slug) {
      revalidatePath(`/compare/${previousSlug}`);
    }
    revalidateSeoDiscovery();

    return NextResponse.json({
      comparison: articleRowToComparison(data as Article),
    });
  } catch {
    return NextResponse.json(
      { error: 'เกิดข้อผิดพลาดในการบันทึกคู่เปรียบเทียบ' },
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
    return NextResponse.json({ error: 'Missing comparison id' }, { status: 400 });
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

  revalidatePath('/compare');
  if (deleted?.slug) {
    revalidatePath(`/compare/${deleted.slug}`);
  }
  revalidateSeoDiscovery();

  return NextResponse.json({ ok: true });
}
