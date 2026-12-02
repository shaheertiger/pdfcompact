import Link from "next/link";
import DesktopMenu from "@/components/DesktopMenu";
import MobileMenu from "@/components/MobileMenu";

export default function Header() {
  return (
    <header className="border-b border-black/10 dark:border-white/10 bg-white dark:bg-zinc-950 sticky top-0 z-40">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4">
        <Link href="/" className="font-bold text-lg shrink-0" aria-label="PDFCompact home">
          PDF<span className="text-red-600">Compact</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1 text-sm" aria-label="Main">
          <DesktopMenu />
          <Link href="/compress-pdf" className="px-3 py-2 rounded-md hover:bg-black/5 dark:hover:bg-white/10 font-medium">Compress</Link>
          <Link href="/organize-pdf" className="px-3 py-2 rounded-md hover:bg-black/5 dark:hover:bg-white/10 font-medium">Rearrange</Link>
          <Link href="/crop-pdf" className="px-3 py-2 rounded-md hover:bg-black/5 dark:hover:bg-white/10 font-medium">Crop</Link>
          <Link href="/sign-pdf" className="px-3 py-2 rounded-md hover:bg-black/5 dark:hover:bg-white/10 font-medium">Sign</Link>
          <Link href="/how-it-works" className="px-3 py-2 rounded-md hover:bg-black/5 dark:hover:bg-white/10 font-medium">How it works</Link>
        </nav>

        <MobileMenu />
      </div>
    </header>
  );
}
