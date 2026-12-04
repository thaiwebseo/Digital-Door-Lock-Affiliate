# 📌 PROJECT RULES: Digital Door Lock Affiliate Website (Shopee Specialist)

เอกสารข้อกำหนดและมาตรฐานกลางในการพัฒนาเว็บไซต์ **Digital Door Lock Specialist** ด้วย **Next.js (App Router), TypeScript, Tailwind CSS, และ Supabase** เพื่อให้ได้ประสิทธิภาพสูงสุดทั้งด้าน **Technical SEO, Core Web Vitals, และ Conversion Rate Optimization (CRO)**

---

## 1. Architecture & Rendering Standards (สถาปัตยกรรมและการ Render)

### 1.1 Server Components First
- **Default เป็น React Server Components (RSC) เสมอ**: ทุกหน้าและคอมโพเนนต์ต้องรันบน Server เป็นหลัก เพื่อลด JavaScript Bundle ส่งตรง HTML ที่สมบูรณ์พร้อมเนื้อหาและ Schema สู่ Web Crawler
- **จำกัด Client Components (`"use client"`) ไว้เฉพาะจุดที่มี Interactive จำเป็นเท่านั้น**:
  - Filter / Sorter (ค้นหา/กรองรุ่นตามประเภทประตู, งบประมาณ, ฟังก์ชัน)
  - Accordion / FAQ Dropdown
  - Modal แสดงรูปภาพติดตั้งจริง หรือตารางเทียบสเปกแบบขยาย
  - Copy Coupon Code หรือ Quick Search
- **ห้ามประกาศ `"use client"` ทั้งหน้า Page เด็ดขาด**: แยกส่วนที่เป็น Dynamic UI ออกไปเป็นคอมโพเนนต์ย่อยใน `src/components/` แล้ว Import เข้ามาใน Server Page

### 1.2 Data Fetching & Caching Strategy
- ดึงข้อมูลผ่าน Supabase โดยใช้ Server Client ใน Server Component หรือ Data Access Layer (`src/lib/supabase/`)
- ใช้ Next.js Incremental Static Regeneration (ISR) / Tag-based Revalidation (`revalidateTag`) สำหรับข้อมูลสินค้า รีวิว และราคากลอนประตู
- หน้าสารบัญและเนื้อหาเชิงลึก (Guides, Wiki, Door-Type) ควรเป็น Static Render ล่วงหน้า (`generateStaticParams`) เพื่อโหลดได้ทันที (Sub-second TTFB)

---

## 2. Affiliate Links & Compliance Standards (มาตรฐานทราฟฟิกและลิงก์ Affiliate)

### 2.1 Attribute ของทุกลิงก์ Affiliate
ทุกลิงก์ที่พาออกไปยัง Shopee, ร้านค้าทางการ (Official Stores), หรือตัวแทนจำหน่าย **ต้องใส่ Attribute ต่อไปนี้ครบถ้วน 100%**:
```html
<a
  href="{affiliateUrl}"
  target="_blank"
  rel="sponsored nofollow noopener"
>
  เช็คราคาล่าสุดบน Shopee
</a>
```
- `rel="sponsored"`: จำเป็นตามข้อกำหนดของ Google Webmaster Guidelines สำหรับลิงก์ที่มีผลประโยชน์ทางการเงิน
- `rel="nofollow"`: ป้องกัน PageRank Leakage ไปยังภายนอก
- `rel="noopener"`: เพื่อความปลอดภัย (Security / Tabnabbing)
- `target="_blank"`: เปิดแท็บใหม่เพื่อไม่ให้เสียเซสชันผู้ใช้งานบนเว็บไซต์เรา

### 2.2 Affiliate UX & CRO Best Practices
- **สร้างคอมโพเนนต์กลาง `AffiliateButton` / `AffiliateLink`**: ห้ามเขียนแท็ก `<a>` เปล่าๆ เองในหน้าคอนเทนต์ เพื่อป้องกันการลืมใส่ `rel="sponsored nofollow noopener"`
- **บอกความโปร่งใส (Affiliate Disclosure)**: แสดงข้อความแจ้งเตือนที่ชัดเจนใต้หัวข้อหรือท้ายหน้า เช่น *"เว็บไซต์นี้อาจได้รับค่าตอบแทนเมื่อท่านสั่งซื้อสินค้าผ่านลิงก์ โดยไม่มีค่าใช้จ่ายเพิ่มเติมแก่ผู้ซื้อ"*
- **เน้นลิงก์ไปยัง Shopee Mall หรือ Official Store**: เพื่อสร้างความน่าเชื่อถือ ลดปัญหาสินค้าลอกเลียนแบบหรือประกันร้านหิ้ว

---

## 3. Technical SEO & Schema Standards (โครงสร้าง SEO และ Structured Data)

### 3.1 Dynamic Metadata
ทุกหน้าใน `src/app/` ต้องมีฟังก์ชัน `generateMetadata` เพื่อสร้าง:
- `title`: กระชับ ดึงดูด และมี Target Keyword ชัดเจน เช่น `[ชื่อรุ่น/ประเภท] ดีไหม? รีวิวเจาะลึก สเปก และวิธีเลือกซื้อ [ปี]`
- `description`: สรุปจุดเด่น ปัญหาที่พบบ่อย และคำแนะนำที่ผู้ใช้งานจะได้รับ (ความยาว 140–160 ตัวอักษร)
- `canonical`: ระบุ Canonical URL แบบ Absolute ป้องกัน Duplicate Content
- `openGraph` & `twitter`: รูปภาพ Featured Image อัตราส่วน 1.91:1 (1200x630 px) แสดงรายละเอียดรุ่นและแบรนด์ชัดเจน

### 3.2 JSON-LD Structured Data
ฝัง Schema รูปแบบ `<script type="application/ld+json">` ในระดับ Server Component โดยรองรับ:
1. **BreadcrumbList**: ทุกหน้าต้องมีเส้นทาง Breadcrumb ชัดเจนตาม Silo
2. **FAQPage**: สำหรับหน้าที่มีถาม-ตอบเรื่องการติดตั้ง การวัดประตู ปัญหาแบตเตอรี่หมด หรือการรับประกัน
3. **ItemList**: สำหรับหน้าจัดอันดับ (Guides) เช่น "10 กลอนประตูดิจิตอลสำหรับบานเลื่อนยอดนิยม"
4. **Product Schema**: สำหรับหน้ารีวิวเจาะลึกเฉพาะรุ่น (พร้อม AggregateRating, Brand, Offers)
5. **HowTo Schema**: สำหรับหน้า Wiki สอนวัดตลับกุญแจ (Mortise Lock) หรือเปลี่ยนถ่านฉุกเฉิน

### 3.3 Core Web Vitals & Media
- ใช้ `next/image` กำหนด `sizes`, `priority` สำหรับภาพ LCP (Hero Image / รูปกลอนประตูหน้าแรก)
- รูปภาพสินค้าทั้งหมดต้องใส่ `alt` ภาษาไทยเชิงบรรยายจริง เช่น `alt="กลอนประตูดิจิตอล Kaadas K9 ติดตั้งบนประตูไม้สัก"` ห้ามใช้ชื่อไฟล์เปล่าๆ

---

## 4. Tone of Voice & Content Standards (โทนเสียงและการนำเสนอเนื้อหา)

### 4.1 บุคลิกของเนื้อหา: "ผู้เชี่ยวชาญด้านระบบล็อคและความปลอดภัยบ้าน"
- **มืออาชีพแต่เข้าถึงง่าย**: ให้คำแนะนำจากมุมมองของช่างเทคนิคและที่ปรึกษาด้านความปลอดภัย ไม่ใช่เซลส์เชียร์ขายของ
- **เน้น "ความเข้ากันได้ของประตู" มาเป็นอันดับหนึ่ง**: 
  - กลอนรุ่นไหนดีแค่ไหน ถ้าติดตั้งกับประเภทประตูไม่ได้ = เสียเงินฟรี
  - ต้องเตือนเรื่อง **ความหนาของบานประตู, ระยะบังใบ (Stile Width), ชนิดตลับกุญแจ (Mortise Type)** เสมอ
- **วิเคราะห์ข้อดี-ข้อเสียอย่างตรงไปตรงมา (Unbiased Pros & Cons)**:
  - จุดเด่น vs ข้อจำกัดจริง เช่น การสแกนนิ้วมือตอนมือเปียก, ความเสถียรของแอปพลิเคชัน, การกินแบตเตอรี่
  - แนะนำระบบสำรองฉุกเฉินเสมอ (กุญแจกลไก Type-C Jump Start หรือ 9V Emergency Pin)
- **ภาษาไทยเป็นธรรมชาติ**: ใช้ศัพท์ทางเทคนิคที่ถูกต้องควบคู่กับคำอธิบายภาษาชาวบ้าน เช่น *ตลับกุญแจ (Mortise Lock)*, *ระบบล็อคอัตโนมัติ (Auto-Locking)*, *สลักนิรภัย (Deadbolt)*

---

## 5. Silo Architecture & Internal Linking Strategy

จัดโครงสร้างเว็บไซต์เป็น **4 Core Content Silos** + **1 Knowledge Base Silo** เพื่อสร้าง Topic Authority:

```
[Home: Digital Door Lock Specialist Hub]
  ├── Silo 1: Door Types (/door-type/[slug]) -> แบ่งตามประเภทวัสดุและโครงสร้างบานประตู
  ├── Silo 2: Buying Guides & Rankings (/guides/[slug]) -> คัดเลือกรุ่นตามงบประมาณ / การใช้งาน
  ├── Silo 3: Brands Deep-Dive (/brands/[slug]) -> รีวิวเจาะลึกมาตรฐานและบริการของแต่ละแบรนด์
  ├── Silo 4: Head-to-Head Compare (/compare/[slug]) -> ชนสเปกรุ่นต่อรุ่น ชี้ชัดรุ่นไหนเหมาะกับใคร
  └── Knowledge Base (/wiki/[slug]) -> คู่มือวัดขนาด, ปัญหาพบบ่อย, วิธีบำรุงรักษา
```

### กฎการเชื่อมโยงลิงก์ภายใน (Internal Linking Rules):
1. **Vertical Linking**: หน้าลูกใน Silo ต้องส่งลิงก์กลับหาหน้าหลักของ Silo เสมอ
2. **Contextual Cross-Silo Linking**:
   - หน้า `door-type` (เช่น ประตูกระจกบานเปลือย) ต้องลิงก์ไปยัง `guides` หรือ `brands` ที่มีรุ่นสำหรับกระจกโดยเฉพาะ
   - หน้า `guides` ต้องลิงก์ไปยัง `wiki` สอนวัดขนาดประตูก่อนสั่งซื้อ
   - หน้า `compare` ต้องลิงก์กลับไปหารีวิวเดี่ยวใน `brands` และประเภทประตูที่รองรับใน `door-type`
3. **ห้าม Orphan Pages**: ทุกหน้าต้องถูกเข้าถึงได้ผ่าน Breadcrumb หรือ Navigation Grid ภายใน 3 คลิกจากหน้าแรก

---

## 6. Database & Supabase Guidelines (โครงสร้างฐานข้อมูล)

- จัดการ Type Definitions รวมไว้ที่ `src/types/database.ts`
- Table หลักประกอบด้วย:
  - `door_locks`: ข้อมูลรุ่น, แบรนด์, ช่วงราคา, ประเภทประตูที่รองรับ, ระบบปลดล็อค, Affiliate Link บน Shopee
  - `brands`: ข้อมูลแบรนด์, ศูนย์บริการในไทย, ประกัน
  - `door_types`: ประเภทประตู (ไม้, บานเลื่อน, กระจก, ภายนอกกันน้ำ)
  - `guides`: บทความจัดอันดับและคู่มือการซื้อ
  - `comparisons`: การจับคู่เทียบสเปกระหว่าง 2 รุ่น
  - `wiki_articles`: บทความวัดขนาดและแก้ปัญหา
- เก็บค่าสเปกที่เป็นมาตรฐาน เช่น `unlock_methods` (fingerprint, pincode, card, app, key, face) และ `ip_rating` ไว้เป็น Array / Enum เพื่อนำไปทำ Filter ได้ง่าย

---

## 7. Component Organization

```
src/
├── app/                  # Next.js App Router (RSC Pages & Layouts)
├── components/
│   ├── ui/               # Reusable UI (Buttons, Accordion, Modal, Badge)
│   ├── seo/              # JsonLd, Breadcrumbs, CanonicalMeta
│   └── door-lock/        # Domain-specific components (ProductCard, SpecTable, FilterBar)
├── lib/                  # Supabase clients, utils, analytics
└── types/                # TypeScript Interfaces & Database Schema
```
