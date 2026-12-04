import {
  DoorTypeOption,
  FaqItem,
  LockStyleOption,
  ProductCategory,
  ProductWithBrand,
  UnlockMethodOption,
} from '@/types/database';

export type AdminView =
  | 'overview'
  | 'featured'
  | 'products'
  | 'new'
  | 'edit'
  | 'brands'
  | 'comparisons'
  | 'guides'
  | 'articles'
  | 'ads'
  | 'seo'
  | 'media';

export interface StoredMediaItem {
  name: string;
  brand?: string;
  path: string;
  url: string;
  size: number | null;
  createdAt: string | null;
  source?: 'hostinger' | 'supabase';
}

export interface AdminDashboardStats {
  total: number;
  lockCount: number;
  accessoryCount: number;
  inStockCount: number;
  outOfStockCount: number;
  completeCount: number;
  incompleteCount: number;
  totalSold: number;
  incompleteItems: ProductWithBrand[];
  doorBreakdown: {
    type: DoorTypeOption;
    label: string;
    count: number;
  }[];
  brandBreakdown: {
    id: string;
    name: string;
    count: number;
  }[];
}

export interface AdminProductFormState {
  editingId: string | null;
  editingSlug: string | null;
  brandId: string;
  modelName: string;
  slug: string;
  shopeeItemId: string;
  productCategory: ProductCategory;
  lockStyle: LockStyleOption | '';
  imageUrl: string;
  shopeeAffUrl: string;
  priceMin: string;
  priceWithInstall: string;
  doorTypes: DoorTypeOption[];
  minThickness: string;
  minStile: string;
  unlockMethods: UnlockMethodOption[];
  batteryType: string;
  hasShopeeInstall: boolean;
  promoBadge: string;
  commissionRate: string;
  soldCount: string;
  prosText: string;
  consText: string;
  isInStock: boolean;
  customFaqs: FaqItem[];
}

export const ALL_DOOR_TYPES: DoorTypeOption[] = [
  'wooden',
  'sliding',
  'sliding_double',
  'sliding_single',
  'swing',
  'glass',
  'outdoor',
];

export const ALL_UNLOCK_METHODS: UnlockMethodOption[] = [
  '3d_face',
  'palm_vein',
  'fingerprint',
  'keycard',
  'passcode',
  'mechanical_key',
  'app',
  'apple_watch',
  'nfc_tag',
  'airtag',
  'wifi_gateway',
  'otp_remote',
  'google_home',
  'amazon_alexa',
  'voice_assistant',
];

export const LOCK_STYLES: { value: LockStyleOption | ''; label: string }[] = [
  { value: '', label: '— ไม่ระบุ / อุปกรณ์เสริม —' },
  { value: 'push_pull', label: 'Push-Pull (มือจับยาว / สแกนหน้า)' },
  { value: 'lever_handle', label: 'Lever Handle (ก้านโยกมาตรฐาน)' },
  { value: 'sliding_narrow', label: 'Sliding Narrow (บานเลื่อน / กรอบแคบ)' },
  { value: 'knob_replacement', label: 'Knob Replacement (แทนลูกบิดเดิม)' },
  { value: 'rim_lock', label: 'Rim Lock (ติดเสริมไม่ต้องรื้อของเดิม)' },
  { value: 'glass_clamp', label: 'Glass Clamp (หนีบกระจกบานเปลือย)' },
];

export const GRANT_SQL_SNIPPET = `GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON TABLE public.brands, public.products, public.articles TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;`;

export function createEmptyProductForm(defaultBrandId: string): AdminProductFormState {
  return {
    editingId: null,
    editingSlug: null,
    brandId: defaultBrandId,
    modelName: '',
    slug: '',
    shopeeItemId: '',
    productCategory: 'lock',
    lockStyle: 'lever_handle',
    imageUrl: 'https://thaimediacdn.com/doorlock/conlock/',
    shopeeAffUrl: 'https://s.shopee.co.th/',
    priceMin: '',
    priceWithInstall: '',
    doorTypes: ['wooden'],
    minThickness: '35',
    minStile: '100',
    unlockMethods: ['fingerprint', 'keycard', 'passcode', 'mechanical_key', 'app'],
    batteryType: 'ถ่านอัลคาไลน์ AA 4 ก้อน + USB Type-C',
    hasShopeeInstall: true,
    promoBadge: '',
    commissionRate: '9',
    soldCount: '0',
    prosText: '',
    consText: '',
    isInStock: true,
    customFaqs: [],
  };
}

export function getMissingSpecReasons(p: ProductWithBrand): string[] {
  const reasons: string[] = [];
  if (!p.image_url || !p.image_url.trim()) {
    reasons.push('ยังไม่มีรูปสินค้า');
  }
  const hasPlaceholder = [...(p.pros || []), ...(p.cons_from_reviews || [])].some((txt) =>
    txt.includes('รอเติมรายละเอียดสเปกเพิ่มเติม')
  );
  if (hasPlaceholder) {
    reasons.push('ยังมีข้อความ "รอเติมรายละเอียดสเปกเพิ่มเติม"');
  }
  if (!p.pros || p.pros.length === 0) {
    reasons.push('ยังไม่มีจุดเด่น');
  }

  if (p.product_category !== 'accessory') {
    if (!p.door_types || p.door_types.length === 0) {
      reasons.push('ยังไม่ระบุประเภทประตู');
    }
    if (!p.unlock_methods || p.unlock_methods.length === 0) {
      reasons.push('ยังไม่ระบุระบบปลดล็อค');
    }
    if (!p.min_door_thickness_mm || p.min_door_thickness_mm <= 0) {
      reasons.push('ยังไม่ระบุความหนาประตู');
    }
  }
  return reasons;
}

export function isProductSpecIncomplete(p: ProductWithBrand): boolean {
  return getMissingSpecReasons(p).length > 0;
}

export function productToFormState(
  p: ProductWithBrand,
  customFaqs: FaqItem[] = []
): AdminProductFormState {
  return {
    editingId: p.id,
    editingSlug: p.slug,
    brandId: p.brand_id,
    modelName: p.model_name,
    slug: p.slug,
    shopeeItemId: p.shopee_item_id || '',
    productCategory: p.product_category,
    lockStyle: p.lock_style || '',
    imageUrl: p.image_url || '',
    shopeeAffUrl: p.shopee_aff_url,
    priceMin: String(p.price_min),
    priceWithInstall: p.price_with_install ? String(p.price_with_install) : '',
    doorTypes: p.door_types || [],
    minThickness: String(p.min_door_thickness_mm),
    minStile: String(p.min_stile_width_mm),
    unlockMethods: p.unlock_methods || [],
    batteryType: p.battery_type,
    hasShopeeInstall: p.has_shopee_install,
    promoBadge: p.promo_badge || '',
    commissionRate: p.commission_rate !== null ? String(p.commission_rate) : '',
    soldCount: String(p.sold_count || 0),
    prosText: (p.pros || []).join('\n'),
    consText: (p.cons_from_reviews || []).join('\n'),
    isInStock: p.is_in_stock,
    customFaqs: customFaqs.map((f) => ({ question: f.question, answer: f.answer })),
  };
}
