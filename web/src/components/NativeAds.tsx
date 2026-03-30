"use client";

import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import AdBanner from "./AdBanner";

/* ──────────────────────────────────────────────────────────
   NativeAdCard — A single ad slot disguised as an elegant
   glass-morphism recommendation card. Wraps an AdSense
   <ins> inside luxury styling so it feels native.
   ────────────────────────────────────────────────────────── */
export function NativeAdCard({
  slot,
  className = "",
}: {
  slot: string;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className={`relative rounded-2xl overflow-hidden ${className}`}
    >
      {/* Glass card */}
      <div className="relative bg-white/[0.03] backdrop-blur-md border border-white/[0.07] rounded-2xl p-5 shadow-[0_8px_40px_rgba(0,0,0,0.25)]">
        {/* Subtle top accent line */}
        <div className="absolute top-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-yellow-400/20 to-transparent" />

        {/* AdSense unit fills the card */}
        <AdBanner slot={slot} format="auto" responsive />
      </div>
    </motion.div>
  );
}

/* ──────────────────────────────────────────────────────────
   RecommendedSection — "Sélection pour vous" curated feel.
   3 AdSense slots in a grid, wrapped in luxury section.
   ────────────────────────────────────────────────────────── */
interface RecommendedSectionProps {
  isAr: boolean;
  lang: string;
  /** 3 AdSense slot IDs (one per card). Pass less to render fewer. */
  slots: string[];
}

export function RecommendedSection({ isAr, lang, slots }: RecommendedSectionProps) {
  const title = isAr
    ? "مختارات لك"
    : lang === "en"
    ? "Curated For You"
    : "Sélection Pour Vous";

  const subtitle = isAr
    ? "اقتراحات منتقاة بعناية لإلهامك"
    : lang === "en"
    ? "Hand-picked suggestions to inspire you"
    : "Des suggestions triées sur le volet pour vous inspirer";

  return (
    <section className="py-12 md:py-16 px-4 relative z-10">
      <div className="max-w-6xl mx-auto">
        {/* Section header — same style as the rest of the site */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-8"
        >
          <div className="inline-flex items-center gap-1.5 mb-3">
            <Sparkles className="w-3.5 h-3.5 text-yellow-400/70" />
            <p className="text-yellow-400/70 text-[11px] font-semibold tracking-[0.2em] uppercase">
              {isAr ? "إلهام" : lang === "en" ? "Inspiration" : "Inspiration"}
            </p>
          </div>
          <h3
            className={`${
              isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair"
            } text-xl md:text-2xl font-bold text-white/90 mb-2`}
          >
            {title}
          </h3>
          <p className="text-gray-500 text-sm max-w-md mx-auto">{subtitle}</p>
        </motion.div>

        {/* Card grid — responsive, same spacing as site sections */}
        <div className="grid md:grid-cols-3 gap-5">
          {slots.map((slot, i) => (
            <NativeAdCard key={slot + i} slot={slot} />
          ))}
        </div>

        {/* Subtle separator */}
        <div className="mt-10 h-px bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />
      </div>
    </section>
  );
}

/* ──────────────────────────────────────────────────────────
   FooterAdStrip — A minimal, single-line AdSense unit
   placed just above the footer, barely noticeable.
   ────────────────────────────────────────────────────────── */
export function FooterAdStrip({ slot }: { slot: string }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.8 }}
      className="relative z-10 px-4 pb-6"
    >
      <div className="max-w-5xl mx-auto">
        <div className="bg-white/[0.02] backdrop-blur-sm border border-white/[0.05] rounded-xl p-3 shadow-[0_4px_24px_rgba(0,0,0,0.15)]">
          <AdBanner slot={slot} format="horizontal" responsive />
        </div>
      </div>
    </motion.div>
  );
}

/* ──────────────────────────────────────────────────────────
   InlineNativeAd — A single inline ad between two sections.
   Looks like a soft divider / recommendation.
   ────────────────────────────────────────────────────────── */
export function InlineNativeAd({
  slot,
  isAr,
  lang,
}: {
  slot: string;
  isAr: boolean;
  lang: string;
}) {
  const label = isAr
    ? "قد يعجبك أيضاً"
    : lang === "en"
    ? "You may also like"
    : "Vous aimerez aussi";

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="relative z-10 px-4 py-8"
    >
      <div className="max-w-3xl mx-auto">
        {/* Tiny label */}
        <p className="text-gray-600 text-[10px] font-medium tracking-[0.15em] uppercase text-center mb-3">
          {label}
        </p>
        {/* Glass container */}
        <div className="relative bg-white/[0.025] backdrop-blur-md border border-white/[0.06] rounded-2xl p-4 shadow-[0_6px_30px_rgba(0,0,0,0.2)]">
          <div className="absolute top-0 left-8 right-8 h-px bg-gradient-to-r from-transparent via-yellow-400/15 to-transparent" />
          <AdBanner slot={slot} format="auto" responsive />
        </div>
      </div>
    </motion.div>
  );
}
