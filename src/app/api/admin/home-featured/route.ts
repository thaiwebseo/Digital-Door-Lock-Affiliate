import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getSupabaseAdminClient, verifyAdminSessionCookie } from '@/lib/adminAuth';
import {
  HOME_TOP_PICKS_SLUG,
  articleRowToHomeTopPicks,
  serializeHomeTopPicksPayload,
} from '@/lib/homeFeatured';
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
    .eq('slug', HOME_TOP_PICKS_SLUG)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    settings: articleRowToHomeTopPicks((data as Article | null) || null),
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
    const payload = serializeHomeTopPicksPayload(body?.settings || body || {});

    const { data, error } = await supabase
      .from('articles')
      .upsert(payload, { onConflict: 'slug' })
      .select('*')
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || 'บันทึกการตั้งค่า 3 รุ่นแนะนำไม่สำเร็จ' },
        { status: 500 }
      );
    }

    revalidatePath('/');
    return NextResponse.json({
      settings: articleRowToHomeTopPicks(data as Article),
    });
  } catch {
    return NextResponse.json(
      { error: 'เกิดข้อผิดพลาดในการบันทึกการตั้งค่า 3 รุ่นแนะนำ' },
      { status: 500 }
    );
  }
}
