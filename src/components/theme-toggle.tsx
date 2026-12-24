"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { readTheme, writeTheme } from "@/lib/storage/preferences";

export function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const value = readTheme() === "dark";
    document.documentElement.classList.toggle("dark", value);
    setDark(value);
  }, []);
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    writeTheme(next ? "dark" : "light");
  };
  return <button onClick={toggle} className="rounded-full p-2 text-emerald transition hover:bg-sage/70 dark:text-sage dark:hover:bg-sage/10" aria-label={dark ? "Use light mode" : "Use dark mode"}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>;
}
