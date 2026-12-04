import React from 'react';
import { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { fetchAccessories } from '@/lib/supabase';
import { buildPageMetadata, buildSiteUrl } from '@/lib/site';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { JsonLd, buildItemListSchema } from '@/components/seo/JsonLd';
import { Badge } from '@/components/ui/Badge';
import { ProductWithBrand } from '@/types/database';

export const revalidate = 3600;

export const metadata: Metadata = buildPageMetadata({
  title: 'อุปกรณ์เสริมกลอนประตูดิจิตอล & ตู้เซฟอัจฉริยะ (Gateway, คีย์การ์ด, รีโมท) | DoorLockSpec',
  description:
    'รวมอุปกรณ์เสริมแท้สำหรับกลอนประตูดิจิตอล Conlock ทั้ง Wi-Fi Gateway CL-G5/G2 คีย์การ์ด Mifare 13.56MHz รีโมทคอนโทรล เซนเซอร์ประตู และตู้เซฟดิจิตอล พร้อมลิงก์ Shopee Mall',
  path: '/accessories',
});

function AccessoryCard({ item }: { item: ProductWithBrand }) {
  return (
    <article className="bg-white border border-hairline rounded-lg p-5 flex flex-col justify-between hover:border-ink transition-colors group">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3 min-h-[24px]">
          {item.promo_badge ? (
            <Badge variant="shopee">{item.promo_badge}</Badge>
          ) : (
            <Badge variant="neutral">อุปกรณ์เสริมแท้</Badge>
          )}
          {item.sold_count > 0 && (
            <span className="font-mono text-sm text-slate-muted">
              ขายแล้ว {item.sold_count.toLocaleString()}+
            </span>
          )}
        </div>

        <Link
          href={`/products/${item.slug}`}
          className="relative block aspect-square bg-alabaster border border-hairline rounded overflow-hidden mb-4"
        >
          {item.image_url ? (
            <Image
              src={item.image_url}
              alt={item.model_name}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-200"
              sizes="(max-width: 768px) 100vw, 320px"
            />
          ) : (
            <span className="text-slate-muted text-[15px] flex items-center justify-center h-full">
              ไม่มีรูปสินค้า
            </span>
          )}
        </Link>

        <span className="font-mono text-sm font-semibold text-slate-muted uppercase tracking-wider">
          {item.brand?.name || 'Conlock'}
        </span>
        <h3 className="text-base font-bold text-ink mt-0.5 mb-2 line-clamp-2">
          <Link href={`/products/${item.slug}`} className="hover:text-shopee transition-colors">
            {item.model_name}
          </Link>
        </h3>

        {/* แหล่งจ่ายไฟ / จุดเด่นสั้น */}
        <div className="bg-alabaster border border-hairline rounded p-2.5 text-[15px] mb-3">
          <span className="text-slate-muted block text-sm">ระบบไฟ / คุณสมบัติ</span>
          <span className="font-semibold text-ink">{item.battery_type}</span>
        </div>

        {item.pros?.[0] && (
          <p className="text-[15px] text-slate-muted leading-relaxed mb-2 flex items-start gap-1.5">
            <span className="text-[#166534] font-bold shrink-0">✓</span>
            <span>{item.pros[0]}</span>
          </p>
        )}

        {item.cons_from_reviews?.[0] && (
          <p className="text-sm text-[#78350F] bg-[#FFFBEB] border border-[#FDE68A] rounded p-2 leading-relaxed">
            <strong>ข้อควรรู้:</strong> {item.cons_from_reviews[0]}
          </p>
        )}
      </div>

      <div className="pt-4 mt-4 border-t border-hairline flex items-center justify-between gap-2">
        <div>
          <span className="text-sm text-slate-muted block">ราคา Shopee Mall</span>
          <span className="font-mono text-lg font-bold text-shopee">
            ฿{item.price_min.toLocaleString()}
          </span>
        </div>
        <a
          href={item.shopee_aff_url}
          target="_blank"
          rel="sponsored nofollow noopener"
          className="bg-ink hover:bg-shopee text-white text-[15px] font-semibold px-4 py-2 rounded transition-colors whitespace-nowrap"
        >
          ดูใน Shopee &rarr;
        </a>
      </div>
    </article>
  );
}

export default async function AccessoriesPage() {
  const accessories = await fetchAccessories();

  // แยกตู้เซฟดิจิตอลออกจากอุปกรณ์เสริมกลอนประตูเพื่อความเป็นระเบียบ
  const safes = accessories.filter((item) => item.slug.includes('safe'));
  const lockAccessories = accessories.filter((item) => !item.slug.includes('safe'));

  const itemListSchema = buildItemListSchema(
    'อุปกรณ์เสริมกลอนประตูดิจิตอลและตู้เซฟนิรภัย',
    accessories.map((item, idx) => ({
      position: idx + 1,
      name: item.model_name,
      url: buildSiteUrl(`/products/${item.slug}`),
    }))
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10 space-y-12">
      <JsonLd data={itemListSchema} />

      <Breadcrumbs items={[{ label: 'อุปกรณ์เสริม & ตู้เซฟ', href: '/accessories' }]} />

      {/* Hero Header */}
      <header className="bg-white border border-hairline rounded-lg p-6 md:p-8">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <Badge variant="ink">Accessories &amp; Add-ons</Badge>
          <Badge variant="shopee">Shopee Mall แท้</Badge>
        </div>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-ink tracking-tight">
          อุปกรณ์เสริมกลอนประตูดิจิตอล &amp; ตู้เซฟอัจฉริยะ
        </h1>
        <p className="mt-3 text-base md:text-base text-slate-muted leading-relaxed max-w-3xl">
          รวมอุปกรณ์เสริมแท้สำหรับอัปเกรดความสามารถของกลอนประตู ทั้ง <strong>Wi-Fi Gateway</strong> สำหรับปลดล็อคทางไกลผ่านแอป, <strong>คีย์การ์ด Mifare 13.56MHz</strong>, <strong>รีโมทกดเปิดประตู</strong>, <strong>Door Sensor</strong> แจ้งเตือนเปิด-ปิด และ<strong>ตู้เซฟดิจิตอล</strong>
        </p>
      </header>

      {/* Section 1: อุปกรณ์เสริมกลอนประตู */}
      <section>
        <div className="flex items-end justify-between mb-6 pb-3 border-b border-hairline">
          <div>
            <span className="font-mono text-[15px] text-shopee font-semibold uppercase tracking-widest block mb-1">
              01 / SMART LOCK ACCESSORIES
            </span>
            <h2 className="text-xl md:text-2xl font-bold text-ink">
              อุปกรณ์เสริมสำหรับกลอนประตู ({lockAccessories.length} รายการ)
            </h2>
          </div>
        </div>

        {lockAccessories.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {lockAccessories.map((item) => (
              <AccessoryCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <div className="p-8 text-center bg-white border border-dashed border-hairline rounded-lg text-base text-slate-muted">
            ยังไม่มีข้อมูลอุปกรณ์เสริมในหมวดหมู่นี้
          </div>
        )}
      </section>

      {/* Section 2: ตู้เซฟดิจิตอล */}
      {safes.length > 0 && (
        <section>
          <div className="flex items-end justify-between mb-6 pb-3 border-b border-hairline">
            <div>
              <span className="font-mono text-[15px] text-shopee font-semibold uppercase tracking-widest block mb-1">
                02 / DIGITAL SAFES
              </span>
              <h2 className="text-xl md:text-2xl font-bold text-ink">
                ตู้เซฟดิจิตอลควบคุมผ่านแอป ({safes.length} รุ่น)
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {safes.map((item) => (
              <AccessoryCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
