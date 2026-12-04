import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getSupabaseAdminClient, verifyAdminSessionCookie } from '@/lib/adminAuth';
import { Article } from '@/types/database';
import {
  GOOGLE_SETTINGS_SLUG,
  articleRowToAdBanner,
  articleRowToGoogleSettings,
  serializeAdBannerPayload,
  serializeGoogleSettingsPayload,
} from '@/lib/ads';

function sanitizeAdSlug(value: string): string {
  const cleaned = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  if (!cleaned) return `ad-${Date.now()}`;
  return cleaned.startsWith('ad-') ? cleaned : `ad-${cleaned}`;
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

  const [adsRes, settingsRes] = await Promise.all([
    supabase
      .from('articles')
      .select('*')
      .eq('silo', 'ad_banner')
      .order('updated_at', { ascending: false }),
    supabase
      .from('articles')
      .select('*')
      .eq('silo', 'site_settings')
      .eq('slug', GOOGLE_SETTINGS_SLUG)
      .maybeSingle(),
  ]);

  if (adsRes.error) {
    return NextResponse.json({ error: adsRes.error.message }, { status: 500 });
  }

  const ads = ((adsRes.data as Article[]) || [])
    .map(articleRowToAdBanner)
    .filter((item): item is NonNullable<typeof item> => Boolean(item))
    .sort((a, b) => a.sort_order - b.sort_order);

  const googleSettings = articleRowToGoogleSettings(
    (settingsRes.data as Article | null) || null
  );

  return NextResponse.json({ ads, googleSettings });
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

    // Case 1: Save Google Preferred Source Settings
    if (body.kind === 'google_settings') {
      const payload = serializeGoogleSettingsPayload(body.settings || {});
      const { data, error } = await supabase
        .from('articles')
        .upsert(payload, { onConflict: 'slug' })
        .select('*')
        .single();

      if (error || !data) {
        return NextResponse.json(
          { error: error?.message || 'บันทึกการตั้งค่า Google Follow ไม่สำเร็จ' },
          { status: 500 }
        );
      }

      revalidatePath('/', 'layout');
      return NextResponse.json({
        googleSettings: articleRowToGoogleSettings(data as Article),
      });
    }

    // Case 2: Save / Update Custom Ad Banner
    const title = String(body.title || '').trim();
    const imageUrl = String(body.image_url || '').trim();
    const linkUrl = String(body.link_url || '').trim();

    if (!title || !imageUrl || !linkUrl) {
      return NextResponse.json(
        { error: 'กรุณากรอกชื่อโฆษณา รูปแบนเนอร์ และลิงก์ปลายทางให้ครบถ้วน' },
        { status: 400 }
      );
    }

    const editingId = body.id ? String(body.id).trim() : null;
    const rawSlug = String(body.slug || '').trim() || `ad-${Date.now()}`;
    const slug = sanitizeAdSlug(rawSlug);

    const payload = serializeAdBannerPayload({
      slug,
      title,
      image_url: imageUrl,
      link_url: linkUrl,
      placements: Array.isArray(body.placements) ? body.placements : [],
      badge_text: body.badge_text !== undefined ? String(body.badge_text) : 'PR',
      sort_order: Number(body.sort_order ?? 10),
      is_active: body.is_active !== false,
    });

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
        { error: error?.message || 'บันทึกแบนเนอร์โฆษณาไม่สำเร็จ' },
        { status: 500 }
      );
    }

    revalidatePath('/', 'layout');
    return NextResponse.json({
      ad: articleRowToAdBanner(data as Article),
    });
  } catch {
    return NextResponse.json(
      { error: 'เกิดข้อผิดพลาดในการบันทึกข้อมูลโฆษณา' },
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
    return NextResponse.json({ error: 'Missing ad id' }, { status: 400 });
  }

  const { error } = await supabase
    .from('articles')
    .delete()
    .eq('id', id)
    .eq('silo', 'ad_banner');

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true });
}
