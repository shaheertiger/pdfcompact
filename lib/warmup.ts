"use client";

import { useEffect } from "react";
import { pdfWorkerSrc } from "@/lib/vendor";

/**
 * "Works offline once the page has loaded" has to be true before the first
 * file is dropped. Tools load their PDF engines lazily (on first use), so on
 * idle after the page loads this fetches them: the code chunks end up in the
 * module cache and the pdf.js worker in the HTTP cache (/vendor is served
 * immutable), and the tool then runs with the network off.
 */
export function useOfflineWarmup(extra: () => Promise<unknown>[] = () => []) {
  useEffect(() => {
    const run = () => {
      const jobs: Promise<unknown>[] = [
        import("@/lib/pdfjs").then((m) => m.loadPdfjs()),
        import("@cantoo/pdf-lib"),
        fetch(pdfWorkerSrc, { cache: "force-cache" }).then((r) => r.blob()),
        ...extra(),
      ];
      // A failed warm-up only means the network is needed later, as before.
      Promise.allSettled(jobs);
    };
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(run, { timeout: 3000 });
    else setTimeout(run, 1500);
    // Run once per page load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
