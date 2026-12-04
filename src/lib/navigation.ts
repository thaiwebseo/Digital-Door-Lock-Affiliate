export interface MainNavItem {
  href: string;
  label: string;
  highlight?: boolean;
}

/** Shared navigation items rendered in both the desktop header and mobile drawer. */
export const MAIN_NAV_LINKS: MainNavItem[] = [
  { href: '/products', label: 'สินค้าทั้งหมด' },
  { href: '/guides/best-digital-door-locks-condo', label: '10 อันดับ' },
  { href: '/door-type', label: 'ประเภทประตู' },
  { href: '/brands', label: 'แบรนด์' },
  { href: '/compare', label: 'เทียบรุ่น' },
  { href: '/accessories', label: 'อุปกรณ์เสริม' },
  { href: '/wiki', label: 'คลังความรู้', highlight: true },
];
