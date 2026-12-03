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
//   node scripts/indexnow.mjs --urls-file docs/indexnow-removed-2026-12-03.txt   # one-off list of paths/URLs
//
// Removed URLs (Dec 3, 2026, Bing Webmaster: "Notify IndexNow of dead links"): legacy redirect sources
// (registry `legacy`) and `retiredPaths` answer 301/404/410 and are never in the sitemap, so Bing keeps
// recrawling them until told. Each run also submits the ones added since the last run (kept in the state
// file as `removed`). The one-time list of older removed URLs is docs/indexnow-removed-2026-12-03.txt.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const KEY = "8ea53f78c4efed4ef9a952ffad4b566b";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const stateFile = join(root, ".next", "cache", "indexnow.json");
const args = new Set(process.argv.slice(2));
const dryRun = args.has("--dry-run");
const fileIdx = process.argv.indexOf("--urls-file");
const urlsFile = fileIdx > -1 ? process.argv[fileIdx + 1] : null;

if (process.env.VERCEL_ENV !== "production" && !dryRun && !args.has("--all") && !urlsFile) {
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
  const { indexedTools, indexedStaticPaths, registry, retiredPaths } = await import(join(root, "lib", "registry.ts"));
  readFileSync(join(root, "public", `${KEY}.txt`)); // key file must ship
  const post = (urlList) =>
    fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: new URL(siteUrl).host, key: KEY, keyLocation: `${siteUrl}/${KEY}.txt`, urlList }),
    });

  if (urlsFile) {
    const list = [...new Set(readFileSync(urlsFile, "utf8").split("\n").map((l) => l.trim().replace(/^https?:\/\/(www\.)?pdfcompact\.com/, ""))
      .filter((l) => l.startsWith("/")).map((l) => `${siteUrl}${l}`))];
    if (dryRun) console.log(`IndexNow (dry run): would submit ${list.length} URLs from ${urlsFile}:\n  ${list.join("\n  ")}`);
    else console.log(`IndexNow: submitted ${list.length} URLs from ${urlsFile}, HTTP ${(await post(list)).status}.`);
    process.exit(0);
  }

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
  const changed = firstRun ? pages.map((p) => p.url) : pages.filter((p) => prev.pages?.[p.url] !== p.hash).map((p) => p.url);
  // Removed URLs: redirect sources and retired paths added since the last run. A state file from before
  // this check has no `removed` list; that run only records it (the older ones went out on 2026-12-03).
  const removed = [...new Set([...registry.flatMap((t) => t.legacy ?? []), ...retiredPaths, "/tools"])].map((p) => `${siteUrl}${p}`);
  const known = new Set(prev?.removed ?? removed);
  const gone = removed.filter((u) => !known.has(u));
  const urls = [...changed, ...gone];
  const next = { updated: new Date().toISOString(), pages: Object.fromEntries(pages.map((p) => [p.url, p.hash])), removed };

  if (urls.length === 0) {
    console.log("IndexNow: no indexed page changed; nothing submitted.");
  } else if (dryRun) {
    console.log(`IndexNow (dry run, ${firstRun ? "first run" : "changed only"}): would submit ${urls.length} URLs (${gone.length} removed):\n  ${urls.join("\n  ")}`);
  } else {
    const res = await post(urls);
    console.log(`IndexNow: submitted ${urls.length} URLs (${firstRun ? "first run" : "changed only"}, ${gone.length} removed), HTTP ${res.status}.`);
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
