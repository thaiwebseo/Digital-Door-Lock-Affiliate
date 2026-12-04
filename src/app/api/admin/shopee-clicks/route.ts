import { NextResponse } from 'next/server';
import { getSupabaseAdminClient, verifyAdminSessionCookie } from '@/lib/adminAuth';
import {
  SHOPEE_CLICK_STATS_SILO,
  SHOPEE_CLICK_STATS_SLUG,
  articleRowToShopeeClickStats,
  createEmptyShopeeClickStats,
  serializeShopeeClickStatsPayload,
} from '@/lib/shopeeClicks';
import { Article } from '@/types/database';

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
    .eq('silo', SHOPEE_CLICK_STATS_SILO)
    .eq('slug', SHOPEE_CLICK_STATS_SLUG)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    stats: articleRowToShopeeClickStats((data as Article | null) || null),
  });
}

export async function DELETE() {
  const isAuthed = await verifyAdminSessionCookie();
  if (!isAuthed) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase Admin Client not configured' }, { status: 500 });
  }

  const empty = createEmptyShopeeClickStats();
  const payload = serializeShopeeClickStatsPayload(empty);
  const { error } = await supabase
    .from('articles')
    .upsert(payload, { onConflict: 'slug' });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, stats: empty });
}
