import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/adminAuth';
import {
  SHOPEE_CLICK_STATS_SILO,
  SHOPEE_CLICK_STATS_SLUG,
  articleRowToShopeeClickStats,
  normalizeAffiliateUrl,
  recordGoogleFollowClickInStats,
  recordShopeeClickInStats,
  sanitizePagePath,
  serializeShopeeClickStatsPayload,
} from '@/lib/shopeeClicks';
import { Article } from '@/types/database';

const BOT_UA_REGEX =
  /bot|crawler|spider|headless|lighthouse|prerender|slurp|mediapartners|facebookexternalhit|whatsapp|line-poker/i;

export async function POST(req: NextRequest) {
  try {
    const ua = req.headers.get('user-agent') || '';
    if (BOT_UA_REGEX.test(ua)) {
      return NextResponse.json({ ok: true, ignored: 'bot' });
    }

    const rawText = await req.text();
    if (!rawText || rawText.length > 4096) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    let body: Record<string, unknown>;
    try {
      body = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const kind = body.kind === 'google_follow' ? 'google_follow' : 'shopee';
    const linkUrl = typeof body.link_url === 'string' ? body.link_url.trim() : '';
    const linkText = typeof body.link_text === 'string' ? body.link_text.trim() : '';
    const pagePath = sanitizePagePath(typeof body.page_path === 'string' ? body.page_path : '/');
    const explicitSlug = typeof body.product_slug === 'string' ? body.product_slug.trim() : '';
    const position = typeof body.position === 'string' ? body.position.trim() : '';

    // Never count clicks originating inside /admin
    if (pagePath.startsWith('/admin')) {
      return NextResponse.json({ ok: true, ignored: 'admin' });
    }

    const supabase = getSupabaseAdminClient();
    if (!supabase) {
      return NextResponse.json({ ok: true, skipped: 'no_admin_client' });
    }

    // Handle Google Follow button click
    if (kind === 'google_follow') {
      const statsRes = await supabase
        .from('articles')
        .select('*')
        .eq('silo', SHOPEE_CLICK_STATS_SILO)
        .eq('slug', SHOPEE_CLICK_STATS_SLUG)
        .maybeSingle();

      const currentStats = articleRowToShopeeClickStats((statsRes.data as Article | null) || null);
      const nextStats = recordGoogleFollowClickInStats(currentStats, {
        page_path: pagePath,
        position: position || 'unknown',
        link_text: linkText,
      });

      const payload = serializeShopeeClickStatsPayload(nextStats);
      const { error } = await supabase
        .from('articles')
        .upsert(payload, { onConflict: 'slug' });

      if (error) {
        return NextResponse.json({ ok: false }, { status: 500 });
      }

      return NextResponse.json({ ok: true, kind: 'google_follow' });
    }

    // Validate URL shape for Shopee affiliate clicks
    if (!/^https?:\/\//i.test(linkUrl)) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    // Resolve product_slug & model_name either from explicit/URL path or by matching shopee_aff_url
    let matchedSlug: string | null = explicitSlug || null;
    let matchedModelName: string | null = null;

    if (!matchedSlug && pagePath.startsWith('/products/')) {
      const segment = pagePath.slice('/products/'.length).split('/')[0]?.trim();
      if (segment) {
        matchedSlug = decodeURIComponent(segment);
      }
    }

    const [statsRes, productsRes] = await Promise.all([
      supabase
        .from('articles')
        .select('*')
        .eq('silo', SHOPEE_CLICK_STATS_SILO)
        .eq('slug', SHOPEE_CLICK_STATS_SLUG)
        .maybeSingle(),
      supabase.from('products').select('slug, model_name, shopee_aff_url'),
    ]);

    const productRows =
      (productsRes.data as { slug: string; model_name: string; shopee_aff_url: string | null }[] | null) ||
      [];

    const normalizedClickedUrl = normalizeAffiliateUrl(linkUrl);

    // Prefer exact shopee_aff_url match first (especially accurate on multi-product pages like / or /wiki/[slug])
    const matchedByUrl = productRows.find(
      (p) => p.shopee_aff_url && normalizeAffiliateUrl(p.shopee_aff_url) === normalizedClickedUrl
    );
    if (matchedByUrl) {
      matchedSlug = matchedByUrl.slug;
      matchedModelName = matchedByUrl.model_name;
    } else if (matchedSlug) {
      const matchedBySlug = productRows.find((p) => p.slug === matchedSlug);
      if (matchedBySlug) {
        matchedModelName = matchedBySlug.model_name;
      }
    }

    const currentStats = articleRowToShopeeClickStats((statsRes.data as Article | null) || null);
    const nextStats = recordShopeeClickInStats(currentStats, {
      page_path: pagePath,
      link_url: linkUrl,
      link_text: linkText,
      product_slug: matchedSlug,
      model_name: matchedModelName,
    });

    const payload = serializeShopeeClickStatsPayload(nextStats);
    const { error } = await supabase
      .from('articles')
      .upsert(payload, { onConflict: 'slug' });

    if (error) {
      return NextResponse.json({ ok: false }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
