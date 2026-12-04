import { Brand, ProductWithBrand, DoorTypeOption, FaqItem } from '@/types/database';
import { MOCK_BRANDS, MOCK_PRODUCTS } from '@/data/mockProducts';

export interface DoorTypeInfo {
  id: string;
  slug: DoorTypeOption;
  name_th: string;
  name_en: string;
  description: string;
  min_door_thickness_mm: number;
  min_frame_width_mm: number;
  recommended_mortise: string[];
  key_cautions: string[];
}

export interface GuideArticle {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  guide_type: 'ranking' | 'budget' | 'condo' | 'airbnb' | 'house';
  cover_image: string;
  excerpt: string;
  content: string;
  featured_product_ids: string[];
  faqs: FaqItem[];
  author_name: string;
  published_at: string;
  updated_at: string;
}

export interface ComparisonArticle {
  id: string;
  slug: string;
  title: string;
  product_a_id: string;
  product_b_id: string;
  winner_id: string | null;
  winner_reason: string;
  summary: string;
  comparison_points: {
    category: string;
    product_a_spec: string;
    product_b_spec: string;
    verdict: string;
  }[];
  faqs: FaqItem[];
  updated_at: string;
}

export interface WikiArticle {
  id: string;
  slug: string;
  title: string;
  category:
    | 'buying_guide'
    | 'general'
    | 'measurement'
    | 'installation'
    | 'troubleshooting'
    | 'battery_maintenance';
  cover_image?: string | null;
  excerpt: string;
  content: string;
  featured_product_ids?: string[];
  steps: {
    step_number: number;
    title: string;
    instruction: string;
    caution?: string;
    image_url?: string;
  }[];
  faqs: FaqItem[];
  updated_at: string;
}

export const SAMPLE_DOOR_TYPES: DoorTypeInfo[] = [
  {
    id: 'dt-wooden',
    slug: 'wooden',
    name_th: 'ประตูไม้ทั่วไป / ประตู HDF คอนโด',
    name_en: 'Wooden & HDF Doors',
    description:
      'ประเภทประตูมาตรฐานที่รองรับกลอนประตูดิจิตอลได้หลากหลายที่สุด ทั้งแบบ Push-Pull, Lever Handle และ Mortise ตลับกุญแจมาตรฐาน 6068',
    recommended_mortise: ['ตลับกุญแจ 6068 มาตรฐาน', 'ตลับกุญแจเดือยตาย Single Deadbolt'],
    min_door_thickness_mm: 35,
    min_frame_width_mm: 100,
    key_cautions: [
      'ต้องเช็คว่าประตูเป็นไม้จริงหรือไม้กรอบกลวง (Hollow Core) หากเป็นไม้กลวงจุดยึดอาจไม่แข็งแรงพอ',
      'ระยะบังใบขอบประตูต้องกว้างอย่างน้อย 10-12 ซม. ไม่เช่นนั้นมือจับจะติดวงกบ',
      'หากมีลูกบิดหรือตลับกุญแจเดิม ต้องดูรอยเจาะเก่าว่ากลอนตัวใหม่ครอบมิดหรือไม่',
    ],
  },
  {
    id: 'dt-sliding',
    slug: 'sliding',
    name_th: 'ประตูบานเลื่อน / กรอบอะลูมิเนียม',
    name_en: 'Sliding & Narrow Frame Doors',
    description:
      'รวมกลอนประตูดิจิตอลสำหรับประตูบานเลื่อนกรอบอะลูมิเนียม/UPVC ที่ใช้ลิ้นล็อคแบบ "เขี้ยวเกี่ยว (Claw Hook Mortise)" หรือตลับกุญแจกรอบแคบ (Narrow Stile Mortise) ทั้งบานเลื่อนคู่และบานเลื่อนเดี่ยว',
    recommended_mortise: ['ลิ้นเกี่ยวสำหรับบานเลื่อน (Claw Hook)', 'ตลับกุญแจกรอบแคบ Narrow Stile 3585'],
    min_door_thickness_mm: 32,
    min_frame_width_mm: 50,
    key_cautions: [
      'ต้องเป็นลิ้นเกี่ยว (Claw Hook) เท่านั้น ลิ้นตรงธรรมดาจะล็อคบานเลื่อนไม่อยู่',
      'เฟรมอะลูมิเนียมต้องมีช่องภายในสำหรับฝังตลับกุญแจแคบ',
      'ระวังระยะรางเลื่อนชนกับความหนาของตัวเครื่องด้านในห้อง',
    ],
  },
  {
    id: 'dt-sliding-double',
    slug: 'sliding_double',
    name_th: 'ประตูบานเลื่อนคู่ (ชนกลาง)',
    name_en: 'Double Sliding Doors (Center-Meeting)',
    description:
      'ประตูบานเลื่อน 2 บานเลื่อนมาชนกันตรงกลาง มักพบในประตูหน้าบ้านอะลูมิเนียมหรือห้องรับแขก ต้องใช้กลอนตลับลิ้นเกี่ยว (Hook Bolt) ที่มีเบ้ารับสลักฝังบนสันบานอีกฝั่งได้อย่างพอดีและไม่ติดรางมุ้งลวด',
    recommended_mortise: ['ตลับลิ้นเกี่ยวคู่ Double-Sliding Hook Bolt', 'ตลับกรอบแคบ Narrow Stile 3585 / 2885'],
    min_door_thickness_mm: 30,
    min_frame_width_mm: 45,
    key_cautions: [
      'ต้องเช็กระยะห่างรอยต่อตรงกลางระหว่างบานทั้ง 2 ฝั่ง (ไม่ควรกว้างเกิน 3-5 มม.) เพื่อให้เขี้ยวเกี่ยวล็อคได้แน่น',
      'ตรวจสอบความหนาเฟรมทั้ง 2 บานว่ามีเนื้ออะลูมิเนียมหรือโครงสร้างพอฝังตลับกลอนและเบ้ารับสลัก (Strike Box)',
      'หากมีบานมุ้งลวดซ้อนด้านใน ต้องเช็กระยะห่างระหว่างบานกับมุ้งลวดเพื่อไม่ให้มือจับชน',
    ],
  },
  {
    id: 'dt-sliding-single',
    slug: 'sliding_single',
    name_th: 'ประตูบานเลื่อนเดี่ยว (ชนริม)',
    name_en: 'Single Sliding Doors (Side-Jamb)',
    description:
      'ประตูบานเลื่อน 1 บานที่เลื่อนไปปิดชนขอบวงกบริมผนัง นิยมใช้ในประตูทางออกหลังบ้าน ระเบียงคอนโด หรือประตูห้องกั้น ต้องใช้ตลับเขี้ยวเกี่ยว (Claw Hook) ยึดเข้ากับวงกบด้านข้างและระวังระยะมือจับติดเสาวงกบ',
    recommended_mortise: ['ตลับลิ้นเกี่ยว (Claw Hook) สำหรับชนวงกบ', 'ตลับกรอบแคบ Narrow Stile'],
    min_door_thickness_mm: 30,
    min_frame_width_mm: 45,
    key_cautions: [
      'เช็กความลึกของวงกบริมผนังว่าสามารถเจาะฝังเบ้ารับลิ้นเกี่ยวได้หรือไม่ (ระวังติดเสาปูนหรือเหล็กเส้น)',
      'วัดระยะห่างจากสันบานถึงเสาวงกบเมื่อปิดสนิท เพื่อไม่ให้ตัวเครื่องหรือมือจับเบียดชนผนัง',
      'หากติดตั้งบริเวณระเบียงหรือจุดที่โดนละอองฝน ควรเลือกรุ่นที่มีมาตรฐานกันน้ำ IP65 ขึ้นไป',
    ],
  },
  {
    id: 'dt-swing',
    slug: 'swing',
    name_th: 'ประตูบานสวิง',
    name_en: 'Swing Doors (Aluminium / Wood / UPVC)',
    description:
      'ประตูบานสวิงที่เปิดผลัก-ดึง (ทั้งกรอบอะลูมิเนียม ไม้ เหล็ก สแตนเลส หรือ UPVC) สามารถเลือกติดตั้งได้ทั้งรุ่นกรอบแคบสำหรับเฟรมอะลูมิเนียม และรุ่นก้านโยก/Push-Pull สำหรับบานกรอบกว้าง',
    recommended_mortise: ['ตลับกุญแจกรอบแคบ Narrow Stile', 'ตลับกุญแจมาตรฐาน 6068 / 5050'],
    min_door_thickness_mm: 32,
    min_frame_width_mm: 50,
    key_cautions: [
      'หากเป็นประตูบานสวิงกรอบอะลูมิเนียมหน้าแคบ ต้องเช็กความกว้างหน้าเฟรม (Stile Width) ก่อนเลือกรุ่นเพื่อไม่ให้ชนคิ้วกระจก',
      'กรณีบานสวิงเปิดได้ 2 ทาง (ผลักเข้า-ออก 180 องศา) ควรเช็กชนิดลิ้นล็อคว่าเป็นลิ้นตรง/เขี้ยวเกี่ยวที่ล็อคได้ทั้งสองทิศทางและโช้คฝังพื้นตั้งศูนย์บานตรงจุดล็อค',
      'หากมีกลอนหรือมือจับเดิม ควรวัดขนาดรอยเจาะเดิมเพื่อให้ตัวเครื่องใหม่ครอบปิดได้เรียบร้อย',
    ],
  },
  {
    id: 'dt-glass',
    slug: 'glass',
    name_th: 'ประตูกระจกบานเปลือย (Frameless Glass)',
    name_en: 'Frameless Glass Doors',
    description:
      'ประตูกระจกนิรภัยเทมเปอร์ ห้ามเจาะกระจกเด็ดขาด! ต้องใช้กลอนดิจิตอลระบบหนีบกระจก (U-Clamp Bracket) ยึดด้วยกาวอุตสาหกรรมแรงยึดสูงและสกรูหนีบ',
    recommended_mortise: ['แคลมป์หนีบขอบกระจก (Glass Clamp Bracket)'],
    min_door_thickness_mm: 10,
    min_frame_width_mm: 0,
    key_cautions: [
      'ห้ามเจาะกระจกเทมเปอร์เด็ดขาด มิฉะนั้นกระจกจะแตกละเอียดทั้งบาน',
      'ความหนากระจกต้องอยู่ระหว่าง 10-12 มม. หากบางกว่านี้กลอนจะหลวม',
      'ต้องดูว่าเป็นบานเดี่ยวชนผนัง หรือบานคู่ หากเป็นบานคู่ต้องสั่งตัวรับขอบกระจกเสริม (Glass Strike Box)',
    ],
  },
  {
    id: 'dt-outdoor',
    slug: 'outdoor',
    name_th: 'ประตูรั้วภายนอก / ทนแดดกันฝน',
    name_en: 'Outdoor Weatherproof Gates',
    description:
      'กลอนสำหรับประตูรั้วหน้าบ้าน หรือประตูที่ต้องโดนละอองฝนและแสงแดดส่องตรง จำเป็นต้องมีมาตรฐานกันน้ำ IP65 ขึ้นไป และมีฝาครอบกันน้ำสำหรับแป้นสแกน',
    recommended_mortise: ['ตลับ Rim Lock ภายนอก', 'ตลับกันน้ำสแตนเลส 304'],
    min_door_thickness_mm: 30,
    min_frame_width_mm: 60,
    key_cautions: [
      'ต้องดูมาตรฐาน IP Rating ชัดเจน (อย่างน้อย IP65 หน้าสัมผัสภายนอก)',
      'ระวังความร้อนจากแดดบ่ายของเมืองไทย อาจทำให้เซนเซอร์หรือจอสัมผัสเอ๋อหากไม่มีหลังคาบังแดด',
      'ควรเลือกรุ่นที่ปลดล็อค 2 ฝั่ง (Double-sided Access) สำหรับประตูรั้วโปร่ง เพื่อกันคนล้วงมือมาเปิดจากข้างนอก',
    ],
  },
];

export const SAMPLE_GUIDES: GuideArticle[] = [
  {
    id: 'g-condo-ranking',
    slug: 'best-digital-door-locks-condo',
    title: '10 กลอนประตูดิจิตอลสำหรับคอนโดที่ดีที่สุด (อัปเดต 2026)',
    subtitle: 'คัดเลือกรุ่นที่ช่างคอนโดแนะนำ ผ่านเกณฑ์นิติ ไม่กระทบโครงสร้างบานประตู',
    guide_type: 'condo',
    cover_image: 'https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=1200&q=80',
    excerpt:
      'เปรียบเทียบกลอนประตูคอนโดรุ่นยอดนิยม ทั้งแบบ 3D Face, Apple HomeKey และรุ่นงบประหยัด พร้อมเช็คลิสต์ที่ต้องคุยนิติก่อนติดตั้ง',
    content: `การเปลี่ยนกลอนประตูดิจิตอลในคอนโดมิเนียม มีข้อจำกัดทางเทคนิคและระเบียบนิติบุคคลที่ต้องคำนึงถึงมากกว่าบ้านเดี่ยวทั่วไป โดยเฉพาะเรื่อง "การคงสภาพบานประตูทางเดินส่วนกลาง (Fire-rated Door)" และ "รอยเจาะเดิมของตลับลูกบิดหรือ Mortise เก่า"

### สิ่งที่ช่างระบบล็อคอยากเตือนชาวคอนโดก่อนสั่งซื้อ:
1. **เช็ครอยเจาะตลับเดิม (Mortise Cutout)**: ประตูคอนโดส่วนใหญ่มักมีตลับกุญแจเดิมฝังอยู่ในบาน หากเลือกรุ่นที่มีขนาดตลับเล็กกว่า จะเห็นรอยบากไม้เดิมเว้าแหว่ง จำเป็นต้องสั่งแผ่นเพลทรองสแตนเลส (Sub-plate) มาปิด
2. **ห้ามใช้ถ่าน Carbon Zinc หรือถ่านชาร์จทั่วไป**: ประตูดิจิตอลกินกระแสไฟสูงขณะมอเตอร์ทำงาน ต้องใช้ "ถ่าน Alkaline คุณภาพสูง (เช่น Panasonic Evolta หรือ Duracell)" เพื่อป้องกันปัญหาถ่านเยิ้มทำลายแผงวงจรหลัก
3. **พอร์ตกระตุ้นไฟฉุกเฉิน (Type-C)**: ต้องพกพาหรือมี Power Bank ในห้องเพื่อความอุ่นใจหากลืมเปลี่ยนถ่านจนหมดสนิท`,
    featured_product_ids: [
      'a1b2c3d4-0001-4000-8000-000000000001', // Philips DDL702E
      'a1b2c3d4-0002-4000-8000-000000000002', // Aqara D100
      'a1b2c3d4-0004-4000-8000-000000000004', // Xiaomi E10
    ],
    faqs: [
      {
        question: 'เปลี่ยนกลอนประตูห้องคอนโด ต้องขอนิติบุคคลก่อนไหม?',
        answer:
          'ต้องแจ้งนิติบุคคลเสมอครับ เพราะประตูห้องคอนโดฝั่งทางเดินส่วนกลางถือเป็นทรัพย์สินที่ต้องคุม Mood & Tone และบางโครงการเป็นประตูทนไฟ (Fire Door) ซึ่งหากเจาะผิดวิธีอาจทำให้ประกันอาคารไม่คุ้มครอง ควรเลือกรุ่นที่มีดีไซน์สีดำหรือสีเข้มสุภาพตามมาตรฐานส่วนใหญ่',
      },
      {
        question: 'หากถ่านหมดตอนอยู่ข้างนอกห้อง จะเข้าห้องอย่างไร?',
        answer:
          'กลอนประตูดิจิตอลทุกตัวที่ได้มาตรฐานความปลอดภัย จะมีช่องเสียบไฟฉุกเฉิน (มักเป็นพอร์ต Type-C หรือขั้วถ่าน 9V) อยู่ด้านใต้เครื่องฝั่งนอกห้อง เพียงนำ Power Bank มาเสียบไฟ กลอนจะเปิดระบบให้สแกนนิ้วหรือกดรหัสได้ทันที นอกจากนี้ยังมี "กุญแจกลไกสำรอง (Mechanical Key)" ซึ่งแนะนำให้เก็บไว้ในรถหรือกระเป๋าทำงานเสมอ',
      },
    ],
    author_name: 'วิศวกรและผู้เชี่ยวชาญด้านระบบล็อค (Locksmith Consultant)',
    published_at: '2026-01-15T00:00:00Z',
    updated_at: '2026-02-01T00:00:00Z',
  },
];

export const SAMPLE_COMPARISONS: ComparisonArticle[] = [
  {
    id: 'cmp-conlock-x1-vs-x30',
    slug: 'conlock-cl-x1-vs-conlock-cl-x30',
    title: 'เปรียบเทียบ Conlock CL-X1 vs CL-X30: รุ่นประหยัดขายดี vs Full-Auto Push-Pull',
    product_a_id: 'conlock-cl-x1',
    product_b_id: 'conlock-cl-x30',
    winner_id: 'conlock-cl-x30',
    winner_reason:
      'หากงบประมาณถึง Conlock CL-X30 ให้ความสะดวกเหนือกว่าด้วยระบบ Full-Auto ที่ปลดล็อคแล้วดันเปิดได้ทันที และใช้กับบานเลื่อนได้ด้วย ส่วน CL-X1 ชนะขาดเรื่องความประหยัดและคุ้มค่าที่สุดสำหรับประตูคอนโด',
    summary:
      'เปรียบเทียบ 2 รุ่นยอดนิยมจาก Conlock ระหว่างรุ่นประหยัดยอดขาย 5,000+ ชิ้น (CL-X1) กับรุ่นมือจับยาว Full-Automatic (CL-X30) ว่าประตูแบบไหนควรเลือกรุ่นใด',
    comparison_points: [
      {
        category: 'ระบบการเปิด-ปิด (Lock Operation)',
        product_a_spec: 'Semi-Auto (ต้องกดก้านโยกเพื่อเปิด)',
        product_b_spec: 'Full-Automatic (ล็อคอัตโนมัติทันทีเมื่อปิด)',
        verdict: 'CL-X30 สะดวกกว่ามาก โดยเฉพาะเวลาถือของเต็มมือ',
      },
      {
        category: 'ประเภทประตูที่รองรับ',
        product_a_spec: 'ประตูไม้บานเปิด / ประตูคอนโดมาตรฐาน',
        product_b_spec: 'รองรับทั้งประตูบานเปิด และประตูบานเลื่อน',
        verdict: 'CL-X30 ยืดหยุ่นกว่า ใช้กับบานเลื่อนได้',
      },
      {
        category: 'การดูแลเรื่องพลังงาน',
        product_a_spec: 'ถ่านอัลคาไลน์ AA 4 ก้อน (หาซื้อง่าย)',
        product_b_spec: 'แบตเตอรี่ลิเธียมรีชาร์จในตัว',
        verdict: 'CL-X1 เปลี่ยนถ่านได้ทันทีไม่ต้องรอชาร์จ',
      },
    ],
    faqs: [
      {
        question: 'ระหว่าง Conlock CL-X1 กับ CL-X30 ประตูคอนโดควรเลือกตัวไหน?',
        answer:
          'ถ้าประตูคอนโดของคุณเป็นบานไม้เปิด-ปิดทั่วไป และอยากประหยัดงบ CL-X1 ตอบโจทย์มากที่สุดครับ แต่ถ้าชอบดีไซน์ Push-Pull ทรงยาวทันสมัยและไม่อยากคอยล็อคเอง เลือก CL-X30 จะจบกว่าครับ',
      },
    ],
    updated_at: '2026-11-28T00:00:00Z',
  },
  {
    id: 'cmp-philips-vs-aqara',
    slug: 'philips-ddl702e-vs-aqara-d100',
    title: 'เปรียบเทียบ Philips DDL702E vs Aqara D100 Zigbee: ศึกกลอน Push-Pull รุ่นยอดนิยม',
    product_a_id: 'a1b2c3d4-0001-4000-8000-000000000001', // Philips DDL702E
    product_b_id: 'a1b2c3d4-0002-4000-8000-000000000002', // Aqara D100
    winner_id: 'a1b2c3d4-0001-4000-8000-000000000001',
    winner_reason:
      'Philips DDL702E โดดเด่นกว่าด้วยระบบสแกนใบหน้า 3D แบบไม่ต้องแตะเครื่อง ส่วน Aqara D100 เหนือกว่าเรื่อง Apple Home Key และอีโคซิสเต็ม Smart Home ในราคาที่เข้าถึงง่ายกว่า',
    summary:
      'ทั้งสองรุ่นเป็นกลอนดิจิตอลแบบ Push-Pull ที่ได้รับความนิยมสูงสุดในตลาดคอนโดระดับบน โดย Philips จะเน้นความสะดวกขั้นสุดด้วย 3D Face Recognition ส่วน Aqara เน้นความคล่องตัวของสาวก Apple Ecosystem',
    comparison_points: [
      {
        category: 'ระบบเปิดประตู (Operation)',
        product_a_spec: 'สแกนใบหน้า 3D AI + สแกนนิ้ว + รหัสผ่าน',
        product_b_spec: 'Apple Home Key (NFC) + สแกนนิ้ว + รหัสผ่าน',
        verdict: 'Philips สะดวกกว่าเมื่อถือของเต็มมือ ไม่ต้องหยิบโทรศัพท์',
      },
      {
        category: 'อีโคซิสเต็ม Smart Home',
        product_a_spec: 'Philips EasyKey App (WiFi Direct)',
        product_b_spec: 'Apple HomeKit, Aqara Home, Matter over Bridge',
        verdict: 'Aqara ชนะขาดเรื่องการเชื่อมต่อระบบเปิดไฟแอร์อัตโนมัติ',
      },
      {
        category: 'ความต้องการความหนาประตู',
        product_a_spec: 'ความหนาขั้นต่ำ 38 มม.',
        product_b_spec: 'ความหนาขั้นต่ำ 40 มม.',
        verdict: 'Philips ติดตั้งกับประตูไม้มาตรฐาน 38 มม. ได้ยืดหยุ่นกว่า',
      },
    ],
    faqs: [
      {
        question: 'รุ่นไหนเหมาะกับประตูคอนโดมากกว่ากัน?',
        answer:
          'หากงบประมาณถึงและชอบความล้ำยุค เดินมาถึงหน้าห้องแล้วประตูปลดล็อคทันที แนะนำ Philips DDL702E ครับ แต่หากคุณใช้ iPhone หรือ Apple Watch เป็นประจำ Aqara D100 จะตอบโจทย์ความคุ้มค่าและคล่องตัวมากที่สุด',
      },
    ],
    updated_at: '2026-02-10T00:00:00Z',
  },
];

export const SAMPLE_WIKI_ARTICLES: WikiArticle[] = [
  {
    id: 'wiki-measure-door',
    slug: 'door-measurement-guide',
    title: 'คู่มือ 4 ขั้นตอนวัดขนาดประตู ก่อนสั่งซื้อกลอนประตูดิจิตอล (ไม่ให้เสียเงินฟรี)',
    category: 'measurement',
    excerpt:
      'สรุปวิธีวัดความหนาบานประตู ระยะบังใบ และเช็คตลับกุญแจเดิมด้วยตลับเมตร พร้อมตารางเทียบขนาดว่าประตูบ้านคุณใส่รุ่นไหนได้บ้าง',
    content: `ปัญหากว่า 80% ของคนที่สั่งซื้อ Digital Door Lock ทางออนไลน์แล้ว "ติดตั้งไม่ได้" ไม่ได้เกิดจากตัวสินค้าชำรุด แต่เกิดจากการไม่ได้วัดขนาดหน้างานอย่างละเอียดก่อนสั่งซื้อ!

ในฐานะช่างเทคนิคระบบล็อค นี่คือ 4 จุดตายที่คุณต้องหยิบตลับเมตรมาวัดเดี๋ยวนี้:`,
    steps: [
      {
        step_number: 1,
        title: 'วัดความหนาของบานประตู (Door Thickness)',
        instruction:
          'เปิดประตูออก แล้วใช้ตลับเมตรวัดความหนาของสันบานประตูในหน่วยมิลลิเมตร (มม.) โดยมาตรฐานกลอนดิจิตอลทั่วไปต้องการความหนาประตูอย่างน้อย 35 - 50 มม. หากเป็นบานไม้คอนโดมักจะอยู่ที่ 38 - 40 มม. ซึ่งติดตั้งได้พอดี',
        caution: 'หากประตูหนาน้อยกว่า 35 มม. ต้องใช้กลอนแบบ Rim Lock หรือเสริมแผ่นไม้รอง',
      },
      {
        step_number: 2,
        title: 'วัดระยะบังใบ หรือความกว้างของกรอบประตู (Stile Width)',
        instruction:
          'วัดระยะจากขอบบานประตูด้านข้าง เข้าไปจนถึงจุดที่เริ่มมีลูกฟัก คิ้วบัว หรือกระจก กลอนประตูแบบ Push-Pull ทรงยาวมักต้องการพื้นที่ว่างอย่างน้อย 100 - 120 มม. (10 - 12 ซม.)',
        caution: 'หากกรอบประตูกว้างน้อยกว่า 10 ซม. ตัวเครื่องหรือมือจับจะชนขอบคิ้ว ทำให้ปิดประตูไม่สนิท',
      },
      {
        step_number: 3,
        title: 'วัดระยะ Backset ของตลับกุญแจเดิม',
        instruction:
          'วัดระยะจากสันขอบประตู เข้ามาจนถึงกึ่งกลางของรูกุญแจหรือแกนหมุนลูกบิดเดิม โดยมาตรฐานตลับกุญแจในไทยส่วนใหญ่คือ 60 มม. หรือ 70 มม.',
      },
      {
        step_number: 4,
        title: 'ตรวจสอบระยะช่องว่างระหว่างประตูกับวงกบ (Door Gap)',
        instruction:
          'เมื่อปิดประตูสนิท ช่องว่างระหว่างสันประตูกับวงกบไม่ควรห่างเกิน 3 - 5 มม. หากห่างเกินไป ลิ้นล็อค (Latch Bolt) จะยื่นไปไม่ถึงเบ้ารับ ทำให้ระบบล็อคไม่ทำงาน',
      },
    ],
    faqs: [
      {
        question: 'ประตูไม้อัดกลวง (Hollow Door) สามารถติดกลอนดิจิตอลได้ไหม?',
        answer:
          'ไม่แนะนำสำหรับกลอนรุ่นหนักๆ แบบ Push-Pull ครับ เพราะภายในเป็นกระดาษรังผึ้งไม่มีเนื้อไม้ให้สกรูยึด อาจหลุดร่วงเมื่อถูกกระแทกแรงๆ หากจำเป็นต้องติด ควรเลือกแบบ Rim Lock ตัวเล็ก หรือให้ช่างเสริมโครงไม้เนื้อแข็งด้านในก่อน',
      },
    ],
    updated_at: '2026-02-12T00:00:00Z',
  },
];
