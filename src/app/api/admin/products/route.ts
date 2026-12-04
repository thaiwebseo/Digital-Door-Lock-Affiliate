import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { revalidateSeoDiscovery } from '@/lib/revalidateSeo';
import {
  getAdminConfigStatus,
  getSupabaseAdminClient,
  verifyAdminSessionCookie,
} from '@/lib/adminAuth';
import { getSupabaseClient } from '@/lib/supabase';
import {
  PRODUCT_CUSTOM_FAQS_SLUG,
  articleRowToProductCustomFaqs,
  sanitizeFaqItems,
  serializeProductCustomFaqsPayload,
} from '@/lib/productFaqs';
import { Article } from '@/types/database';

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function formatSupabaseAdminError(error: { code?: string; message?: string } | null): string {
  if (!error) return 'เกิดข้อผิดพลาดในการเชื่อมต่อฐานข้อมูล';
  if (
    error.code === '42501' ||
    (error.message || '').toLowerCase().includes('permission denied')
  ) {
    return 'สิทธิ์การแก้ไขฐานข้อมูล (service_role) ยังไม่เปิดใน Supabase — กรุณารันคำสั่ง SQL GRANT ในกล่องแจ้งเตือนด้านบนของหน้า /admin';
  }
  return error.message || 'Database error';
}

function revalidateAllProductPaths(slugs: Array<string | null | undefined>, brandSlug?: string | null) {
  revalidatePath('/');
  revalidatePath('/products');
  revalidatePath('/accessories');
  revalidatePath('/guides/best-digital-door-locks-condo');
  revalidatePath('/door-type');
  revalidatePath('/door-type/wooden');
  revalidatePath('/door-type/sliding');
  revalidatePath('/door-type/sliding_double');
  revalidatePath('/door-type/sliding_single');
  revalidatePath('/door-type/swing');
  revalidatePath('/door-type/glass');
  revalidatePath('/door-type/outdoor');
  if (brandSlug) {
    revalidatePath(`/brands/${brandSlug}`);
  }
  for (const s of slugs) {
    if (s) {
      revalidatePath(`/products/${s}`);
    }
  }
  revalidateSeoDiscovery();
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

  const [brandsRes, productsRes] = await Promise.all([
    supabase.from('brands').select('*').order('name', { ascending: true }),
    supabase
      .from('products')
      .select('*, brand:brands(*)')
      .order('sold_count', { ascending: false }),
  ]);

  const adminError = brandsRes.error || productsRes.error;
  if (adminError) {
    const publicClient = getSupabaseClient();
    if (publicClient) {
      const [pubBrands, pubProducts] = await Promise.all([
        publicClient.from('brands').select('*').order('name', { ascending: true }),
        publicClient
          .from('products')
          .select('*, brand:brands(*)')
          .order('sold_count', { ascending: false }),
      ]);
      if (!pubBrands.error && !pubProducts.error) {
        return NextResponse.json({
          brands: pubBrands.data || [],
          products: pubProducts.data || [],
          dbWriteError: adminError.message,
        });
      }
    }

    return NextResponse.json(
      { error: formatSupabaseAdminError(adminError) },
      { status: 500 }
    );
  }

  return NextResponse.json({
    brands: brandsRes.data || [],
    products: productsRes.data || [],
    dbWriteError: null,
  });
}

export async function POST(req: NextRequest) {
  const status = getAdminConfigStatus();
  if (!status.isReady) {
    return NextResponse.json(
      { error: `Missing ENV: ${status.missing.join(', ')}` },
      { status: 500 }
    );
  }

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

    const brand_id = String(body.brand_id || '').trim();
    const model_name = String(body.model_name || '').trim();
    const rawSlug = String(body.slug || '').trim();
    const slug = rawSlug ? slugify(rawSlug) : slugify(model_name);
    const shopee_aff_url = String(body.shopee_aff_url || '').trim();
    const price_min = Number(body.price_min);

    if (!brand_id || !model_name || !slug || !shopee_aff_url || !Number.isFinite(price_min)) {
      return NextResponse.json(
        { error: 'กรุณากรอก แบรนด์, ชื่อรุ่น, Slug, ราคา และลิงก์ Shopee ให้ครบถ้วน' },
        { status: 400 }
      );
    }

    const payload = {
      brand_id,
      slug,
      shopee_item_id: body.shopee_item_id ? String(body.shopee_item_id).trim() : null,
      model_name,
      product_category: body.product_category === 'accessory' ? 'accessory' : 'lock',
      lock_style: body.lock_style || null,
      image_url: body.image_url ? String(body.image_url).trim() : null,
      price_min: Math.round(price_min),
      price_with_install:
        body.price_with_install !== null &&
        body.price_with_install !== undefined &&
        body.price_with_install !== ''
          ? Math.round(Number(body.price_with_install))
          : null,
      door_types: Array.isArray(body.door_types) ? body.door_types : ['wooden'],
      min_door_thickness_mm: Number(body.min_door_thickness_mm) || 0,
      min_stile_width_mm: Number(body.min_stile_width_mm) || 0,
      unlock_methods: Array.isArray(body.unlock_methods) ? body.unlock_methods : [],
      battery_type: String(body.battery_type || 'ถ่านอัลคาไลน์ AA 4 ก้อน').trim(),
      has_shopee_install: Boolean(body.has_shopee_install),
      promo_badge: body.promo_badge ? String(body.promo_badge).trim() : null,
      commission_rate:
        body.commission_rate !== null &&
        body.commission_rate !== undefined &&
        body.commission_rate !== ''
          ? Number(body.commission_rate)
          : null,
      sold_count: Number(body.sold_count) || 0,
      shopee_aff_url,
      pros: Array.isArray(body.pros)
        ? body.pros.map((s: string) => s.trim()).filter(Boolean)
        : [],
      cons_from_reviews: Array.isArray(body.cons_from_reviews)
        ? body.cons_from_reviews.map((s: string) => s.trim()).filter(Boolean)
        : [],
      is_in_stock: body.is_in_stock !== false,
    };

    const editingId = body.id ? String(body.id).trim() : null;
    const previousSlug = body.previous_slug ? String(body.previous_slug).trim() : null;

    const query = editingId
      ? supabase
          .from('products')
          .update(payload)
          .eq('id', editingId)
          .select('*, brand:brands(*)')
          .single()
      : supabase
          .from('products')
          .upsert(payload, { onConflict: 'slug' })
          .select('*, brand:brands(*)')
          .single();

    const { data, error } = await query;

    if (error) {
      return NextResponse.json({ error: formatSupabaseAdminError(error) }, { status: 500 });
    }

    // บันทึกหรือล้าง Custom FAQs รายสินค้า (หากส่ง custom_faqs มาใน payload)
    let savedCustomFaqs = undefined;
    if (Array.isArray(body.custom_faqs) && data?.id) {
      const cleanedFaqs = sanitizeFaqItems(body.custom_faqs);
      const { data: existingFaqRow } = await supabase
        .from('articles')
        .select('*')
        .eq('silo', 'site_settings')
        .eq('slug', PRODUCT_CUSTOM_FAQS_SLUG)
        .maybeSingle();

      const nextMap = articleRowToProductCustomFaqs((existingFaqRow as Article | null) || null);
      if (previousSlug && previousSlug !== slug) {
        delete nextMap[previousSlug];
      }
      if (cleanedFaqs.length > 0) {
        nextMap[data.id] = cleanedFaqs;
        delete nextMap[slug];
      } else {
        delete nextMap[data.id];
        delete nextMap[slug];
      }

      await supabase
        .from('articles')
        .upsert(serializeProductCustomFaqsPayload(nextMap), { onConflict: 'slug' });
      savedCustomFaqs = cleanedFaqs;
    }

    // สั่ง Revalidate แคชของหน้าเว็บทันที (รองรับ Production ISR บน Vercel)
    revalidateAllProductPaths([slug, previousSlug], data?.brand?.slug);

    return NextResponse.json({ product: data, customFaqs: savedCustomFaqs });
  } catch {
    return NextResponse.json(
      { error: 'เกิดข้อผิดพลาดในการบันทึกข้อมูล' },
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
    return NextResponse.json({ error: 'Missing product id' }, { status: 400 });
  }

  const { data: deleted, error } = await supabase
    .from('products')
    .delete()
    .eq('id', id)
    .select('slug, brand:brands(slug)')
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: formatSupabaseAdminError(error) }, { status: 500 });
  }

  const brandObj = deleted?.brand as { slug?: string } | { slug?: string }[] | null | undefined;
  const brandSlug = Array.isArray(brandObj) ? brandObj[0]?.slug : brandObj?.slug;
  revalidateAllProductPaths([deleted?.slug], brandSlug || 'conlock');

  return NextResponse.json({ ok: true });
}
