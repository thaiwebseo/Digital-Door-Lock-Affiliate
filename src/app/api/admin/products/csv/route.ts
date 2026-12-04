import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getSupabaseAdminClient, verifyAdminSessionCookie } from '@/lib/adminAuth';
import { revalidateSeoDiscovery } from '@/lib/revalidateSeo';
import {
  buildProductTemplateCsv,
  parseProductCsvRows,
  productsToCsv,
} from '@/lib/productCsv';
import { Brand, ProductWithBrand } from '@/types/database';

const MAX_CSV_BYTES = 5 * 1024 * 1024; // 5 MB

export async function GET(req: NextRequest) {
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

  const isTemplate = req.nextUrl.searchParams.get('template') === '1';
  if (isTemplate) {
    const { data: firstBrand } = await supabase
      .from('brands')
      .select('slug')
      .order('name', { ascending: true })
      .limit(1)
      .maybeSingle();

    const csv = buildProductTemplateCsv(firstBrand?.slug || 'conlock');
    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="doorlock-products-template.csv"',
        'Cache-Control': 'no-store',
      },
    });
  }

  const brandIdParam = req.nextUrl.searchParams.get('brandId')?.trim() || '';
  const brandSlugParam = req.nextUrl.searchParams.get('brandSlug')?.trim().toLowerCase() || '';
  const categoryParam = req.nextUrl.searchParams.get('category')?.trim() || 'all';
  const stockParam = req.nextUrl.searchParams.get('stock')?.trim() || 'all';
  const queryParam = req.nextUrl.searchParams.get('q')?.trim().toLowerCase() || '';

  let query = supabase
    .from('products')
    .select('*, brand:brands(*)')
    .order('sold_count', { ascending: false });

  if (brandIdParam && brandIdParam !== 'all') {
    query = query.eq('brand_id', brandIdParam);
  }
  if (categoryParam === 'lock' || categoryParam === 'accessory') {
    query = query.eq('product_category', categoryParam);
  }
  if (stockParam === 'in_stock') {
    query = query.eq('is_in_stock', true);
  } else if (stockParam === 'out_of_stock') {
    query = query.eq('is_in_stock', false);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  let rows = (data as ProductWithBrand[]) || [];
  if (brandSlugParam && brandSlugParam !== 'all') {
    rows = rows.filter((p) => (p.brand?.slug || '').toLowerCase() === brandSlugParam);
  }
  if (queryParam) {
    rows = rows.filter(
      (p) =>
        p.model_name.toLowerCase().includes(queryParam) ||
        p.slug.toLowerCase().includes(queryParam) ||
        (p.shopee_item_id || '').toLowerCase().includes(queryParam)
    );
  }

  const csv = productsToCsv(rows);
  const dateStamp = new Date().toISOString().slice(0, 10);

  const fileParts = ['doorlock-products'];
  const resolvedBrandSlug =
    brandSlugParam && brandSlugParam !== 'all'
      ? brandSlugParam
      : brandIdParam && brandIdParam !== 'all'
        ? rows[0]?.brand?.slug || 'brand'
        : '';
  if (resolvedBrandSlug) {
    fileParts.push(resolvedBrandSlug.replace(/[^a-z0-9-]/gi, ''));
  }
  if (categoryParam === 'lock' || categoryParam === 'accessory') {
    fileParts.push(categoryParam);
  }
  fileParts.push(dateStamp);

  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${fileParts.join('-')}.csv"`,
      'Cache-Control': 'no-store',
    },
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
    let csvText = '';
    const contentType = req.headers.get('content-type') || '';

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file');
      if (!file || !(file instanceof File)) {
        return NextResponse.json(
          { error: 'กรุณาเลือกไฟล์ CSV ที่ต้องการนำเข้า' },
          { status: 400 }
        );
      }
      if (file.size > MAX_CSV_BYTES) {
        return NextResponse.json(
          { error: 'ไฟล์ CSV มีขนาดใหญ่เกิน 5 MB' },
          { status: 400 }
        );
      }
      csvText = await file.text();
    } else {
      const body = await req.json();
      csvText = String(body?.csvText || '');
    }

    if (!csvText.trim()) {
      return NextResponse.json({ error: 'ไฟล์ CSV ว่างเปล่า' }, { status: 400 });
    }

    const [brandsRes, existingProductsRes] = await Promise.all([
      supabase.from('brands').select('*').order('name', { ascending: true }),
      supabase.from('products').select('slug'),
    ]);

    if (brandsRes.error) {
      return NextResponse.json({ error: brandsRes.error.message }, { status: 500 });
    }

    const brands = (brandsRes.data as Brand[]) || [];
    const existingSlugs = new Set(
      ((existingProductsRes.data as { slug: string }[]) || []).map((r) => r.slug)
    );

    const { validRows, errors } = parseProductCsvRows(csvText, brands);
    if (validRows.length === 0) {
      return NextResponse.json(
        {
          error: errors[0]?.message || 'ไม่พบแถวข้อมูลสินค้าที่ถูกต้องสำหรับนำเข้า',
          errors,
        },
        { status: 400 }
      );
    }

    // Deduplicate by slug within the uploaded CSV (latest row wins)
    const dedupedBySlug = new Map<string, (typeof validRows)[number]>();
    for (const row of validRows) {
      dedupedBySlug.set(row.payload.slug, row);
    }
    const finalRows = Array.from(dedupedBySlug.values());

    let createdCount = 0;
    let updatedCount = 0;
    for (const row of finalRows) {
      if (existingSlugs.has(row.payload.slug)) {
        updatedCount++;
      } else {
        createdCount++;
      }
    }

    const { error: upsertError } = await supabase
      .from('products')
      .upsert(
        finalRows.map((r) => r.payload),
        { onConflict: 'slug' }
      );

    if (upsertError) {
      return NextResponse.json(
        { error: upsertError.message || 'นำเข้าสินค้าไม่สำเร็จ', errors },
        { status: 500 }
      );
    }

    const { data: freshProducts } = await supabase
      .from('products')
      .select('*, brand:brands(*)')
      .order('sold_count', { ascending: false });

    revalidatePath('/', 'layout');
    revalidateSeoDiscovery();

    return NextResponse.json({
      ok: true,
      importedCount: finalRows.length,
      createdCount,
      updatedCount,
      skippedCount: errors.length,
      errors,
      products: (freshProducts as ProductWithBrand[]) || [],
    });
  } catch {
    return NextResponse.json(
      { error: 'เกิดข้อผิดพลาดในการประมวลผลไฟล์ CSV' },
      { status: 500 }
    );
  }
}
