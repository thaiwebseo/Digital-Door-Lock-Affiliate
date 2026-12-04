import React from 'react';
import Link from 'next/link';
import { JsonLd, buildBreadcrumbSchema } from './JsonLd';
import { getSiteUrl } from '@/lib/site';

export interface BreadcrumbItem {
  label: string;
  href: string;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  siteUrl?: string;
  className?: string;
}

export function Breadcrumbs({
  items,
  siteUrl,
  className = '',
}: BreadcrumbsProps) {
  const resolvedSiteUrl = siteUrl || getSiteUrl();
  const schemaItems = [
    { name: 'หน้าแรก', item: resolvedSiteUrl },
    ...items.map((it) => ({
      name: it.label,
      item: it.href.startsWith('http') ? it.href : `${resolvedSiteUrl}${it.href}`,
    })),
  ];

  const breadcrumbSchema = buildBreadcrumbSchema(schemaItems);

  return (
    <>
      <JsonLd data={breadcrumbSchema} />
      <nav aria-label="Breadcrumb" className={`font-mono text-[15px] text-slate-muted py-2 ${className}`}>
        <ol className="flex items-center flex-wrap gap-1.5">
          <li>
            <Link href="/" className="hover:text-ink transition-colors">
              หน้าแรก
            </Link>
          </li>
          {items.map((crumb, index) => {
            const isLast = index === items.length - 1;
            return (
              <React.Fragment key={crumb.href}>
                <li className="text-hairline select-none">/</li>
                <li>
                  {isLast ? (
                    <span aria-current="page" className="text-ink font-semibold line-clamp-1">
                      {crumb.label}
                    </span>
                  ) : (
                    <Link href={crumb.href} className="hover:text-ink transition-colors line-clamp-1">
                      {crumb.label}
                    </Link>
                  )}
                </li>
              </React.Fragment>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
