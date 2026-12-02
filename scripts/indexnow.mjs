// IndexNow (Bing, Yandex, Seznam, Naver; Bing feeds several AI engines).
//
// Runs after every build (npm postbuild) and submits only the indexed pages
// (lib/registry.ts → indexedStaticPaths + indexedTools; the same list as the
// sitemap). First run: every indexed URL. After that: only URLs whose page
// changed, judged by a hash of what the page is built from (its content file,
// or the page's source for static pages) plus URLs that newly became indexed.
//
// State lives in .next/cache/indexnow.json, which Vercel keeps between builds.
// Never fails the build. The key is public by design; its file is public/<key>.txt.
//
//   node scripts/indexnow.mjs            # on a Vercel production build only
//   node scripts/indexnow.mjs --all      # force: submit every indexed URL
//   node scripts/indexnow.mjs --dry-run  # print what would be sent (any env)
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const KEY = "8ea53f78c4efed4ef9a952ffad4b566b";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const stateFile = join(root, ".next", "cache", "indexnow.json");
const args = new Set(process.argv.slice(2));
const dryRun = args.has("--dry-run");

if (process.env.VERCEL_ENV !== "production" && !dryRun && !args.has("--all")) {
  console.log("IndexNow: skipped (not a Vercel production build).");
  process.exit(0);
}

const hashFiles = (files) => {
  const h = createHash("sha256");
  for (const f of files) h.update(existsSync(f) ? readFileSync(f) : `missing:${f}`);
  return h.digest("hex").slice(0, 16);
};

try {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://pdfcompact.com").replace(/\/$/, "");
  const { indexedTools, indexedStaticPaths } = await import(join(root, "lib", "registry.ts"));
  readFileSync(join(root, "public", `${KEY}.txt`)); // key file must ship

  // Shared template files: a change to them changes every page.
  const template = [join(root, "components", "ToolPage.tsx"), join(root, "lib", "comparison.ts")];
  const pages = [
    ...indexedStaticPaths.map((p) => ({
      url: p === "/" ? siteUrl : `${siteUrl}${p}`,
      hash: hashFiles([join(root, "app", "(en)", p === "/" ? "page.tsx" : `${p.slice(1)}/page.tsx`)]),
    })),
    ...indexedTools.map((slug) => ({
      url: `${siteUrl}/${slug}`,
      hash: hashFiles([join(root, "content", "tools", `${slug}.md`), ...template]),
    })),
  ];

  const prev = existsSync(stateFile) ? JSON.parse(readFileSync(stateFile, "utf8")) : null;
  const firstRun = !prev || args.has("--all");
  const urls = firstRun ? pages.map((p) => p.url) : pages.filter((p) => prev.pages?.[p.url] !== p.hash).map((p) => p.url);
  const next = { updated: new Date().toISOString(), pages: Object.fromEntries(pages.map((p) => [p.url, p.hash])) };

  if (urls.length === 0) {
    console.log("IndexNow: no indexed page changed; nothing submitted.");
  } else if (dryRun) {
    console.log(`IndexNow (dry run, ${firstRun ? "first run" : "changed only"}): would submit ${urls.length} URLs:\n  ${urls.join("\n  ")}`);
  } else {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: new URL(siteUrl).host, key: KEY, keyLocation: `${siteUrl}/${KEY}.txt`, urlList: urls }),
    });
    console.log(`IndexNow: submitted ${urls.length} URLs (${firstRun ? "first run" : "changed only"}), HTTP ${res.status}.`);
    // Only remember what was accepted (200 OK / 202 Accepted), so a failed ping is retried next build.
    if (res.status !== 200 && res.status !== 202) process.exit(0);
  }
  if (!dryRun) {
    mkdirSync(dirname(stateFile), { recursive: true });
    writeFileSync(stateFile, JSON.stringify(next, null, 2));
  }
} catch (e) {
  console.warn("IndexNow: ping failed (build continues):", e?.message ?? e);
}
