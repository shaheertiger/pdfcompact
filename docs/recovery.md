# Search recovery plan (started 2026-12-02)

## What happened

Google tested the site widely and then pulled it:

| Dates (2026) | Google impressions / day | Position |
| --- | --- | --- |
| Nov 27–29 | 401–537 | #38–43 |
| Nov 30 | 4 | — |
| Dec 1–2 (last 24 h) | 7 | — |

No code changed after Nov 25, and the live site was technically clean on 2026-12-02 (200, `index, follow`,
self-canonical, tool UI and answer in the raw HTML; see the PR for the full check). Bing sent 0 visits.

The likely reading: 40 thin-demand tool pages (plus 4 Spanish pages) diluted a small new site. The plan is to index
only what has demand, make those pages clearly the best answer, and bring the rest back slowly.

## Baseline: Search Console, last 3 months (to 2026-12-02)

The GSC export was not in `research/gsc/2026-12-02/` when this was written; these are the numbers supplied with
the plan. Drop the export there and update this table if it differs.

| Page | Impressions | Clicks | Position | Now |
| --- | --- | --- | --- | --- |
| / | 357 | 16 | 13.2 | indexed |
| /organize-pdf | 1,421 | 0 | 35 | indexed, main tool |
| /crop-pdf | 121 | 1 | 22.6 | indexed, main tool |
| /pdf-to-text | 85 | 0 | — | indexed |
| /tools/rearrange | 74 | 1 | 76 | 301 → /organize-pdf |
| /black-and-white-pdf | 67 | 0 | — | indexed |
| /markdown-to-pdf | 64 | 0 | — | indexed |
| /sign-pdf | 52 | 0 | 22 | indexed, main tool |
| /pdf-to-pdfa | 44 | 0 | — | indexed |
| /extract-pdf-pages | 40 | 0 | — | indexed |
| /tools/extract | 28 | 0 | — | 301 → /extract-pdf-pages |
| /heic-to-pdf | 27 | 0 | — | indexed |
| /ipynb-to-pdf | 26 | 0 | — | indexed |
| /compress-pdf | 7 | 2 | 5.9 | indexed, main tool |
| everything else | < 25 each | | | noindex, follow |

Bing Webmaster Tools: site not yet added (0 impressions, 0 clicks).

## What changed (PR "Search recovery")

1. **Index only what has demand.** 13 URLs indexed and in the sitemap (was 51): `/`, `/about` and the 11 tools in
   `indexedTools` (`lib/registry.ts`). The other 29 tools, the 4 Spanish tools, `/es`, `/how-it-works`,
   `/contact`, `/privacy` and `/terms` stay live but send `noindex, follow`. No hreflang while `/es` is noindexed.
2. **Duplicates.** All old URLs (incl. `/tools/rearrange`, `/tools/extract`) now 301 to their tool in one hop.
3. **Main tools** (`/organize-pdf`, `/compress-pdf`, `/crop-pdf`, `/sign-pdf`): H1 is the query + "(No Upload)",
   the answer-first paragraph sits under the H1 above the tool, the drop zone is above the fold on a phone and in
   the raw HTML, query-phrased FAQs, a sourced comparison with iLovePDF and Smallpdf, cross-links between them,
   and a warm-up that makes "works offline once loaded" true before the first file.
4. **Page weight.** Homepage HTML 233 KB → 96 KB (desktop tool menu now renders on demand; homepage hub is a text
   list with icons only on the 4 main tools; JSON-LD ItemList cut to indexed URLs). Tool pages drop ~50 KB each.
5. **Bing.** IndexNow pings only indexed URLs: all on the first production build, then only changed ones.
6. **Freeze.** No new tools until 2027-02-15 (README; enforced by `scripts/check-content.mjs`).

## Checks

Record each check here: Search Console (Performance → Pages, last 28 days) for the 13 indexed URLs, plus Bing
Webmaster Tools impressions/clicks.

### 2027-01-06

- [ ] Google impressions/clicks/position for each indexed URL (table as above)
- [ ] Pages report: indexed count, "Crawled – currently not indexed" count
- [ ] Bing impressions/clicks
- [ ] Are the 4 main tools at position #20 or better?

### 2027-02-01

- [ ] Same as above
- [ ] Decide on the next batch (rule below)

## Rule for bringing pages back

Return **at most 5** noindexed tools to the index at a time (move them into `indexedTools`), and only when the
main kept pages (`/organize-pdf`, `/compress-pdf`, `/crop-pdf`, `/sign-pdf`) are back at **#20 or better**
average position for their main query. Pick by demand: Search Console impressions while noindexed, then the
"Which PDF tool do I need?" jobs on the homepage. Wait at least 4 weeks between batches. If kept pages fall back
below #20 after a batch, stop and re-check before the next one.

Candidates for the first batch (most-linked jobs): merge-pdf, split-pdf, pdf-to-word, jpg-to-pdf, ocr-pdf.
