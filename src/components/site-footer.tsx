import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-emerald/10 dark:border-sage/10">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-10 text-sm text-muted dark:text-sage/70 sm:flex-row sm:items-center sm:justify-between lg:px-8">
        <div><span className="serif font-bold"><span className="wordmark-name">Name</span> <span className="wordmark-era">Era</span></span><span className="ml-2">Every name has a story.</span></div>
        <nav className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Footer navigation">
          <Link href="/sources" className="hover:text-emerald dark:hover:text-sage">Sources</Link>
          <Link href="/about" className="hover:text-emerald dark:hover:text-sage">About</Link>
          <Link href="/privacy" className="hover:text-emerald dark:hover:text-sage">Privacy</Link>
        </nav>
      </div>
    </footer>
  );
}
