import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { registry, indexedTools, indexedStaticPaths } from "@/lib/registry";
import { getToolContent } from "@/lib/content";

// lastmod is honest: tool pages use the `updated` date from their content
// file, which only changes when the facts on the page change.
const STATIC_UPDATED = "2026-11-12";
// The homepage changes on its own schedule (title, brand copy, job table).
const HOME_UPDATED = "2026-12-02";

/**
 * Recovery plan (docs/recovery.md): the sitemap lists only indexed pages,
 * i.e. lib/registry.ts → indexedStaticPaths + indexedTools. Every other page
 * is live but `noindex, follow`, and isn't listed. No hreflang while the
 * Spanish pages are noindexed.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = indexedStaticPaths.map((path) => ({
    url: path === "/" ? siteUrl : `${siteUrl}${path}`,
    lastModified: path === "/" ? HOME_UPDATED : STATIC_UPDATED,
  }));
  for (const t of registry) {
    if (!indexedTools.includes(t.slug)) continue;
    entries.push({ url: `${siteUrl}/${t.slug}`, lastModified: getToolContent(t.slug).updated });
  }
  return entries;
}
