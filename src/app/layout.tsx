import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { IBM_Plex_Sans, IBM_Plex_Sans_Thai } from 'next/font/google';
import { MobileNavMenu } from '@/components/layout/MobileNavMenu';
import { AnalyticsScripts } from '@/components/seo/AnalyticsScripts';
import { MAIN_NAV_LINKS } from '@/lib/navigation';
import { DEFAULT_META_DESCRIPTION, DEFAULT_META_TITLE } from '@/lib/seoSettings';
import { SITE_NAME, getSiteUrl } from '@/lib/site';
import { fetchSeoAnalyticsSettings } from '@/lib/supabase';
import './globals.css';

const ibmPlexSansThai = IBM_Plex_Sans_Thai({
  subsets: ['thai', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ibm-thai',
  display: 'swap',
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ibm-sans',
  display: 'swap',
});

const siteUrl = getSiteUrl();

export async function generateMetadata(): Promise<Metadata> {
  const seoSettings = await fetchSeoAnalyticsSettings();
  const verification: Metadata['verification'] = {};
  if (seoSettings.google_site_verification) {
    verification.google = seoSettings.google_site_verification;
  }
  if (seoSettings.bing_site_verification) {
    verification.other = {
      'msvalidate.01': seoSettings.bing_site_verification,
    };
  }

  const customOg = seoSettings.og_image_url?.trim() || '';
  const customFavicon = seoSettings.favicon_url?.trim() || '';
  const metaTitle = seoSettings.meta_title?.trim() || DEFAULT_META_TITLE;
  const metaDescription = seoSettings.meta_description?.trim() || DEFAULT_META_DESCRIPTION;

  return {
    title: metaTitle,
    description: metaDescription,
    metadataBase: new URL(siteUrl),
    ...(Object.keys(verification).length > 0 ? { verification } : {}),
    ...(customFavicon
      ? {
          icons: {
            icon: customFavicon,
            shortcut: customFavicon,
            apple: customFavicon,
          },
        }
      : {}),
    openGraph: {
      type: 'website',
      locale: 'th_TH',
      siteName: SITE_NAME,
      title: metaTitle,
      description: metaDescription,
      url: siteUrl,
      ...(customOg
        ? {
            images: [
              {
                url: customOg,
                width: 1200,
                height: 630,
                alt: SITE_NAME,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: metaTitle,
      description: metaDescription,
      ...(customOg ? { images: [customOg] } : {}),
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const seoSettings = await fetchSeoAnalyticsSettings();
  const currentYear = new Date(Date.now() + 7 * 60 * 60 * 1000).getUTCFullYear();

  return (
    <html
      lang="th"
      className={`${ibmPlexSansThai.variable} ${ibmPlexSans.variable} scroll-smooth`}
    >
      <body className="min-h-screen bg-alabaster text-ink antialiased flex flex-col font-sans selection:bg-shopee/15 selection:text-shopee">
        <AnalyticsScripts settings={seoSettings} />
        {/* Top Announcement Bar */}
        <div className="bg-ink text-white text-[15px] py-2 px-4 border-b border-ink">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-sm sm:text-[15px]">
            <div className="flex items-center gap-2">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-shopee" />
              <span>อัปเดตสเปกและโค้ดลด Shopee Mall ประจำเดือน • แนะนำเฉพาะรุ่นแท้ศูนย์ไทย</span>
            </div>
            <Link
              href="/wiki/door-measurement-guide"
              className="inline-flex items-center gap-1 text-white/90 hover:text-shopee transition-colors font-medium whitespace-nowrap"
            >
              <span>วิธีวัดขนาดประตู 4 จุด</span>
              <span>&rarr;</span>
            </Link>
          </div>
        </div>

        {/* Global Navigation Header */}
        <header className="sticky top-0 z-50 bg-alabaster/95 backdrop-blur-sm border-b border-hairline relative">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-16 py-2 flex items-center justify-between gap-4">
            {/* Brand Logo */}
            <Link href="/" className="flex items-center gap-3 group shrink-0">
              {seoSettings.site_logo_url ? (
                <img
                  src={seoSettings.site_logo_url}
                  alt={SITE_NAME}
                  className="h-10 sm:h-11 w-auto max-w-[200px] object-contain shrink-0"
                />
              ) : (
                <>
                  <div className="w-9 h-9 rounded bg-ink text-white flex items-center justify-center font-mono font-bold text-base tracking-tight transition-colors group-hover:bg-shopee shrink-0">
                    DL
                  </div>
                  <div className="flex flex-col whitespace-nowrap">
                    <span className="font-mono font-bold text-base tracking-wide text-ink leading-none uppercase">
                      DOORLOCK<span className="text-shopee">SPEC</span>
                    </span>
                    <span className="text-sm text-slate-muted mt-0.5">
                      คู่มือกลอนประตูดิจิทัล {currentYear}
                    </span>
                  </div>
                </>
              )}
            </Link>

            {/* Navigation Links */}
            <nav
              aria-label="Main Navigation"
              className="hidden lg:flex items-center gap-5 xl:gap-6 text-[15px] font-semibold text-slate-muted whitespace-nowrap"
            >
              {MAIN_NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={
                    item.highlight
                      ? 'text-ink hover:text-shopee transition-colors py-1'
                      : 'hover:text-ink transition-colors py-1'
                  }
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            {/* Right Primary CTA */}
            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                href="/guides/best-digital-door-locks-condo"
                className="hidden sm:inline-flex items-center gap-1.5 bg-shopee hover:bg-shopee-hover text-white text-[15px] font-semibold px-4 py-2 rounded transition-colors active:translate-y-px whitespace-nowrap"
              >
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                  <path d="M19.5 7.05h-2.58A4.92 4.92 0 0 0 12 2.5a4.92 4.92 0 0 0-4.92 4.55H4.5A2.5 2.5 0 0 0 2 9.55v10A2.5 2.5 0 0 0 4.5 22h15a2.5 2.5 0 0 0 2.5-2.45v-10a2.5 2.5 0 0 0-2.5-2.5z" />
                </svg>
                <span>รวมโปร Shopee</span>
              </Link>
              <MobileNavMenu />
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1">{children}</main>

        {/* Editorial Architectural Footer */}
        <footer className="bg-white border-t border-hairline text-[15px] text-slate-muted py-12 mt-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-hairline">
              <div className="md:col-span-6 space-y-4">
                <div className="flex items-center gap-2.5">
                  {seoSettings.site_logo_url ? (
                    <img
                      src={seoSettings.site_logo_url}
                      alt={SITE_NAME}
                      className="h-9 sm:h-10 w-auto max-w-[200px] object-contain shrink-0"
                    />
                  ) : (
                    <>
                      <div className="w-7 h-7 rounded bg-ink text-white flex items-center justify-center font-mono font-bold text-[15px]">
                        DL
                      </div>
                      <span className="font-mono font-bold text-base text-ink tracking-wide uppercase">
                        DOORLOCKSPEC THAILAND
                      </span>
                    </>
                  )}
                </div>
                <p className="text-[15px] text-slate-muted leading-relaxed max-w-md">
                  เว็บไซต์ให้ข้อมูลและวิเคราะห์สเปกกลอนประตูดิจิทัลเชิงวิศวกรรม โดยมุ่งเน้นความเข้ากันได้ของบานประตูในไทย ความปลอดภัยของตลับกลไก และแนะนำร้านค้าทางการ Shopee Mall แท้
                </p>
                <div className="p-3.5 rounded bg-alabaster border border-hairline text-sm text-slate-muted leading-relaxed max-w-lg">
                  <strong className="text-ink">Affiliate Disclosure:</strong> เว็บไซต์นี้เข้าร่วมโปรแกรม Shopee Affiliate และอาจได้รับค่าตอบแทนเมื่อผู้ใช้สั่งซื้อผ่านลิงก์บนเว็บไซต์ โดยไม่มีค่าใช้จ่ายเพิ่มเติมแก่ผู้ซื้อ และไม่ส่งผลต่อความเป็นกลางในการวิเคราะห์สเปก
                </div>
              </div>

              <div className="md:col-span-3">
                <h4 className="font-mono font-bold text-ink text-[15px] uppercase tracking-wider mb-4">
                  ประเภทบานประตู
                </h4>
                <ul className="space-y-2.5 text-[15px]">
                  <li>
                    <Link href="/door-type/wooden" className="hover:text-ink transition-colors">
                      ประตูไม้และบานเปิดทุกประเภท
                    </Link>
                  </li>
                  <li>
                    <Link href="/door-type/sliding_double" className="hover:text-ink transition-colors">
                      ประตูบานเลื่อนคู่ (ชนกลาง)
                    </Link>
                  </li>
                  <li>
                    <Link href="/door-type/sliding_single" className="hover:text-ink transition-colors">
                      ประตูบานเลื่อนเดี่ยว (ชนริม)
                    </Link>
                  </li>
                  <li>
                    <Link href="/door-type/swing" className="hover:text-ink transition-colors">
                      ประตูบานสวิง
                    </Link>
                  </li>
                  <li>
                    <Link href="/door-type/sliding" className="hover:text-ink transition-colors">
                      รวมประตูบานเลื่อนกรอบแคบ
                    </Link>
                  </li>
                  <li>
                    <Link href="/door-type/glass" className="hover:text-ink transition-colors">
                      ประตูกระจกบานเปลือย
                    </Link>
                  </li>
                  <li>
                    <Link href="/door-type/outdoor" className="hover:text-ink transition-colors">
                      ประตูรั้วภายนอกกันฝน
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="md:col-span-3">
                <h4 className="font-mono font-bold text-ink text-[15px] uppercase tracking-wider mb-4">
                  คู่มือและเครื่องมือ
                </h4>
                <ul className="space-y-2.5 text-[15px]">
                  <li>
                    <Link href="/products" className="hover:text-ink transition-colors">
                      กลอนประตูดิจิตอล &amp; สินค้าทั้งหมด
                    </Link>
                  </li>
                  <li>
                    <Link href="/wiki" className="hover:text-ink transition-colors">
                      คู่มือวัดขนาดประตูก่อนซื้อ
                    </Link>
                  </li>
                  <li>
                    <Link href="/guides/best-digital-door-locks-condo" className="hover:text-ink transition-colors">
                      10 อันดับกลอนยอดนิยม {currentYear}
                    </Link>
                  </li>
                  <li>
                    <Link href="/compare" className="hover:text-ink transition-colors">
                      เปรียบเทียบรุ่นชนรุ่น
                    </Link>
                  </li>
                  <li>
                    <Link href="/brands" className="hover:text-ink transition-colors">
                      รวมแบรนด์ร้านทางการ
                    </Link>
                  </li>
                  <li>
                    <Link href="/accessories" className="hover:text-ink transition-colors">
                      อุปกรณ์เสริม &amp; ตู้เซฟดิจิตอล
                    </Link>
                  </li>
                  <li>
                    <Link href="/about" className="hover:text-ink transition-colors">
                      เกี่ยวกับเรา &amp; เกณฑ์การทดสอบ
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-slate-muted">
              <div>
                &copy; {currentYear} DoorLockSpec Thailand. สงวนลิขสิทธิ์ทุกประการ.
              </div>
              <div className="flex items-center gap-1.5">
                <span>จัดทำโดย</span>
                <a
                  href="https://thaiwebseo.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-ink hover:text-shopee font-semibold underline underline-offset-2 transition-colors"
                >
                  thaiwebseo.com
                </a>
              </div>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
