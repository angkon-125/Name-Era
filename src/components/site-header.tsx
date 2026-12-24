"use client";

import Link from "next/link";
import { BookHeart, Compass, Menu, Search, X } from "lucide-react";
import { useState } from "react";
import { useCopy } from "@/lib/i18n/client";
import { LanguageToggle } from "./language-toggle";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  const copy = useCopy();
  const [open, setOpen] = useState(false);
  const nav = [
    { href: "/explore", label: copy.explore, icon: Compass },
    { href: "/analyze", label: copy.analyze, icon: Search },
    { href: "/favorites", label: copy.favorites, icon: BookHeart },
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-emerald/10 bg-ivory/95 backdrop-blur dark:border-sage/10 dark:bg-night/95">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-4 lg:px-8">
        <Link href="/" className="shrink-0" aria-label="Name Era home">
          <span className="serif text-2xl font-bold tracking-tight"><span className="wordmark-name">Name</span> <span className="wordmark-era">Era</span></span>
          <span className="ml-2 hidden text-xs text-muted dark:text-sage/70 sm:inline">নেম এরা</span>
        </Link>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          {nav.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-emerald/75 transition hover:bg-sage/70 hover:text-emerald dark:text-sage/75 dark:hover:bg-sage/10 dark:hover:text-sage">
              <Icon size={16} aria-hidden="true" />{label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <ThemeToggle />
          <button className="rounded-full p-2 text-emerald hover:bg-sage/70 dark:text-sage dark:hover:bg-sage/10 md:hidden" aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} onClick={() => setOpen((current) => !current)}>
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
      {open && <nav className="border-t border-emerald/10 px-5 py-3 dark:border-sage/10 md:hidden" aria-label="Mobile navigation">
        {nav.map(({ href, label, icon: Icon }) => <Link key={href} href={href} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 font-semibold text-emerald dark:text-sage"><Icon size={18} />{label}</Link>)}
      </nav>}
    </header>
  );
}
