"use client";
import { useEffect } from "react";
import { useI18n } from "@/lib/i18n";

/**
 * LayoutShell — syncs the <html> element's `lang` and `dir` attributes
 * with the current i18n language, and applies the Arabic font family.
 */
export function LayoutShell({ children }: { children: React.ReactNode }) {
  const { lang, dir } = useI18n();

  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = dir;
    if (lang === "ar") {
      html.style.fontFamily = "var(--font-arabic), var(--font-inter), sans-serif";
    } else {
      html.style.fontFamily = "";
    }
  }, [lang, dir]);

  return <>{children}</>;
}
