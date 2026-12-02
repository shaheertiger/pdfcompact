/**
 * "PDFCompact vs upload-based tools" table on the 4 main tool pages.
 *
 * Rule: a competitor cell holds only what that company states on its own
 * pricing or help page, with the URL and the date it was checked. If a page
 * doesn't state it, the cell says so. Re-check before changing `checked`.
 */

export const comparisonChecked = "2026-12-02";

export const sources = {
  ilovepdfPricing: "https://www.ilovepdf.com/pricing",
  ilovepdfFaq: "https://www.ilovepdf.com/help/faq",
  smallpdfHelp: "https://smallpdf.com/support",
} as const;

type Cell = { text: string; source?: keyof typeof sources };
export type ComparisonRow = { label: string; us: string; ilovepdf: Cell; smallpdf: Cell };

/** iLovePDF free plan, per tool, from its pricing table ("Filesize per task" and "Batch processing"). */
const ilovepdfFree: Record<string, string> = {
  "organize-pdf": "100 MB per task, 5 files per task",
  "compress-pdf": "200 MB per task, 2 files per task",
  "crop-pdf": "100 MB per task, 1 file per task",
  "sign-pdf": "50 MB per task, 3 files per task",
};

const notStated = "Not stated on its pricing or help page";

export function comparisonRows(slug: string): ComparisonRow[] | null {
  const free = ilovepdfFree[slug];
  if (!free) return null;
  return [
    {
      label: "Where your file goes",
      us: "Stays on your device. Never uploaded.",
      ilovepdf: { text: "Uploaded to its servers; kept for “a maximum of 2 hours”, then removed", source: "ilovepdfFaq" },
      smallpdf: { text: "Uploaded; removed from its servers “after one hour of processing (for most tools)”", source: "smallpdfHelp" },
    },
    {
      label: "Free limits",
      us: "No daily cap and no file-size cap set by us; your device's memory is the limit.",
      ilovepdf: { text: `Free plan: ${free}; “limited document processing”`, source: "ilovepdfPricing" },
      smallpdf: { text: "Free and non-registered users: “up to 2 conversions per day”", source: "smallpdfHelp" },
    },
    {
      label: "Watermark",
      us: "None.",
      ilovepdf: { text: notStated },
      smallpdf: { text: notStated },
    },
    {
      label: "Sign-up",
      us: "None. No account exists to create.",
      ilovepdf: { text: notStated },
      smallpdf: { text: "Not needed for the free tier (“non-registered” users get the limits above)", source: "smallpdfHelp" },
    },
  ];
}
