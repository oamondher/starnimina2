"use client";
import { useState, useEffect } from "react";
import { X, Eye, ShoppingBag, Sparkles } from "lucide-react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";

export default function PromoBanner() {
  const { t } = useI18n();
  const [visible, setVisible] = useState(true);
  const [countdown, setCountdown] = useState({ h: 0, m: 0, s: 0 });
  const [viewers, setViewers] = useState(0);
  const [ordersToday, setOrdersToday] = useState(0);

  /* Countdown to midnight */
  useEffect(() => {
    const update = () => {
      const now = new Date();
      const midnight = new Date(now);
      midnight.setHours(23, 59, 59, 999);
      const diff = midnight.getTime() - now.getTime();
      setCountdown({
        h: Math.floor(diff / 3600000),
        m: Math.floor((diff % 3600000) / 60000),
        s: Math.floor((diff % 60000) / 1000),
      });
    };
    update();
    const i = setInterval(update, 1000);
    return () => clearInterval(i);
  }, []);

  /* Simulate live viewers */
  useEffect(() => {
    const randomViewers = () => Math.floor(Math.random() * 23) + 12;
    setViewers(randomViewers());
    const i = setInterval(() => setViewers(randomViewers()), 8000 + Math.random() * 7000);
    return () => clearInterval(i);
  }, []);

  /* Simulate orders today */
  useEffect(() => {
    const hour = new Date().getHours();
    const base = Math.max(3, Math.floor(hour * 1.2) + Math.floor(Math.random() * 4));
    setOrdersToday(base);
    const i = setInterval(() => {
      setOrdersToday(prev => prev + (Math.random() > 0.7 ? 1 : 0));
    }, 45000);
    return () => clearInterval(i);
  }, []);

  if (!visible) return null;

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <>
      {/* Elegant top banner with animated shimmer */}
      <div className="relative z-[60] overflow-hidden bg-gradient-to-r from-[#0c0a15] via-[#110e1f] to-[#0c0a15]">
        {/* Shimmer animation overlay */}
        <div
          className="absolute inset-0 opacity-20"
          style={{
            background: "linear-gradient(90deg, transparent 0%, rgba(251,191,36,0.15) 50%, transparent 100%)",
            animation: "shimmer 3s ease-in-out infinite",
          }}
        />
        <style jsx>{`
          @keyframes shimmer {
            0%, 100% { transform: translateX(-100%); }
            50% { transform: translateX(100%); }
          }
        `}</style>

        <div className="max-w-7xl mx-auto px-3 py-2.5 flex items-center justify-center gap-2 sm:gap-4 relative">
          {/* Sparkle icon */}
          <Sparkles className="w-3.5 h-3.5 text-yellow-400 flex-shrink-0 hidden sm:block" />

          {/* Offer text */}
          <span className="text-white/90 text-[11px] sm:text-[13px] font-medium">
            {t("promo.banner")}
          </span>

          {/* Countdown - compact elegant style */}
          <div className="flex items-center gap-[3px]">
            {[pad(countdown.h), pad(countdown.m), pad(countdown.s)].map((val, i) => (
              <span key={i} className="flex items-center gap-[3px]">
                <span className="bg-yellow-400/15 text-yellow-300 text-[11px] font-mono font-bold px-1.5 py-[2px] rounded-md min-w-[24px] text-center border border-yellow-400/10">
                  {val}
                </span>
                {i < 2 && <span className="text-yellow-400/40 text-[10px] font-bold">:</span>}
              </span>
            ))}
          </div>

          {/* CTA button */}
          <Link
            href="/order"
            className="hidden sm:inline-flex items-center gap-1.5 bg-yellow-400 hover:bg-yellow-300 text-black text-[11px] font-bold px-3 py-1 rounded-full transition-all hover:shadow-[0_0_16px_rgba(251,191,36,0.3)]"
          >
            {t("promo.cta")}
          </Link>

          {/* Close button */}
          <button
            onClick={() => setVisible(false)}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-600 hover:text-gray-300 transition-colors"
            aria-label="Close"
          >
            <X className="w-3 h-3" />
          </button>
        </div>

        {/* Bottom gold line */}
        <div className="h-[1px] bg-gradient-to-r from-transparent via-yellow-400/30 to-transparent" />
      </div>

      {/* Floating social proof pill — bottom left */}
      <div className="fixed bottom-6 left-4 z-50 flex flex-col gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2 bg-black/80 backdrop-blur-md border border-white/10 rounded-full px-4 py-2 text-xs text-white shadow-lg animate-fade-in">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
          </span>
          <Eye className="w-3.5 h-3.5 text-green-400" />
          <span>{t("promo.viewers").replace("{count}", String(viewers))}</span>
        </div>

        {ordersToday > 0 && (
          <div className="pointer-events-auto flex items-center gap-2 bg-black/80 backdrop-blur-md border border-yellow-400/20 rounded-full px-4 py-2 text-xs text-white shadow-lg">
            <ShoppingBag className="w-3.5 h-3.5 text-yellow-400" />
            <span>{t("promo.ordersToday").replace("{count}", String(ordersToday))}</span>
          </div>
        )}
      </div>
    </>
  );
}
