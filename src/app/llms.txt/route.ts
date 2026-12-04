import { NextResponse } from 'next/server';
import { SAMPLE_DOOR_TYPES } from '@/lib/data';
import { SITE_DESCRIPTION, SITE_NAME, buildSiteUrl } from '@/lib/site';
import {
  fetchBrands,
  fetchComparisonArticles,
  fetchGuideArticles,
  fetchProducts,
  fetchWikiArticles,
} from '@/lib/supabase';

export const revalidate = 3600;

export async function GET() {
  const [products, brands, comparisons, wikis, guides] = await Promise.all([
    fetchProducts({ includeAccessories: true, inStockOnly: true }),
    fetchBrands(),
    fetchComparisonArticles(),
    fetchWikiArticles(),
    fetchGuideArticles(),
  ]);

  const locks = products.filter((p) => p.product_category !== 'accessory');
  const accessories = products.filter((p) => p.product_category === 'accessory');

  const lines: string[] = [
    `# ${SITE_NAME}`,
    '',
    `> ${SITE_DESCRIPTION}`,
    '',
    `เว็บไซต์นี้จัดทำฐานข้อมูลเชิงวิศวกรรมสำหรับกลอนประตูดิจิตอล (Digital Door Lock) ในประเทศไทย เน้นความเข้ากันได้ของโครงสร้างบานประตู ${SAMPLE_DOOR_TYPES.length} ประเภท (บานเปิด, บานเลื่อนคู่ชนกลาง, บานเลื่อนเดี่ยวชนริม, บานสวิง, บานเลื่อนกรอบแคบ, กระจกบานเปลือย, ภายนอกกันน้ำ) ความหนาประตู (มม.) ระยะขอบบังใบ (Stile Width) ตลับกุญแจ (Mortise / Claw Hook / Rim) และเปรียบเทียบราคาเฉพาะเครื่องเทียบกับราคาพร้อมช่างติดตั้งใน กทม. และต่างจังหวัดบน Shopee Mall`,
    '',
    '## Core Navigation',
    `- [หน้าแรก & เครื่องมือคัดกรองกลอนตามบานประตู](${buildSiteUrl('/')})`,
    `- [แค็ตตาล็อกกลอนประตูดิจิตอล & อุปกรณ์เสริมทั้งหมด (กรองละเอียด)](${buildSiteUrl('/products')})`,
    `- [รวมคู่มือเลือกซื้อและจัดอันดับกลอนประตูดิจิตอล](${buildSiteUrl('/guides')})`,
    `- [เลือกกลอนตามประเภทประตู ${SAMPLE_DOOR_TYPES.length} แบบ](${buildSiteUrl('/door-type')})`,
    `- [รวมแบรนด์ร้านทางการ Shopee Mall](${buildSiteUrl('/brands')})`,
    `- [เครื่องมือเปรียบเทียบรุ่นชนรุ่น 2–3 รุ่น](${buildSiteUrl('/compare')})`,
    `- [อุปกรณ์เสริมและตู้เซฟดิจิตอล](${buildSiteUrl('/accessories')})`,
    `- [คลังความรู้และคู่มือวัดขนาดประตู](${buildSiteUrl('/wiki')})`,
    `- [เกี่ยวกับเรา เกณฑ์ประเมิน Spec Score และนโยบายความโปร่งใส](${buildSiteUrl('/about')})`,
    '',
    '## Ranking Guides',
    ...guides.map(
      (g) => `- [${g.title}](${buildSiteUrl(`/guides/${g.slug}`)}): ${g.excerpt}`
    ),
    '',
    '## Door Architecture Guides',
    ...SAMPLE_DOOR_TYPES.map(
      (dt) =>
        `- [${dt.name_th} (${dt.name_en})](${buildSiteUrl(`/door-type/${dt.slug}`)}): ${dt.description}`
    ),
    '',
    '## Official Brands',
    ...brands.map(
      (b) =>
        `- [${b.name}](${buildSiteUrl(`/brands/${b.slug}`)})${
          b.warranty_info ? `: ${b.warranty_info}` : ''
        }`
    ),
    '',
    '## Technical Wiki & Troubleshooting',
    ...wikis.map(
      (w) => `- [${w.title}](${buildSiteUrl(`/wiki/${w.slug}`)}): ${w.excerpt}`
    ),
    '',
    '## Head-to-Head Comparisons',
    ...comparisons.map(
      (c) => `- [${c.title}](${buildSiteUrl(`/compare/${c.slug}`)}): ${c.summary}`
    ),
    '',
    `## Digital Door Lock Specs (${locks.length} Models)`,
    ...locks.map((p) => {
      const installText = p.price_with_install
        ? ` / พร้อมติดตั้ง ฿${p.price_with_install.toLocaleString()}`
        : '';
      const doorTypes = p.door_types?.join(', ') || 'universal';
      return `- [${p.model_name}](${buildSiteUrl(`/products/${p.slug}`)}): แบรนด์ ${
        p.brand?.name || '-'
      } | เฉพาะเครื่อง ฿${p.price_min.toLocaleString()}${installText} | ความหนาประตู ≥ ${
        p.min_door_thickness_mm
      } มม. | ประตูที่รองรับ: ${doorTypes}`;
    }),
  ];

  if (accessories.length > 0) {
    lines.push(
      '',
      `## Accessories & Safes (${accessories.length} Items)`,
      ...accessories.map(
        (a) =>
          `- [${a.model_name}](${buildSiteUrl(`/products/${a.slug}`)}): ราคา ฿${a.price_min.toLocaleString()} | ${a.brand?.name || 'Official'}`
      )
    );
  }

  return new NextResponse(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=0, must-revalidate',
    },
  });
}
