"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { registry, groups } from "@/lib/registry";

/**
 * Desktop "All PDF tools" menu. The panel is rendered only while open, so its
 * 40 links aren't repeated in every page's HTML and RSC payload (the footer
 * and the homepage already link every tool in the HTML). Without JavaScript
 * the button is a plain link to the homepage's tool list.
 */
export default function DesktopMenu() {
  const pathname = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenOn(null);
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpenOn(null);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  return (
    <div
      ref={ref}
      className="relative"
      onMouseEnter={() => setOpenOn(pathname)}
      onMouseLeave={() => setOpenOn(null)}
      onFocus={() => setOpenOn(pathname)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpenOn(null);
      }}
    >
      <Link
        href="/#tools"
        aria-expanded={open}
        className="block px-3 py-2 rounded-md hover:bg-black/5 dark:hover:bg-white/10 font-medium"
      >
        All PDF tools
      </Link>
      {open && (
        <div className="absolute left-1/2 -translate-x-1/2 top-full pt-2 w-[min(56rem,90vw)]">
          <div className="rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 shadow-xl p-5 grid gap-x-6 gap-y-5 grid-cols-3">
            {groups.map((g) => (
              <div key={g.id}>
                <Link
                  href={`/#${g.id}`}
                  onClick={() => setOpenOn(null)}
                  className="block text-xs font-semibold uppercase tracking-wide text-zinc-500 hover:text-red-600 mb-1.5"
                >
                  {g.name}
                </Link>
                <ul className="grid gap-0.5">
                  {registry
                    .filter((t) => t.group === g.id)
                    .map((t) => (
                      <li key={t.slug}>
                        <Link
                          href={`/${t.slug}`}
                          onClick={() => setOpenOn(null)}
                          className="block rounded-md px-2 py-1.5 text-sm hover:bg-black/5 dark:hover:bg-white/10"
                        >
                          {t.name}
                        </Link>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
