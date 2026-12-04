import {
  Brand,
  DoorTypeOption,
  LockStyleOption,
  ProductCategory,
  ProductWithBrand,
  UnlockMethodOption,
} from '@/types/database';

export const PRODUCT_CSV_COLUMNS = [
  'slug',
  'brand_slug',
  'model_name',
  'product_category',
  'lock_style',
  'price_min',
  'price_with_install',
  'has_shopee_install',
  'door_types',
  'min_door_thickness_mm',
  'min_stile_width_mm',
  'unlock_methods',
  'battery_type',
  'shopee_aff_url',
  'shopee_item_id',
  'image_url',
  'promo_badge',
  'commission_rate',
  'sold_count',
  'pros',
  'cons_from_reviews',
  'is_in_stock',
] as const;

export type ProductCsvColumn = (typeof PRODUCT_CSV_COLUMNS)[number];

const VALID_DOOR_TYPES = new Set<DoorTypeOption>([
  'wooden',
  'sliding',
  'sliding_double',
  'sliding_single',
  'swing',
  'glass',
  'outdoor',
]);

function normalizeDoorTypeToken(raw: string): DoorTypeOption | null {
  const token = raw.trim().toLowerCase();
  if (!token) return null;
  const normalizedKey = token.replace(/[\s-]+/g, '_') as DoorTypeOption;
  if (VALID_DOOR_TYPES.has(normalizedKey)) return normalizedKey;

  if (token.includes('บานเลื่อนคู่') || token.includes('ชนกลาง')) return 'sliding_double';
  if (token.includes('บานเลื่อนเดี่ยว') || token.includes('ชนริม')) return 'sliding_single';
  if (token.includes('บานสวิง')) return 'swing';
  if (token.includes('บานเลื่อน')) return 'sliding';
  if (token.includes('กระจก')) return 'glass';
  if (token.includes('ภายนอก') || token.includes('กันน้ำ')) return 'outdoor';
  if (token.includes('บานเปิด') || token.includes('ประตูไม้')) return 'wooden';
  return null;
}
const VALID_LOCK_STYLES = new Set<LockStyleOption>([
  'push_pull',
  'lever_handle',
  'rim_lock',
  'knob_replacement',
  'sliding_narrow',
  'glass_clamp',
]);
const VALID_UNLOCK_METHODS = new Set<UnlockMethodOption>([
  '3d_face',
  'palm_vein',
  'fingerprint',
  'keycard',
  'passcode',
  'otp_remote',
  'mechanical_key',
  'nfc_tag',
  'airtag',
  'app',
  'wifi_gateway',
  'google_home',
  'amazon_alexa',
  'voice_assistant',
  'apple_watch',
]);

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/** Exports products into an Excel-compatible UTF-8 BOM CSV string. */
export function productsToCsv(products: ProductWithBrand[]): string {
  const headerLine = PRODUCT_CSV_COLUMNS.join(',');
  const dataLines = products.map((p) => {
    const rowValues: Record<ProductCsvColumn, unknown> = {
      slug: p.slug,
      brand_slug: p.brand?.slug || '',
      model_name: p.model_name,
      product_category: p.product_category || 'lock',
      lock_style: p.lock_style || '',
      price_min: p.price_min ?? 0,
      price_with_install: p.price_with_install ?? '',
      has_shopee_install: p.has_shopee_install ? 'true' : 'false',
      door_types: (p.door_types || []).join('|'),
      min_door_thickness_mm: p.min_door_thickness_mm ?? 35,
      min_stile_width_mm: p.min_stile_width_mm ?? 100,
      unlock_methods: (p.unlock_methods || []).join('|'),
      battery_type: p.battery_type || '',
      shopee_aff_url: p.shopee_aff_url || '',
      shopee_item_id: p.shopee_item_id || '',
      image_url: p.image_url || '',
      promo_badge: p.promo_badge || '',
      commission_rate: p.commission_rate ?? '',
      sold_count: p.sold_count ?? 0,
      pros: (p.pros || []).join(' | '),
      cons_from_reviews: (p.cons_from_reviews || []).join(' | '),
      is_in_stock: p.is_in_stock ? 'true' : 'false',
    };
    return PRODUCT_CSV_COLUMNS.map((col) => escapeCsvCell(rowValues[col])).join(',');
  });

  return `\uFEFF${[headerLine, ...dataLines].join('\r\n')}\r\n`;
}

/** Builds a 1-row sample CSV template for admins to fill out in Excel or Google Sheets. */
export function buildProductTemplateCsv(defaultBrandSlug = 'conlock'): string {
  const headerLine = PRODUCT_CSV_COLUMNS.join(',');
  const sampleRow: Record<ProductCsvColumn, unknown> = {
    slug: 'sample-lock-model-2026',
    brand_slug: defaultBrandSlug,
    model_name: 'ตัวอย่างชื่อรุ่น กลอนประตูดิจิตอล (ลบหรือแก้แถวนี้ก่อนนำเข้า)',
    product_category: 'lock',
    lock_style: 'lever_handle',
    price_min: 5900,
    price_with_install: 6900,
    has_shopee_install: 'true',
    door_types: 'wooden|sliding',
    min_door_thickness_mm: 35,
    min_stile_width_mm: 100,
    unlock_methods: 'fingerprint|keycard|passcode|app|mechanical_key',
    battery_type: 'ถ่านอัลคาไลน์ AA 4 ก้อน + พอร์ตฉุกเฉิน USB Type-C',
    shopee_aff_url: 'https://shopee.co.th/',
    shopee_item_id: '',
    image_url: '',
    promo_badge: 'รุ่นแนะนำ',
    commission_rate: 8,
    sold_count: 100,
    pros: 'จุดเด่นข้อที่ 1 | จุดเด่นข้อที่ 2',
    cons_from_reviews: 'ข้อสังเกตข้อที่ 1',
    is_in_stock: 'true',
  };
  const sampleLine = PRODUCT_CSV_COLUMNS.map((col) => escapeCsvCell(sampleRow[col])).join(',');
  return `\uFEFF${headerLine}\r\n${sampleLine}\r\n`;
}

/** RFC-4180 compliant CSV parser supporting UTF-8 BOM, quoted fields, commas, and multiline cells. */
export function parseCsvRecords(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, '');
  const records: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          currentCell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        currentCell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentCell);
      currentCell = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i++;
      currentRow.push(currentCell);
      if (currentRow.some((cell) => cell.trim() !== '')) {
        records.push(currentRow);
      }
      currentRow = [];
      currentCell = '';
    } else if (ch === '\n') {
      currentRow.push(currentCell);
      if (currentRow.some((cell) => cell.trim() !== '')) {
        records.push(currentRow);
      }
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += ch;
    }
  }

  if (currentCell !== '' || currentRow.length > 0) {
    currentRow.push(currentCell);
    if (currentRow.some((cell) => cell.trim() !== '')) {
      records.push(currentRow);
    }
  }

  return records;
}

function slugifyModel(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function parseBool(value: string, defaultValue: boolean): boolean {
  const v = value.trim().toLowerCase();
  if (!v) return defaultValue;
  if (['true', '1', 'yes', 'y', 'ใช่', 'มี', 'เปิด'].includes(v)) return true;
  if (['false', '0', 'no', 'n', 'ไม่', 'ไม่มี', 'ปิด'].includes(v)) return false;
  return defaultValue;
}

function parseNumber(value: string): number | null {
  const cleaned = value.replace(/[฿,%\s]/g, '').trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function splitList(value: string): string[] {
  if (!value.trim()) return [];
  const separator = value.includes('|') ? '|' : value.includes('\n') ? '\n' : ',';
  return value
    .split(separator)
    .map((s) => s.trim())
    .filter(Boolean);
}

export interface ParsedProductImportRow {
  rowNumber: number;
  payload: {
    brand_id: string;
    slug: string;
    shopee_item_id: string | null;
    model_name: string;
    product_category: ProductCategory;
    lock_style: LockStyleOption | null;
    image_url: string | null;
    price_min: number;
    price_with_install: number | null;
    door_types: DoorTypeOption[];
    min_door_thickness_mm: number;
    min_stile_width_mm: number;
    unlock_methods: UnlockMethodOption[];
    battery_type: string;
    has_shopee_install: boolean;
    promo_badge: string | null;
    commission_rate: number | null;
    sold_count: number;
    shopee_aff_url: string;
    pros: string[];
    cons_from_reviews: string[];
    is_in_stock: boolean;
  };
  brandSlug: string;
}

export interface CsvImportRowError {
  rowNumber: number;
  slug?: string;
  message: string;
}

export function parseProductCsvRows(
  csvText: string,
  brands: Brand[]
): {
  validRows: ParsedProductImportRow[];
  errors: CsvImportRowError[];
} {
  const records = parseCsvRecords(csvText);
  if (records.length < 2) {
    return {
      validRows: [],
      errors: [
        {
          rowNumber: 1,
          message: 'ไม่พบข้อมูลสินค้าในไฟล์ CSV (ต้องมีแถวหัวตารางและข้อมูลอย่างน้อย 1 แถว)',
        },
      ],
    };
  }

  const headers = records[0].map((h) => h.trim().toLowerCase());
  const colIndex = new Map<string, number>();
  headers.forEach((h, idx) => {
    if (h) colIndex.set(h, idx);
  });

  if (!colIndex.has('model_name')) {
    return {
      validRows: [],
      errors: [
        {
          rowNumber: 1,
          message: 'ไม่พบคอลัมน์ model_name ในแถวหัวตาราง กรุณาใช้รูปแบบจากไฟล์ตัวอย่างหรือไฟล์ที่ส่งออก',
        },
      ],
    };
  }

  const brandBySlug = new Map(brands.map((b) => [b.slug.toLowerCase(), b]));
  const brandByName = new Map(brands.map((b) => [b.name.toLowerCase(), b]));

  const validRows: ParsedProductImportRow[] = [];
  const errors: CsvImportRowError[] = [];

  const getCell = (row: string[], key: string): string => {
    const idx = colIndex.get(key);
    if (idx === undefined) return '';
    return (row[idx] ?? '').trim();
  };

  for (let i = 1; i < records.length; i++) {
    const row = records[i];
    const rowNumber = i + 1;

    const modelName = getCell(row, 'model_name');
    const rawSlug = getCell(row, 'slug');
    const slug = slugifyModel(rawSlug || modelName);

    if (!modelName) {
      errors.push({ rowNumber, slug, message: 'ไม่มีชื่อรุ่นสินค้า (model_name)' });
      continue;
    }

    if (!slug) {
      errors.push({
        rowNumber,
        message: `ไม่สามารถสร้าง slug ภาษาอังกฤษสำหรับ "${modelName}" กรุณากรอกคอลัมน์ slug`,
      });
      continue;
    }

    const brandInput = getCell(row, 'brand_slug') || getCell(row, 'brand_name') || getCell(row, 'brand');
    let matchedBrand: Brand | undefined;
    if (brandInput) {
      matchedBrand =
        brandBySlug.get(brandInput.toLowerCase()) ||
        brandByName.get(brandInput.toLowerCase());
      if (!matchedBrand) {
        errors.push({
          rowNumber,
          slug,
          message: `ไม่พบแบรนด์ "${brandInput}" ในระบบ (กรุณาใช้ brand_slug ที่มีอยู่ เช่น ${brands
            .map((b) => b.slug)
            .join(', ')})`,
        });
        continue;
      }
    } else {
      matchedBrand = brands[0];
      if (!matchedBrand) {
        errors.push({ rowNumber, slug, message: 'ยังไม่มีข้อมูลแบรนด์ในฐานข้อมูล' });
        continue;
      }
    }

    const rawCategory = getCell(row, 'product_category').toLowerCase();
    const productCategory: ProductCategory =
      rawCategory === 'accessory' ? 'accessory' : 'lock';

    const rawLockStyle = getCell(row, 'lock_style').toLowerCase() as LockStyleOption;
    const lockStyle: LockStyleOption | null = VALID_LOCK_STYLES.has(rawLockStyle)
      ? rawLockStyle
      : null;

    const priceMin = parseNumber(getCell(row, 'price_min'));
    if (priceMin === null || priceMin < 0) {
      errors.push({
        rowNumber,
        slug,
        message: 'ราคาสินค้า (price_min) ไม่ถูกต้องหรือไม่ใช่ตัวเลข',
      });
      continue;
    }

    const priceWithInstall = parseNumber(getCell(row, 'price_with_install'));
    const minThickness = parseNumber(getCell(row, 'min_door_thickness_mm'));
    const minStile = parseNumber(getCell(row, 'min_stile_width_mm'));
    const commissionRate = parseNumber(getCell(row, 'commission_rate'));
    const soldCount = parseNumber(getCell(row, 'sold_count'));

    const parsedDoorTypes = Array.from(
      new Set(
        splitList(getCell(row, 'door_types'))
          .map(normalizeDoorTypeToken)
          .filter((dt): dt is DoorTypeOption => dt !== null)
      )
    );

    const parsedUnlockMethods = splitList(getCell(row, 'unlock_methods'))
      .map((s) => s.toLowerCase() as UnlockMethodOption)
      .filter((um) => VALID_UNLOCK_METHODS.has(um));

    const pros = splitList(getCell(row, 'pros'));
    const cons = splitList(getCell(row, 'cons_from_reviews'));

    const shopeeAffUrl = getCell(row, 'shopee_aff_url') || 'https://shopee.co.th';
    const imageUrl = getCell(row, 'image_url') || null;
    const shopeeItemId = getCell(row, 'shopee_item_id') || null;
    const promoBadge = getCell(row, 'promo_badge') || null;
    const batteryType = getCell(row, 'battery_type') || 'ถ่านอัลคาไลน์ AA 4 ก้อน';

    validRows.push({
      rowNumber,
      brandSlug: matchedBrand.slug,
      payload: {
        brand_id: matchedBrand.id,
        slug,
        shopee_item_id: shopeeItemId,
        model_name: modelName,
        product_category: productCategory,
        lock_style: lockStyle,
        image_url: imageUrl,
        price_min: Math.round(priceMin),
        price_with_install:
          priceWithInstall !== null ? Math.round(priceWithInstall) : null,
        door_types:
          parsedDoorTypes.length > 0
            ? parsedDoorTypes
            : productCategory === 'lock'
              ? ['wooden']
              : [],
        min_door_thickness_mm:
          minThickness !== null ? Math.round(minThickness) : productCategory === 'lock' ? 35 : 0,
        min_stile_width_mm:
          minStile !== null ? Math.round(minStile) : productCategory === 'lock' ? 100 : 0,
        unlock_methods: parsedUnlockMethods,
        battery_type: batteryType,
        has_shopee_install: parseBool(
          getCell(row, 'has_shopee_install'),
          priceWithInstall !== null
        ),
        promo_badge: promoBadge,
        commission_rate: commissionRate,
        sold_count: soldCount !== null ? Math.max(0, Math.round(soldCount)) : 0,
        shopee_aff_url: shopeeAffUrl,
        pros,
        cons_from_reviews: cons,
        is_in_stock: parseBool(getCell(row, 'is_in_stock'), true),
      },
    });
  }

  return { validRows, errors };
}
