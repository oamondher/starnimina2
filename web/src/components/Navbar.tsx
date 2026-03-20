"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import { Menu, X, Languages, User } from "lucide-react";
import { useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import Logo from "@/components/Logo";
import { useI18n } from "@/lib/i18n";

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { t, lang, toggle, dir } = useI18n();
  const { data: session } = useSession();

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handler);
    return () => window.removeEventListener("scroll", handler);
  }, []);

  const links = [
    { label: t("nav.packages"), href: "/collections/stars" },
    { label: t("nav.shop"), href: "/shop" },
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
          <Link href="/" className="flex items-center gap-3 group">
            <img src="/media/logo4you.png" alt="Star4you" className="h-10 w-auto" />
            <span className="text-xl font-bold bg-gradient-to-r from-yellow-200 to-yellow-400 bg-clip-text text-transparent group-hover:from-yellow-300 group-hover:to-yellow-500 transition-all">
              Star4you
            </span>
          </Link>
          <div className="hidden md:flex items-center gap-6">
            {links.map(l => (
              <Link key={l.label} href={l.href} className="text-gray-300 hover:text-white text-sm transition-colors">
                {l.label}
              </Link>
            ))}
            {/* Language toggle */}
            <button
              onClick={toggle}
              className="flex items-center gap-1.5 border border-white/20 rounded-full px-3 py-1.5 text-xs font-medium text-gray-300 hover:text-white hover:border-white/40 hover:bg-white/5 transition-all"
              title={lang === "en" ? "التبديل للعربية" : "Switch to English"}
            >
              <Languages className="w-3.5 h-3.5" />
              {t("lang.switch")}
            </button>
            {/* Account / Login */}
            {session?.user ? (
              <Link href="/account" className="flex items-center gap-1.5 border border-white/20 rounded-full px-3 py-1.5 text-xs font-medium text-gray-300 hover:text-white hover:border-yellow-400/40 hover:bg-white/5 transition-all">
                {session.user.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={session.user.image} alt="" className="w-4 h-4 rounded-full" />
                ) : (
                  <User className="w-3.5 h-3.5" />
                )}
                {session.user.name?.split(" ")[0] ?? t("nav.account")}
              </Link>
            ) : (
              <Link href="/auth/signin" className="flex items-center gap-1.5 border border-white/20 rounded-full px-3 py-1.5 text-xs font-medium text-gray-300 hover:text-white hover:border-white/40 hover:bg-white/5 transition-all">
                <User className="w-3.5 h-3.5" />
                {t("nav.signIn")}
              </Link>
            )}
            <Link href="/collections/stars" className="bg-gradient-to-r from-yellow-400 to-amber-400 text-black text-sm font-bold px-5 py-2 rounded-full hover:shadow-[0_0_20px_rgba(251,191,36,0.4)] transition-all">
              {t("nav.cta")}
            </Link>
          </div>
          <button className="md:hidden text-white" onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {open && (
        <div className="md:hidden bg-[#060612]/95 border-t border-white/10 px-4 py-4 space-y-3">
          {links.map(l => (
            <Link key={l.label} href={l.href} className="block text-gray-300 hover:text-white py-2" onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          ))}
          <button
            onClick={() => { toggle(); setOpen(false); }}
            className="flex items-center gap-2 text-gray-300 hover:text-white py-2 w-full"
          >
            <Languages className="w-4 h-4" />
            {t("lang.switch")}
          </button>
          {/* Account / Login — mobile */}
          {session?.user ? (
            <Link href="/account" className="flex items-center gap-2 text-gray-300 hover:text-white py-2 w-full" onClick={() => setOpen(false)}>
              {session.user.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={session.user.image} alt="" className="w-5 h-5 rounded-full" />
              ) : (
                <User className="w-4 h-4" />
              )}
              {t("nav.account")}
            </Link>
          ) : (
            <Link href="/auth/signin" className="flex items-center gap-2 text-gray-300 hover:text-white py-2 w-full" onClick={() => setOpen(false)}>
              <User className="w-4 h-4" />
              {t("nav.signIn")}
            </Link>
          )}
          <Link href="/collections/stars" className="block text-center bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold px-5 py-3 rounded-full mt-2" onClick={() => setOpen(false)}>
            {t("nav.cta")}
          </Link>
        </div>
      )}
    </nav>
  );
}
