import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getSupabaseAdminClient, verifyAdminSessionCookie } from '@/lib/adminAuth';
import {
  SEO_ANALYTICS_SETTINGS_SLUG,
  articleRowToSeoSettings,
  serializeSeoSettingsPayload,
} from '@/lib/seoSettings';
import { Article } from '@/types/database';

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
    .eq('silo', 'site_settings')
    .eq('slug', SEO_ANALYTICS_SETTINGS_SLUG)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    settings: articleRowToSeoSettings((data as Article | null) || null, false),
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
    const payload = serializeSeoSettingsPayload(body?.settings || body || {});

    const { data, error } = await supabase
      .from('articles')
      .upsert(payload, { onConflict: 'slug' })
      .select('*')
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || 'บันทึกการตั้งค่า SEO & Analytics ไม่สำเร็จ' },
        { status: 500 }
      );
    }

    revalidatePath('/', 'layout');
    revalidatePath('/');
    revalidatePath('/opengraph-image');
    revalidatePath('/icon');
    revalidatePath('/apple-icon');
    return NextResponse.json({
      settings: articleRowToSeoSettings(data as Article, false),
    });
  } catch {
    return NextResponse.json(
      { error: 'เกิดข้อผิดพลาดในการบันทึกการตั้งค่า SEO & Analytics' },
      { status: 500 }
    );
  }
}
