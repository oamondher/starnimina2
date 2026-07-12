"use client";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { useRef, useState, useEffect, useCallback } from "react";
import { Star, Package, Telescope, ShieldCheck, Sparkles,
  ArrowRight, ChevronDown, Eye, Smartphone,
  Truck, Phone, Timer, Wallet,
} from "lucide-react";
import Image from "next/image";
import { PACKAGES } from "@/lib/packages";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import StarField from "@/components/StarField";
import ReviewCard from "@/components/ReviewCard";
import PackageCard from "@/components/PackageCard";
import PromoBanner from "@/components/PromoBanner";
import { useI18n } from "@/lib/i18n";
import { RecommendedSection, InlineNativeAd, FooterAdStrip } from "@/components/NativeAds";

const REVIEW_KEYS = [
  { key: "amira", name: "Amira B.", rating: 5 },
  { key: "yassine", name: "Yassine M.", rating: 5 },
  { key: "nour", name: "Nour S.", rating: 5 },
  { key: "rania", name: "Rania K.", rating: 5 },
  { key: "mohamed", name: "Mohamed A.", rating: 5 },
  { key: "sarra", name: "Sarra T.", rating: 5 },
];

/* ─── Product Showcase: Continuous Scrolling Photo Gallery ─── */
function ProductShowcase({ t, isAr, lang }: { t: (k: string) => string; isAr: boolean; lang: string }) {
  const photos = [
    { src: "/media/starmap-client-1.jpeg", name: t("gallery.client1"), occasion: t("gallery.occasion1") },
    { src: "/media/starmap-client-2.jpeg", name: t("gallery.client2"), occasion: t("gallery.occasion2") },
    { src: "/media/starmap-client-3.jpeg", name: t("gallery.client3"), occasion: t("gallery.occasion3") },
    { src: "/media/starmap-client-4.jpeg", name: t("gallery.client4"), occasion: t("gallery.occasion4") },
    { src: "/media/starmap-client-5.jpeg", name: t("gallery.client5"), occasion: t("gallery.occasion5") },
    { src: "/media/starmap-client-6.jpeg", name: t("gallery.client6"), occasion: t("gallery.occasion6") },
    { src: "/media/pic1.jpeg", name: isAr ? "عائلة سعيدة" : lang === "fr" ? "Famille heureuse" : "Happy Family", occasion: isAr ? "هدية عائلية" : lang === "fr" ? "Cadeau Famille" : "Family Gift" },
    { src: "/media/pic3.jpeg", name: isAr ? "اكتشاف النجمة" : lang === "fr" ? "Découverte" : "Discovery", occasion: isAr ? "لحظة سحرية" : lang === "fr" ? "Moment Magique" : "Magic Moment" },
    { src: "/media/prodacut.jpeg", name: isAr ? "الهدية المتكاملة" : lang === "fr" ? "Le Coffret" : "The Gift Set", occasion: isAr ? "هدية فاخرة" : lang === "fr" ? "Cadeau Premium" : "Premium Gift" },
  ];

  // Triple photos for seamless infinite loop
  const allPhotos = [...photos, ...photos, ...photos];

  return (
    <section className="py-16 md:py-20 px-4 relative z-10 overflow-hidden">
      {/* Background glow */}
      <div className="absolute inset-0 pointer-events-none"
        style={{ background: "radial-gradient(ellipse at 50% 30%, rgba(251,191,36,0.04) 0%, transparent 60%)" }} />

      <div className="max-w-6xl mx-auto relative z-10">
        <div className="text-center mb-10">
          <p className="text-[var(--gold-mid)] text-xs font-semibold tracking-widest uppercase mb-2">{t("gallery.label")}</p>
          <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-2xl md:text-3xl font-bold mb-3`}>{t("gallery.title")}</h2>
          <p className="text-gray-400 text-sm max-w-lg mx-auto">{t("gallery.subtitle")}</p>
        </div>

        {/* Infinite marquee carousel */}
        <div className="relative overflow-hidden rounded-2xl">
          <style>{`
            @keyframes marquee-scroll {
              0% { transform: translateX(0); }
              100% { transform: translateX(-33.333%); }
            }
            .marquee-track {
              display: flex;
              animation: marquee-scroll 18s linear infinite;
              width: fit-content;
            }
            .marquee-track:hover {
              animation-play-state: paused;
            }
          `}</style>
          <div className="marquee-track">
            {allPhotos.map((item, i) => (
              <div
                key={i}
                className="px-2 md:px-3 flex-shrink-0"
                style={{ width: "min(80vw, 340px)" }}
              >
                <div className="relative bg-gradient-to-b from-white/[0.06] to-white/[0.02] rounded-2xl p-2 border border-white/[0.08] overflow-hidden group">
                  <div className="relative rounded-xl overflow-hidden bg-black/40">
                    <img
                      src={item.src}
                      alt={`Star Map - ${item.name}`}
                      className="w-full aspect-[3/4] object-cover group-hover:scale-[1.03] transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-3">
                      <div className="flex items-center gap-1.5 mb-1">
                        <div className="w-1.5 h-1.5 rounded-full bg-[var(--gold-mid)]" />
                        <span className="text-[var(--gold-mid)] text-[10px] font-semibold uppercase tracking-wider">{item.occasion}</span>
                      </div>
                      <p className="text-white font-semibold text-xs">{item.occasion}</p>
                    </div>
                  </div>
                  {/* Frame corner accents */}
                  <div className="absolute top-1 left-1 w-3 h-3 border-t border-l border-[var(--gold-start)]/20 rounded-tl-lg" />
                  <div className="absolute top-1 right-1 w-3 h-3 border-t border-r border-[var(--gold-start)]/20 rounded-tr-lg" />
                  <div className="absolute bottom-1 left-1 w-3 h-3 border-b border-l border-[var(--gold-start)]/20 rounded-bl-lg" />
                  <div className="absolute bottom-1 right-1 w-3 h-3 border-b border-r border-[var(--gold-start)]/20 rounded-br-lg" />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="text-center mt-6">
          <Link href="/collections/stars"
            className="group inline-flex items-center gap-2 text-[var(--gold-mid)] hover:text-[var(--gold-end)] font-semibold text-xs transition-colors">
            {t("gallery.cta")}
            <ArrowRight className={`w-3 h-3 group-hover:translate-x-1 transition-transform ${isAr ? 'rotate-180' : ''}`} />
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const heroOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0.15]);
  const heroScale = useTransform(scrollYProgress, [0, 0.7], [1, 0.92]);
  const heroY = useTransform(scrollYProgress, [0, 0.7], [0, 80]);
  const { t, lang, formatPrice, dir } = useI18n();
  const isAr = lang === "ar";

  return (
    <div className="relative min-h-screen overflow-x-hidden vignette" dir={dir}>
      <StarField />
      <Navbar />

      {/* ═══════════ HERO — full-screen image background ═══════════ */}
      <section
        ref={heroRef}
        className="relative z-10 min-h-[78vh] sm:min-h-[80vh] overflow-hidden flex flex-col items-start justify-end text-left"
      >
        {/* ── Full-screen background image — no blur, no heavy overlay ── */}
        <div className="absolute inset-0 pointer-events-none">
          <img
            src="/media/hero-cover-new.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover"
            loading="eager"
            fetchPriority="high"
          />
          {/* Minimal gradient only at bottom for text readability */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#060B18]/90 via-transparent to-transparent" />
        </div>

        {/* Star particles */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {[...Array(30)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute rounded-full bg-white"
              style={{
                width: i % 5 === 0 ? 2 : 1,
                height: i % 5 === 0 ? 2 : 1,
                left: `${(i * 37 + 11) % 100}%`,
                top: `${(i * 53 + 7) % 100}%`,
                opacity: 0.2 + (i % 5) * 0.1,
              }}
              animate={{ opacity: [0.2, 0.7, 0.2] }}
              transition={{ duration: 4 + (i % 5), repeat: Infinity, ease: "easeInOut", delay: (i * 0.3) % 5 }}
            />
          ))}
        </div>

        {/* ── Content overlay ── */}
        <motion.div
          style={{ opacity: heroOpacity, scale: heroScale, y: heroY }}
          className="relative z-10 max-w-3xl px-6 sm:px-10 md:px-16 pt-24 sm:pt-28 pb-12 sm:pb-16"
        >
          {/* H1 Title */}
          <motion.h1
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.2, delay: 0.35, ease: [0.25, 0.46, 0.45, 0.94] }}
            className={`${isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair"} text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold leading-[1.08] mb-4 sm:mb-5 tracking-tight text-white`}
          >
            {isAr ? (
              <>
                <span className="block font-[family-name:var(--font-arabic)]">قدّم أكثر من هدية…</span>
                <span className="block mt-2 relative font-[family-name:var(--font-arabic)]">
                  قدّم{" "}
                  <span className="stardust-word relative inline-block italic">
                    <span className="stardust-core">نجمة.</span>
                    <span className="spark-point spark-1" aria-hidden="true" />
                    <span className="spark-point spark-2" aria-hidden="true" />
                    <span className="spark-point spark-3" aria-hidden="true" />
                    <span className="spark-point spark-4" aria-hidden="true" />
                  </span>
                </span>
              </>
            ) : lang === "en" ? (
              <>
                <span className="block">Give more than a gift&hellip;</span>
                <span className="block mt-2 relative">
                  give a{" "}
                  <span className="stardust-word relative inline-block italic">
                    <span className="stardust-core">star.</span>
                    <span className="spark-point spark-1" aria-hidden="true" />
                    <span className="spark-point spark-2" aria-hidden="true" />
                    <span className="spark-point spark-3" aria-hidden="true" />
                    <span className="spark-point spark-4" aria-hidden="true" />
                  </span>
                </span>
              </>
            ) : (
              <>
                <span className="block">Offrez plus qu&apos;un cadeau&hellip;</span>
                <span className="block mt-2 relative">
                  offrez une{" "}
                  <span className="stardust-word relative inline-block italic">
                    <span className="stardust-core">étoile.</span>
                    <span className="spark-point spark-1" aria-hidden="true" />
                    <span className="spark-point spark-2" aria-hidden="true" />
                    <span className="spark-point spark-3" aria-hidden="true" />
                    <span className="spark-point spark-4" aria-hidden="true" />
                  </span>
                </span>
              </>
            )}
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.8, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="text-gray-300/90 text-sm sm:text-base md:text-lg lg:text-xl mb-6 sm:mb-7 max-w-2xl leading-relaxed font-light tracking-wide"
          >
            {isAr ? "لحظة فريدة، محفورة في السماء، باسمه، إلى الأبد." : lang === "en" ? "A unique moment, engraved in the sky, in their name, forever." : "Un moment unique, gravé dans le ciel, à son nom, pour toujours."}
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.2, duration: 0.8 }}
            className="flex flex-col items-start gap-3"
          >
            <Link href="/collections/stars"
              className="group relative overflow-hidden inline-flex items-center gap-2 px-8 sm:px-10 py-3 sm:py-3.5 rounded-full font-bold text-[#060B18] text-sm sm:text-base shadow-lg transition-all duration-300 hover:scale-[1.04] focus:outline-none focus:ring-2 focus:ring-[#EFBF04]/70"
              style={{ background: "linear-gradient(135deg, #EFBF04 0%, #FCD740 50%, #EFBF04 100%)", backgroundSize: "200% 200%" }}
              aria-label={isAr ? "أهدِ نجمة" : lang === "en" ? "Gift a Star" : "Offrir une étoile"}
            >
              <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
              <span className="relative flex items-center gap-2">
                {isAr ? "أهدِ نجمة" : lang === "en" ? "Gift a Star" : "Offrir une étoile"}
                <Star className="w-4 h-4 fill-[#060B18]/50" />
              </span>
            </Link>
            <Link href="/sky-view"
              className="group inline-flex items-center gap-2 text-[12px] sm:text-[13px] text-white/70 hover:text-[var(--gold-mid)] transition-colors px-3 py-1.5 rounded-full border border-white/10 hover:border-[var(--gold-mid)]/40 backdrop-blur-sm bg-white/[0.02]"
            >
              <span className="relative flex w-2 h-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--gold-mid)] opacity-70"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--gold-mid)]"></span>
              </span>
              {t("hero.ctaSky")}
            </Link>
          </motion.div>
        </motion.div>

        {/* Scroll hint */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2.5, duration: 1 }}
          className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 z-20"
        >
          <motion.div animate={{ y: [0, 6, 0] }} transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}>
            <ChevronDown className="w-5 h-5 text-white/30" />
          </motion.div>
        </motion.div>
      </section>

{/* ═══════════ TRUST BAR ═══════════ */}
      <section className="relative z-10 py-4 sm:py-5 border-y border-white/[0.06]">
        <div className="max-w-6xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { icon: Truck, title: t("trust.codTitle"), desc: t("trust.codDesc"), color: "text-emerald-400" },
              { icon: Timer, title: t("trust.deliveryTitle"), desc: t("trust.deliveryDesc"), color: "text-blue-400" },
              { icon: ShieldCheck, title: t("trust.guaranteeTitle"), desc: t("trust.guaranteeDesc"), color: "text-[var(--gold-mid)]" },
              { icon: Phone, title: t("trust.supportTitle"), desc: t("trust.supportDesc"), color: "text-purple-400" },
            ].map((item) => (
              <div key={item.title} className="flex gap-2.5 items-start p-2">
                <item.icon className={`w-6 h-6 sm:w-7 sm:h-7 ${item.color} flex-shrink-0 mt-0.5`} />
                <div className="min-w-0">
                  <div className="font-semibold text-white text-[12px] sm:text-sm leading-tight">{item.title}</div>
                  <div className="text-gray-500 text-[10px] sm:text-[11px] leading-snug mt-0.5 line-clamp-2">{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════ PRODUCT SHOWCASE — Photos + Videos ═══════════ */}
      <ProductShowcase t={t} isAr={isAr} lang={lang} />



      {/* ═══════════ EMOTIONAL SECTION (moved after catalog) ═══════════ */}
      <section className="py-16 md:py-24 px-4 relative z-10 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: "radial-gradient(ellipse at 30% 50%, rgba(251,191,36,0.06) 0%, transparent 60%)" }} />
        <div className="max-w-6xl mx-auto relative z-10">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            {/* Left — Emotional Copy */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
            >
              <p className="text-[var(--gold-mid)] text-sm font-semibold tracking-widest uppercase mb-3">{t("emotion.label")}</p>
              <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-2xl md:text-4xl font-bold mb-5 leading-tight`}>
                {t("emotion.title")}
              </h2>
              <p className="text-gray-400 text-base leading-relaxed mb-7">
                {t("emotion.subtitle")}
              </p>
              <div className="space-y-4 mb-10">
                {[
                  t("emotion.point1"),
                  t("emotion.point2"),
                  t("emotion.point3"),
                  t("emotion.point4"),
                ].map((point, i) => {
                  // Split on first space so the emoji (which is multi-codepoint) stays intact
                  const firstSpace = point.indexOf(" ");
                  const emoji = firstSpace > 0 ? point.slice(0, firstSpace) : "✨";
                  const text = firstSpace > 0 ? point.slice(firstSpace + 1) : point;
                  return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1, duration: 0.5 }}
                    className="flex items-start gap-3 text-white/90 text-base"
                  >
                    <span className="text-lg leading-none mt-0.5">{emoji}</span>
                    <span>{text}</span>
                  </motion.div>
                  );
                })}
              </div>
              <Link href="/collections/stars"
                className="btn-luxury text-base px-8 py-3.5">
                {t("emotion.cta")}
                <ArrowRight className={`w-5 h-5 group-hover:translate-x-1 transition-transform ${isAr ? 'rotate-180' : ''}`} />
              </Link>
            </motion.div>

            {/* Right — Gift Experience Photo */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: 0.2 }}
              className="relative"
            >
              <div className="absolute -inset-4 bg-gradient-to-b from-[var(--gold-start)]/5 to-purple-400/5 rounded-3xl blur-2xl" />
              <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-black/30">
                <img
                  src="/media/gift-experience-full.jpeg"
                  alt="Star4you Complete Gift Experience"
                  className="w-full rounded-2xl"
                />
                {/* Overlay badge */}
                <div className="absolute bottom-3 left-3 right-3 bg-black/80 backdrop-blur-md rounded-lg p-3 border border-white/10">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="text-[var(--gold-mid)] font-bold text-xs">⭐ {lang === 'ar' ? 'تجربة الهدية الكاملة' : lang === 'fr' ? 'Expérience Cadeau Complète' : 'Complete Gift Experience'}</div>
                      <div className="text-gray-400 text-[10px] mt-0.5 truncate">{t("trust.codTitle")} · {t("trust.deliveryTitle")}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-gray-500 text-[10px] line-through">99 TND</div>
                      <div className="text-white font-bold text-sm">68 TND</div>
                    </div>
                  </div>
                </div>
              </div>
              {/* Floating trust badges around the image */}
              <div className="absolute -top-3 -right-3 bg-emerald-500 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                ✓ {t("social.deliveredBadge").replace("✓ ", "")}
              </div>
            </motion.div>
          </div>
        </div>
      </section>



      
      {/* ═══════════ PACKAGES — Image Showcase ═══════════ */}
      <section id="packages" className="py-10 md:py-14 px-4 relative z-10">
        <div className="max-w-6xl mx-auto">
          <p className="text-center text-[var(--gold-mid)] text-xs font-semibold tracking-widest uppercase mb-2">{t("pkg.label")}</p>
          <h2 className={`text-center ${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-2xl md:text-3xl font-bold mb-6`}>{t("pkg.title")}</h2>

          {/* Clickable image showcase — hidden on mobile */}
          <div className="relative w-full hidden md:block cursor-pointer" style={{ aspectRatio: "1520 / 770" }}>
            <Image
              src="/images/packages-showcase.png"
              alt="Nos forfaits — Étoile Unique, Constellation, Binaire et Star Capsule"
              fill
              className="object-contain rounded-2xl"
              sizes="(max-width: 768px) 100vw, 1200px"
              priority
            />

            {/* Clickable overlay zones — top row cards */}
            {/* Étoile Unique */}
            <Link
              href="/order?package=standard"
              className="absolute rounded-xl transition-all duration-300 hover:bg-white/[0.06] hover:shadow-[inset_0_0_30px_rgba(201,168,76,0.15)] focus:outline-none focus:ring-2 focus:ring-yellow-400/50"
              style={{ left: "1.5%", top: "1%", width: "23.5%", height: "63%" }}
              aria-label="Étoile Unique — À partir de 68 TND"
            />
            {/* Étoile Constellation */}
            <Link
              href="/order?package=constellation"
              className="absolute rounded-xl transition-all duration-300 hover:bg-white/[0.06] hover:shadow-[inset_0_0_30px_rgba(201,168,76,0.15)] focus:outline-none focus:ring-2 focus:ring-yellow-400/50"
              style={{ left: "26%", top: "1%", width: "23.5%", height: "63%" }}
              aria-label="Étoile Constellation — À partir de 79 TND"
            />
            {/* Étoile Binaire */}
            <Link
              href="/order?package=binary"
              className="absolute rounded-xl transition-all duration-300 hover:bg-white/[0.06] hover:shadow-[inset_0_0_30px_rgba(201,168,76,0.15)] focus:outline-none focus:ring-2 focus:ring-yellow-400/50"
              style={{ left: "50.5%", top: "1%", width: "23.5%", height: "63%" }}
              aria-label="Étoile Binaire — À partir de 89 TND"
            />
            {/* Star Capsule */}
            <Link
              href="/capsule/create"
              className="absolute rounded-xl transition-all duration-300 hover:bg-white/[0.06] hover:shadow-[inset_0_0_30px_rgba(201,168,76,0.15)] focus:outline-none focus:ring-2 focus:ring-yellow-400/50"
              style={{ left: "75%", top: "1%", width: "23.5%", height: "63%" }}
              aria-label="Star Capsule — À partir de 19 TND"
            />
            {/* Combo banner — Étoile + Capsule Temporelle */}
            <Link
              href="/order?package=constellation&capsule=true"
              className="absolute rounded-xl transition-all duration-300 hover:bg-white/[0.06] hover:shadow-[inset_0_0_30px_rgba(201,168,76,0.15)] focus:outline-none focus:ring-2 focus:ring-yellow-400/50"
              style={{ left: "1.5%", top: "68%", width: "97%", height: "27%" }}
              aria-label="Étoile + Capsule Temporelle — À partir de 109 TND"
            />
          </div>

          {/* Mobile fallback: show individual clickable cards on small screens */}
          <div className="grid grid-cols-2 gap-3 mt-4 md:hidden">
            <Link href="/order?package=standard" className="flex flex-col items-center gap-1 p-4 rounded-xl border border-white/10 bg-white/5 hover:border-yellow-400/40 transition-all">
              <Star className="w-5 h-5 text-yellow-400" />
              <span className="text-sm font-bold">Étoile Unique</span>
              <span className="text-yellow-400 text-lg font-bold">68 TND</span>
            </Link>
            <Link href="/order?package=constellation" className="flex flex-col items-center gap-1 p-4 rounded-xl border border-yellow-400/50 bg-yellow-400/10 hover:border-yellow-400/60 transition-all">
              <Sparkles className="w-5 h-5 text-yellow-400" />
              <span className="text-sm font-bold">Constellation</span>
              <span className="text-yellow-400 text-lg font-bold">79 TND</span>
            </Link>
            <Link href="/order?package=binary" className="flex flex-col items-center gap-1 p-4 rounded-xl border border-white/10 bg-white/5 hover:border-yellow-400/40 transition-all">
              <Star className="w-5 h-5 text-purple-400" />
              <span className="text-sm font-bold">Étoile Binaire</span>
              <span className="text-yellow-400 text-lg font-bold">89 TND</span>
            </Link>
            <Link href="/capsule/create" className="flex flex-col items-center gap-1 p-4 rounded-xl border border-white/10 bg-white/5 hover:border-yellow-400/40 transition-all">
              <Package className="w-5 h-5 text-yellow-400" />
              <span className="text-sm font-bold">Star Capsule</span>
              <span className="text-yellow-400 text-lg font-bold">19 TND</span>
            </Link>
            <Link href="/order?package=constellation&capsule=true" className="col-span-2 flex items-center justify-between p-4 rounded-xl border border-yellow-400/40 bg-gradient-to-r from-yellow-400/10 to-transparent hover:border-yellow-400/60 transition-all">
              <div>
                <span className="text-sm font-bold">Étoile + Capsule Temporelle</span>
                <span className="ml-2 text-[10px] bg-yellow-400 text-black px-2 py-0.5 rounded-full font-bold">RECOMMANDÉ</span>
              </div>
              <span className="text-yellow-400 text-lg font-bold">109 TND</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ═══════════ STAR CAPSULE — CINEMATIC REVEAL (DJI-style) ═══════════ */}
      <section className="relative z-10 w-full overflow-hidden" style={{ background: "#020108" }}>
        {/* Top intro text block */}
        <div className="relative z-10 text-center pt-20 pb-10 px-4">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <p className="text-[#c9a84c] text-[10px] font-bold tracking-[0.4em] uppercase mb-4">✦ Nouveau</p>
            <h2 className="font-playfair text-4xl md:text-6xl lg:text-7xl font-bold text-white mb-4 leading-[1.05]">
              La Capsule{" "}
              <span style={{ background: "linear-gradient(135deg, #c9a84c, #f59e0b)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                Temporelle
              </span>
            </h2>
            <p className="text-gray-400 text-base md:text-lg max-w-xl mx-auto leading-relaxed">
              Même concept. Une nouvelle ère.
            </p>
          </motion.div>
        </div>

        {/* Full-bleed comparison image — the artwork IS the section */}
        <div className="relative w-full" style={{ aspectRatio: "16/9" }}>
          <Image
            src="/capsule-comparison.png"
            alt="Time Capsule d'hier vs Star Capsule d'aujourd'hui"
            fill
            className="object-cover object-center"
            sizes="100vw"
          />
          {/* Top fade into bg */}
          <div className="absolute top-0 left-0 right-0 h-32" style={{ background: "linear-gradient(180deg, #020108 0%, transparent 100%)" }} />
          {/* Bottom fade into bg */}
          <div className="absolute bottom-0 left-0 right-0 h-40" style={{ background: "linear-gradient(0deg, #020108 0%, transparent 100%)" }} />
          {/* Subtle side vignettes */}
          <div className="absolute inset-0" style={{ background: "linear-gradient(90deg, rgba(2,1,8,0.3) 0%, transparent 15%, transparent 85%, rgba(2,1,8,0.3) 100%)" }} />
        </div>

        {/* Bottom feature bar + CTA */}
        <div className="relative z-10 pb-16 pt-6 px-4">
          <div className="max-w-4xl mx-auto">
            {/* Feature pills */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="flex flex-wrap items-center justify-center gap-3 md:gap-5 mb-8"
            >
              {[
                "Photos · Vidéos · Messages vocaux",
                "Scellée jusqu'à la date choisie",
                "Révélation cinématique le jour J",
                "Liée à votre étoile",
              ].map(feature => (
                <span key={feature} className="text-gray-400 text-xs md:text-sm flex items-center gap-2">
                  <span className="w-1 h-1 rounded-full bg-[#c9a84c]" />
                  {feature}
                </span>
              ))}
            </motion.div>

            {/* CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="flex items-center justify-center gap-4"
            >
              <Link href="/capsule"
                className="group flex items-center gap-2.5 bg-gradient-to-r from-[#c9a84c] to-[#f59e0b] text-black font-bold px-8 py-4 rounded-full hover:shadow-[0_0_50px_rgba(201,168,76,0.4)] transition-all text-sm">
                Découvrir <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link href="/capsule/create"
                className="flex items-center gap-2 border border-white/15 text-white font-semibold px-8 py-4 rounded-full hover:border-[#c9a84c]/40 hover:bg-white/[0.03] transition-all text-sm">
                Créer ma capsule
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ═══════════ VOTRE EXPÉRIENCE — Premium Coffret Showcase ═══════════ */}
      <section className="relative z-10 w-full overflow-hidden" style={{ background: "#020108" }}>
        {/* Top intro text */}
        <div className="relative z-10 text-center pt-20 pb-8 px-4">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <p className="text-[#c9a84c] text-[10px] font-bold tracking-[0.4em] uppercase mb-4">CE QU&apos;IL Y A DANS LE COFFRET</p>
            <h2 className="font-playfair text-3xl md:text-5xl lg:text-6xl font-bold text-white mb-4 leading-[1.1]">
              Votre expérience{" "}
              <span style={{ background: "linear-gradient(135deg, #c9a84c, #f59e0b)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                StarNomina
              </span>
            </h2>
            <p className="text-gray-400 text-sm md:text-base max-w-lg mx-auto leading-relaxed">
              Chaque élément est conçu pour immortaliser votre étoile et vos souvenirs pour les générations à venir.
            </p>
          </motion.div>
        </div>

        {/* Full-bleed image */}
        <div className="relative w-full mx-auto max-w-[1400px] px-4">
          <div className="relative w-full" style={{ aspectRatio: "16/10" }}>
            <Image
              src="/coffret-experience.jpg"
              alt="L'expérience StarNomina — Coffret complet avec certificat, carte du ciel, application et capsule temporelle"
              fill
              className="object-contain object-center"
              sizes="100vw"
            />
          </div>
        </div>

        {/* Bottom trust bar + CTA */}
        <div className="relative z-10 pb-16 pt-8 px-4">
          <div className="max-w-5xl mx-auto">
            {/* Trust badges */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10"
            >
              {[
                { icon: "🛡️", title: "Sécurisé à vie", desc: "Vos souvenirs sont protégés à vie" },
                { icon: "🔐", title: "Accès privé", desc: "Seules les personnes autorisées peuvent y accéder" },
                { icon: "📅", title: "Ouverture programmée", desc: "Choisissez une date pour l'ouverture" },
                { icon: "⭐", title: "Lié à votre étoile", desc: "Chaque capsule est liée à votre étoile unique" },
              ].map(item => (
                <div key={item.title} className="text-center p-3">
                  <span className="text-xl mb-1 block">{item.icon}</span>
                  <p className="text-white text-xs font-semibold">{item.title}</p>
                  <p className="text-gray-500 text-[10px] mt-0.5">{item.desc}</p>
                </div>
              ))}
            </motion.div>

            {/* CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="flex items-center justify-center gap-4"
            >
              <Link href="/collections/stars"
                className="group flex items-center gap-2.5 bg-gradient-to-r from-[#c9a84c] to-[#f59e0b] text-black font-bold px-8 py-4 rounded-full hover:shadow-[0_0_50px_rgba(201,168,76,0.4)] transition-all text-sm">
                Nommer une Étoile <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link href="/capsule"
                className="flex items-center gap-2 border border-white/15 text-white font-semibold px-8 py-4 rounded-full hover:border-[#c9a84c]/40 hover:bg-white/[0.03] transition-all text-sm">
                Découvrir le coffret
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ═══════════ APP SECTION — Real Badges + iPhone Mockup ═══════════ */}
      <section className="py-16 md:py-20 px-4 relative z-10 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: "radial-gradient(ellipse at 70% 50%, rgba(99,102,241,0.06) 0%, transparent 60%)" }} />
        <div className="max-w-6xl mx-auto relative z-10">
          <div className="grid md:grid-cols-2 gap-10 items-center">
            <div>
              <p className="text-[var(--gold-mid)]/80 text-xs font-semibold tracking-[0.25em] uppercase mb-3">{t("app.label")}</p>
              <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-3xl md:text-4xl font-bold mb-5`}>
                {t("app.title1")} <br />
                <span className="text-gold">{t("app.title2")}</span>
              </h2>
              <div className="space-y-4">
                {[
                  { icon: Telescope, title: t("app.locate.title"), desc: t("app.locate.desc") },
                  { icon: Smartphone, title: t("app.ar.title"), desc: t("app.ar.desc") },
                  { icon: Eye, title: t("app.explore.title"), desc: t("app.explore.desc") },
                ].map((f) => (
                  <div key={f.title} className="flex gap-4 p-4 rounded-2xl glass-panel group">
                    <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-[var(--gold-mid)]/10 border border-[var(--gold-start)]/20 flex items-center justify-center">
                      <f.icon className="w-5 h-5 text-[var(--gold-mid)]" />
                    </div>
                    <div>
                      <div className="font-semibold text-white mb-0.5">{f.title}</div>
                      <div className="text-gray-400 text-sm">{f.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
              {/* Official store badges — mobile app is in progress, surface the live Sky View as the real CTA */}
              <div className="mt-8">
                <Link
                  href="/sky-view"
                  className="group inline-flex items-center gap-3 rounded-2xl bg-gradient-to-r from-[var(--gold-mid)]/15 via-[var(--gold-mid)]/8 to-transparent border border-[var(--gold-mid)]/30 hover:border-[var(--gold-mid)]/60 px-4 py-3 transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-[var(--gold-mid)]/15 border border-[var(--gold-mid)]/30 flex items-center justify-center group-hover:scale-105 transition-transform">
                    <Telescope className="w-5 h-5 text-[var(--gold-mid)]" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[var(--gold-mid)] text-[11px] font-bold tracking-widest uppercase">{t("app.tryWeb")}</div>
                    <div className="text-white text-sm font-semibold leading-tight mt-0.5">{t("app.tryWebAction")} →</div>
                    <div className="text-gray-400 text-[11px] mt-0.5">{t("app.tryWebDesc")}</div>
                  </div>
                </Link>
                <div className="flex items-center gap-3 mt-4 opacity-60">
                  <div className="relative inline-block">
                    <img
                      src={
                        lang === "ar"
                          ? "/media/appstore-ar.svg"
                          : lang === "fr"
                            ? "/media/appstore-fr.svg"
                            : "/media/appstore-en.svg"
                      }
                      alt="App Store — coming soon"
                      className="h-[44px] w-auto grayscale"
                    />
                  </div>
                  <div className="relative inline-block">
                    <img
                      src="/media/googleplay-badge.png"
                      alt="Google Play — coming soon"
                      className="h-[44px] w-auto grayscale"
                    />
                  </div>
                  <span className="text-[11px] text-white/50 uppercase tracking-widest font-semibold">{t("app.soon")}</span>
                </div>
              </div>
            </div>

            {/* iPhone mockup with real app screenshot */}
            <div className="flex justify-center">
              <div className="relative">
                {/* Phone glow */}
                <div className="absolute -inset-8 bg-gradient-to-b from-indigo-500/10 to-purple-500/10 rounded-[60px] blur-2xl" />
                {/* iPhone frame */}
                <div className="relative w-[280px] h-[570px] bg-black rounded-[50px] border-[3px] border-gray-700 shadow-[0_0_60px_rgba(0,0,0,0.5)] overflow-hidden">
                  {/* Dynamic Island */}
                  <div className="absolute top-3 left-1/2 -translate-x-1/2 w-[90px] h-[28px] bg-black rounded-full z-20" />
                  {/* Screen content */}
                  <div className="absolute inset-0 rounded-[47px] overflow-hidden">
                    <Image
                      src="/media/app-screenshot.jpeg"
                      alt="Star4you App"
                      fill
                      className="object-cover"
                      sizes="280px"
                    />
                  </div>
                  {/* Bottom bar indicator */}
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[120px] h-[4px] bg-white/30 rounded-full z-20" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════ SOCIAL PROOF — Honest TN block ═══════════ */}
      <section className="py-10 px-4 relative z-10">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-6">
            <p className="inline-flex items-center gap-2 text-[var(--gold-mid)]/85 text-[11px] font-semibold tracking-[0.25em] uppercase mb-2">
              <span className="text-base leading-none">🇹🇳</span>
              {t("social.label")}
            </p>
            <h3 className={`${isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair"} text-xl md:text-2xl font-semibold text-white/95`}>
              {t("social.title")}
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              { icon: Truck, color: "text-emerald-300", bg: "bg-emerald-400/10", border: "border-emerald-400/20", title: t("social.tunisia"), desc: t("social.tunisiaDesc") },
              { icon: Wallet, color: "text-[var(--gold-mid)]", bg: "bg-[var(--gold-mid)]/10", border: "border-[var(--gold-mid)]/25", title: t("social.cod"), desc: t("social.codDesc") },
              { icon: ShieldCheck, color: "text-blue-300", bg: "bg-blue-400/10", border: "border-blue-400/20", title: t("social.refund"), desc: t("social.refundDesc") },
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08, duration: 0.5 }}
                className={`group relative overflow-hidden rounded-2xl border ${item.border} bg-white/[0.025] backdrop-blur-xl p-5 hover:bg-white/[0.045] transition-colors`}
              >
                <div className={`absolute -right-6 -top-6 w-24 h-24 ${item.bg} rounded-full blur-2xl opacity-50 group-hover:opacity-80 transition-opacity`} />
                <div className="relative flex items-start gap-3">
                  <div className={`flex-shrink-0 w-10 h-10 rounded-xl ${item.bg} ${item.border} border flex items-center justify-center`}>
                    <item.icon className={`w-5 h-5 ${item.color}`} />
                  </div>
                  <div>
                    <div className="text-white text-sm font-semibold leading-tight">{item.title}</div>
                    <div className="text-gray-400 text-xs mt-1 leading-snug">{item.desc}</div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
          <p className="text-center text-gray-500 text-[11px] mt-5 tracking-wide">{t("social.local")}</p>
        </div>
      </section>

      {/* ═══════════ REVIEWS ═══════════ */}
      <section className="py-16 md:py-20 px-4 relative z-10">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-[var(--gold-mid)] text-sm font-semibold tracking-widest uppercase mb-3">{t("reviews.label")}</p>
            <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-3xl md:text-4xl font-bold mb-4`}>
              {t("reviews.title")}
            </h2>
            <p className="text-gray-400 text-base">{t("reviews.subtitle")}</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {REVIEW_KEYS.map((r, i) => (
              <ReviewCard
                key={r.key}
                review={{
                  name: r.name,
                  rating: r.rating,
                  content: t(`rev.${r.key}.content`),
                  occasion: t(`rev.${r.key}.occasion`),
                  verified: true,
                  verifiedLabel: t("rev.verified"),
                }}
                index={i}
              />
            ))}
          </div>
        </div>
      </section>



      {/* ═══════════ NATIVE AD — Footer strip ═══════════ */}
      <FooterAdStrip slot="AD_SLOT_5" />

      <Footer />

      <style jsx global>{`
        .stardust-word {
          position: relative;
          isolation: isolate;
          filter: drop-shadow(0 0 6px rgba(252, 215, 64, 0.45)) drop-shadow(0 0 14px rgba(239, 191, 4, 0.26));
        }

        .stardust-core {
          position: relative;
          display: inline-block;
          background: linear-gradient(110deg, #a56d00 0%, #efbf04 22%, #fff4ba 45%, #efbf04 66%, #a56d00 100%);
          background-size: 220% auto;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          text-shadow: 0 0 14px rgba(252, 215, 64, 0.24);
          animation: stardust-shimmer 5.2s linear infinite;
        }

        .stardust-word::before {
          content: "";
          position: absolute;
          left: -6%;
          right: -6%;
          top: 52%;
          height: 45%;
          transform: translateY(-50%);
          background: radial-gradient(ellipse at center, rgba(255, 227, 130, 0.34) 0%, rgba(255, 227, 130, 0) 72%);
          pointer-events: none;
          z-index: -1;
        }

        .stardust-word::after {
          content: "";
          position: absolute;
          top: -8%;
          bottom: -8%;
          width: 20%;
          left: -30%;
          background: linear-gradient(100deg, rgba(255, 255, 255, 0) 0%, rgba(255, 251, 218, 0.7) 50%, rgba(255, 255, 255, 0) 100%);
          filter: blur(0.4px);
          transform: skewX(-18deg);
          animation: stardust-sweep 4.4s ease-in-out infinite;
          pointer-events: none;
        }

        .spark-point {
          position: absolute;
          width: 5px;
          height: 5px;
          border-radius: 999px;
          background: radial-gradient(circle, rgba(255, 252, 236, 1) 0%, rgba(253, 221, 112, 0.95) 45%, rgba(253, 221, 112, 0) 100%);
          box-shadow: 0 0 10px rgba(253, 221, 112, 0.55);
          animation: stardust-twinkle 2.6s ease-in-out infinite;
          pointer-events: none;
        }

        .spark-1 { top: 10%; left: -10px; animation-delay: 0.1s; }
        .spark-2 { top: -15%; right: 18%; animation-delay: 0.8s; }
        .spark-3 { bottom: 8%; right: -12px; animation-delay: 1.5s; }
        .spark-4 { bottom: -18%; left: 38%; animation-delay: 2.1s; }

        @keyframes stardust-shimmer {
          0% { background-position: 0% 50%; }
          100% { background-position: 220% 50%; }
        }

        @keyframes stardust-sweep {
          0%, 60%, 100% { left: -32%; opacity: 0; }
          8% { opacity: 0.15; }
          24% { left: 104%; opacity: 0.85; }
          30% { opacity: 0; }
        }

        @keyframes stardust-twinkle {
          0%, 100% { transform: scale(0.45); opacity: 0.15; }
          45% { transform: scale(1.2); opacity: 1; }
          70% { transform: scale(0.75); opacity: 0.35; }
        }
      `}</style>
    </div>
  );
}
