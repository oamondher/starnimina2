"use client";
import { useState, useEffect } from "react";
import { X, Zap, Sparkles } from "lucide-react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";

export default function PromoBanner() {
  const { t } = useI18n();
  const [visible, setVisible] = useState(true);
  const [countdown, setCountdown] = useState({ h: 0, m: 0, s: 0 });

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

  if (!visible) return null;

  const pad = (n: number) => String(n).padStart(2, "0");

  /* Ticker items — uses promo.banner as primary text, fallback copies for variety */
  const bannerText = t("promo.banner");
  const tickerItem = (
    <span className="inline-flex items-center gap-2 px-6 whitespace-nowrap">
      <Zap className="w-3 h-3 text-yellow-400" />
      <span className="text-[11px] sm:text-[12px] font-medium text-white/90">{bannerText}</span>
      <span className="text-yellow-400/30 text-[10px]">✦</span>
    </span>
  );

  return (
    <div className="relative z-[60] overflow-hidden bg-[#08080f] border-b border-white/[0.04]">
      {/* Top accent line */}
      <div className="h-[1px] bg-gradient-to-r from-transparent via-yellow-400/40 to-transparent" />

      <div className="flex items-center h-9 relative">
        {/* FLASH label */}
        <div className="flex-shrink-0 flex items-center gap-1.5 bg-yellow-400 px-3 h-full z-10">
          <span className="relative flex h-1.5 w-1.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75" />
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-red-500" />
          </span>
          <span className="text-[10px] font-black tracking-widest text-black uppercase">FLASH</span>
        </div>

        {/* Infinite scrolling ticker */}
        <div className="flex-1 overflow-hidden relative">
          <style jsx>{`
            @keyframes ticker-scroll {
              0% { transform: translateX(0); }
              100% { transform: translateX(-50%); }
            }
          `}</style>
          <div
            className="flex items-center whitespace-nowrap"
            style={{ animation: "ticker-scroll 20s linear infinite" }}
          >
            {tickerItem}{tickerItem}{tickerItem}{tickerItem}
            {tickerItem}{tickerItem}{tickerItem}{tickerItem}
          </div>
        </div>

        {/* Countdown + CTA */}
        <div className="flex-shrink-0 flex items-center gap-2 px-3 h-full bg-[#08080f] border-l border-white/[0.06]">
          <div className="flex items-center gap-[2px]">
            {[pad(countdown.h), pad(countdown.m), pad(countdown.s)].map((val, i) => (
              <span key={i} className="flex items-center gap-[2px]">
                <span className="bg-white/[0.08] text-yellow-300 text-[10px] font-mono font-bold px-1 py-[1px] rounded min-w-[18px] text-center">
                  {val}
                </span>
                {i < 2 && <span className="text-yellow-400/30 text-[9px] font-bold">:</span>}
              </span>
            ))}
          </div>

          <Link
            href="/order"
            className="hidden sm:inline-flex items-center gap-1 bg-gradient-to-r from-yellow-400 to-amber-400 text-black text-[10px] font-bold px-2.5 py-1 rounded-full hover:shadow-[0_0_12px_rgba(251,191,36,0.3)] transition-all"
          >
            <Sparkles className="w-2.5 h-2.5" />
            {t("promo.cta")}
          </Link>

          <button
            onClick={() => setVisible(false)}
            className="p-0.5 text-gray-600 hover:text-gray-300 transition-colors"
            aria-label="Close"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
}
