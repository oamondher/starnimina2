"use client";
import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import { Menu, X, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n, type Lang } from "@/lib/i18n";
import Logo from "@/components/Logo";
import PremiumCart, { CartIcon } from "@/components/PremiumCart";
import { useSession } from "next-auth/react";

const LANGUAGES: { code: Lang; label: string; flag: string }[] = [
  { code: "fr", label: "Français", flag: "🇫🇷" },
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "ar", label: "العربية", flag: "🇹🇳" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const { t, lang, setLang, dir } = useI18n();
  const { data: session } = useSession();
  const langRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handler);
    return () => window.removeEventListener("scroll", handler);
  }, []);

  /* Fetch cart count */
  useEffect(() => {
    if (session?.user) {
      fetch("/api/account/cart")
        .then(r => r.json())
        .then(data => setCartCount(data.items?.length ?? 0))
        .catch(() => {});
    }
  }, [session]);

  /* Close lang dropdown when clicking outside */
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const currentLang = LANGUAGES.find(l => l.code === lang)!;

  const links = [
    { label: t("nav.skyView"), href: "/sky-view" },
    { label: t("nav.app"), href: "/mobile" },
    { label: t("nav.lookup"), href: "/lookup" },
  ];

  return (
    <nav className={cn(
      "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
      scrolled ? "bg-[#060612]/90 backdrop-blur-md border-b border-white/10" : "bg-transparent"
    )} dir={dir}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-2 group">
            <Logo size={36} showText={true} />
          </Link>
          <div className="hidden md:flex items-center gap-6">
            {links.map(l => (
              <Link key={l.label} href={l.href} className="text-gray-300 hover:text-white text-sm transition-colors">
                {l.label}
              </Link>
            ))}
            {/* Language dropdown */}
            <div className="relative" ref={langRef}>
              <button
                onClick={() => setLangOpen(!langOpen)}
                className="flex items-center gap-1.5 border border-white/15 rounded-full px-3 py-1.5 text-xs font-medium text-gray-300 hover:text-white hover:border-white/30 hover:bg-white/5 transition-all"
              >
                <span>{currentLang.flag}</span>
                <span>{currentLang.label}</span>
                <ChevronDown className={cn("w-3 h-3 transition-transform", langOpen && "rotate-180")} />
              </button>
              {langOpen && (
                <div className="absolute top-full right-0 mt-2 bg-[#0c0c1d]/95 backdrop-blur-xl border border-white/10 rounded-xl shadow-2xl py-1 min-w-[150px] z-50 overflow-hidden">
                  {LANGUAGES.map(l => (
                    <button
                      key={l.code}
                      onClick={() => { setLang(l.code); setLangOpen(false); }}
                      className={cn(
                        "flex items-center gap-2.5 w-full px-4 py-2.5 text-sm transition-colors",
                        l.code === lang
                          ? "bg-yellow-400/10 text-yellow-400"
                          : "text-gray-300 hover:bg-white/5 hover:text-white"
                      )}
                    >
                      <span className="text-base">{l.flag}</span>
                      <span>{l.label}</span>
                      {l.code === lang && <span className="ml-auto text-yellow-400 text-xs">✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Cart icon */}
            <CartIcon onClick={() => setCartOpen(true)} count={cartCount} />

            <Link href="/#packages" className="bg-gradient-to-r from-yellow-400 to-amber-400 text-black text-sm font-bold px-5 py-2 rounded-full hover:shadow-[0_0_20px_rgba(251,191,36,0.4)] transition-all">
              {t("nav.cta")}
            </Link>
          </div>
          <button className="md:hidden text-white" onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>

      {/* Premium Cart Panel */}
      <PremiumCart open={cartOpen} onClose={() => setCartOpen(false)} />
      {open && (
        <div className="md:hidden bg-[#060612]/95 border-t border-white/10 px-4 py-4 space-y-3">
          {links.map(l => (
            <Link key={l.label} href={l.href} className="block text-gray-300 hover:text-white py-2" onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          ))}
          <div className="flex gap-2 pt-1">
            {LANGUAGES.map(l => (
              <button
                key={l.code}
                onClick={() => { setLang(l.code); setOpen(false); }}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm transition-colors flex-1 justify-center",
                  l.code === lang
                    ? "bg-yellow-400/10 text-yellow-400 border border-yellow-400/30"
                    : "text-gray-400 hover:text-white border border-white/10"
                )}
              >
                <span>{l.flag}</span>
                <span className="text-xs">{l.label}</span>
              </button>
            ))}
          </div>

          <Link href="/#packages" className="block text-center bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold px-5 py-3 rounded-full mt-2" onClick={() => setOpen(false)}>
            {t("nav.cta")}
          </Link>
        </div>
      )}
    </nav>
  );
}
