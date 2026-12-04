export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

/**
 * ประเภทประตูที่รองรับ:
 * - 'wooden': ประตูบานเปิดทุกประเภท (ไม้ / อะลูมิเนียม / เหล็ก / สแตนเลส / UPVC / คอนโด)
 * - 'sliding': ประตูบานเลื่อนทั่วไป / กรอบอะลูมิเนียม ลิ้นเกี่ยว (Claw Hook)
 * - 'sliding_double': ประตูบานเลื่อนคู่ (ชนกลาง)
 * - 'sliding_single': ประตูบานเลื่อนเดี่ยว (ชนริม)
 * - 'swing': ประตูบานสวิง (เปิดผลัก-ดึง 2 ทาง หรือบานสวิงกรอบอะลูมิเนียม/ไม้)
 * - 'glass': ประตูกระจกบานเปลือย (Frameless Glass) ใช้ระบบหนีบ
 * - 'outdoor': ประตูรั้วหน้าบ้าน ทนแดดกันฝน IP65
 */
export type DoorTypeOption =
  | 'wooden'
  | 'sliding'
  | 'sliding_double'
  | 'sliding_single'
  | 'swing'
  | 'glass'
  | 'outdoor';

/**
 * รูปแบบระบบปลดล็อค:
 * - '3d_face': สแกนใบหน้า 3D แม่นยำแม้อยู่ในที่มืด
 * - 'palm_vein': สแกนเส้นเลือดฝ่ามือ ไร้การสัมผัส
 * - 'fingerprint': เซนเซอร์สแกนลายนิ้วมือ (Semiconductor / FPC)
 * - 'app': ปลดล็อคผ่าน Bluetooth / Wi-Fi ในสมาร์ทโฟน
 * - 'otp_remote': สร้างรหัสชั่วคราวผ่านแอปสำหรับแขกหรือแม่บ้าน
 * - 'keycard': คีย์การ์ด RFID / NFC
 */
export type UnlockMethodOption =
  | '3d_face'
  | 'palm_vein'
  | 'fingerprint'
  | 'keycard'
  | 'passcode'
  | 'otp_remote'
  | 'mechanical_key'
  | 'nfc_tag'
  | 'airtag'
  | 'app'
  | 'wifi_gateway'
  | 'google_home'
  | 'amazon_alexa'
  | 'voice_assistant'
  | 'apple_watch';

export type ProductCategory = 'lock' | 'accessory';

export type LockStyleOption =
  | 'push_pull'
  | 'lever_handle'
  | 'rim_lock'
  | 'knob_replacement'
  | 'sliding_narrow'
  | 'glass_clamp';

export type SiloType = 'door-type' | 'guides' | 'brands' | 'compare' | 'wiki';

export interface FaqItem {
  question: string;
  answer: string;
}

export interface Database {
  public: {
    Tables: {
      brands: {
        Row: {
          id: string;
          slug: string;
          name: string;
          warranty_info: string | null;
          description: string | null;
          banner_url?: string | null;
          official_store_url?: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['brands']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['brands']['Insert']>;
      };
      products: {
        Row: {
          id: string;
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
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['products']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['products']['Insert']>;
      };
      articles: {
        Row: {
          id: string;
          silo: SiloType | string;
          slug: string;
          title: string;
          target_keyword: string | null;
          excerpt: string | null;
          content_mdx: string;
          featured_product_ids: string[];
          faqs: FaqItem[];
          is_indexable: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['articles']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['articles']['Insert']>;
      };
    };
  };
}

export type Brand = Database['public']['Tables']['brands']['Row'];
export type Product = Database['public']['Tables']['products']['Row'];
export type Article = Database['public']['Tables']['articles']['Row'];

export type ProductWithBrand = Product & {
  brand?: Brand;
};
