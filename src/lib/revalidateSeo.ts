import { revalidatePath } from 'next/cache';

/** Purges cached discovery feeds so search bots and AI crawlers see updates immediately. */
export function revalidateSeoDiscovery() {
  revalidatePath('/sitemap.xml');
  revalidatePath('/llms.txt');
}
