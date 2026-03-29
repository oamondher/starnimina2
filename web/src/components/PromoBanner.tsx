"use client";
import { useState, useEffect } from "react";
import { X } from "lucide-react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";

export default function PromoBanner() {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  /* Delay appearance for a polished feel */
  useEffect(() => {
    if (dismissed) return;
    const timer = setTimeout(() => setVisible(true), 2400);
    return () => clearTimeout(timer);
  }, [dismissed]);

  const handleDismiss = () => {
    setVisible(false);
    setTimeout(() => setDismissed(true), 500);
  };

  if (dismissed) return null;

  return (
    <div
      className={`fixed bottom-6 right-6 z-[60] max-w-[300px] transition-all duration-700 ease-out ${
        visible
          ? "opacity-100 translate-y-0"
          : "opacity-0 translate-y-4 pointer-events-none"
      }`}
    >
      <div className="relative bg-white/[0.04] backdrop-blur-xl border border-white/[0.08] rounded-2xl p-4 shadow-[0_8px_40px_rgba(0,0,0,0.4)]">
        {/* Subtle gold top accent */}
        <div className="absolute top-0 left-4 right-4 h-px bg-gradient-to-r from-transparent via-amber-400/30 to-transparent" />

        {/* Close */}
        <button
          onClick={handleDismiss}
          className="absolute top-2.5 right-2.5 p-1 rounded-full text-white/20 hover:text-white/50 hover:bg-white/[0.06] transition-all"
          aria-label="Close"
        >
          <X className="w-3 h-3" />
        </button>

        {/* Content */}
        <p className="text-[13px] leading-relaxed text-white/70 pr-5">
          {t("promo.banner")}
        </p>

        {/* CTA */}
        <Link
          href="/order"
          className="inline-flex items-center mt-3 text-[11px] font-semibold text-amber-300/90 hover:text-amber-200 tracking-wide transition-colors"
        >
          {t("promo.cta")}
          <span className="ml-1.5 text-amber-400/50">&rarr;</span>
        </Link>
      </div>
    </div>
  );
}
