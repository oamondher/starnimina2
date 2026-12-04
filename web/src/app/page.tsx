"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { motion, useScroll, useTransform } from "framer-motion";
import { useRef, useState, useEffect, useCallback } from "react";
import { Star, Package, ShieldCheck, Sparkles,
  ArrowRight, ChevronDown, ChevronLeft, ChevronRight,
  Truck, Phone, Timer, Wallet, Gift,
  MousePointerClick, Telescope, Orbit,
} from "lucide-react";
import Image from "next/image";

// Live 3D sky — loaded client-side only (WebGL). Reused as the marketing centerpiece.
const SkyViewer = dynamic(() => import("@/components/SkyViewer"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-[#060612]">
      <div className="text-center">
        <div className="w-10 h-10 border-2 border-amber-400/30 border-t-amber-400 rounded-full animate-spin mx-auto mb-3" />
        <p className="text-white/60 text-xs font-light tracking-wider">Ouverture de l’univers…</p>
      </div>
    </div>
  ),
});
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

/* ─── LazyVideo — only loads and plays when visible ─── */
function LazyVideo({ src, poster }: { src: string; poster: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <video
      ref={ref}
      className="w-full h-auto"
      autoPlay={isVisible}
      muted
      loop
      playsInline
      preload="none"
      poster={poster}
      src={isVisible ? src : undefined}
    />
  );
}

/* ─── DJI-Style Premium Hero Carousel ─── */
interface CarouselSlide {
  tag: string; title: string; titleAccent: string; subtitle: string;
  image: string; cta1: { label: string; href: string }; cta2: { label: string; href: string };
}

function CapsuleHeroCarousel({ slides }: { slides: CarouselSlide[] }) {
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState(0); // -1 left, 1 right
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const goTo = useCallback((idx: number, dir?: number) => {
    setDirection(dir ?? (idx > current ? 1 : -1));
    setCurrent(idx);
  }, [current]);

  const next = useCallback(() => goTo((current + 1) % slides.length, 1), [current, slides.length, goTo]);
  const prev = useCallback(() => goTo((current - 1 + slides.length) % slides.length, -1), [current, slides.length, goTo]);

  // Auto-advance every 6s
  useEffect(() => {
    timerRef.current = setInterval(next, 6000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [next]);

  const resetTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(next, 6000);
  }, [next]);

  const slide = slides[current];

  return (
    <section className="relative z-10 w-full overflow-hidden" style={{ background: "#020108" }}>
      {/* ── Mobile: Text ABOVE image, not overlaid ── */}
      <div className="md:hidden flex flex-col">
        {/* Text + CTAs block */}
        <div className="flex flex-col items-center text-center pt-10 pb-6 px-5">
          <motion.div
            key={`text-mob-${current}`}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          >
            <p className="text-[#c9a84c]/80 text-[11px] font-medium tracking-[0.35em] uppercase mb-3">
              {slide.tag}
            </p>
            <h2 className="font-playfair text-[28px] sm:text-4xl font-bold text-white leading-[1.08] mb-2">
              {slide.title}{" "}
              <span style={{ background: "linear-gradient(135deg, #c9a84c, #f59e0b)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                {slide.titleAccent}
              </span>
            </h2>
            <p className="text-white/50 text-[13px] mt-1 tracking-wide max-w-xs mx-auto">
              {slide.subtitle}
            </p>
          </motion.div>

          {/* Golden CTAs — stacked, matching site style */}
          <motion.div
            key={`cta-mob-${current}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="flex flex-col items-center gap-3 mt-6 w-full px-2"
          >
            <Link href={slide.cta1.href}
              className="group flex items-center justify-center gap-2 bg-gradient-to-r from-[#c9a84c] to-[#f59e0b] text-black font-bold w-full min-h-[56px] py-3.5 rounded-full shadow-[0_4px_30px_rgba(201,168,76,0.4)] hover:shadow-[0_4px_50px_rgba(201,168,76,0.6)] transition-all text-sm">
              {slide.cta1.label} <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
            <Link href={slide.cta2.href}
              className="group flex items-center justify-center gap-2 border border-white/20 text-white font-semibold w-full min-h-[52px] py-3 rounded-full hover:border-[#c9a84c]/40 hover:bg-white/[0.04] transition-all text-sm">
              {slide.cta2.label} <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </motion.div>
        </div>

        {/* Image block — full width, no text overlay */}
        <div className="relative w-full" style={{ aspectRatio: "4/3" }}>
          <motion.div
            key={`img-mob-${current}`}
            initial={{ opacity: 0, x: direction > 0 ? 60 : -60 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, ease: [0.25, 0.1, 0.25, 1] }}
            className="absolute inset-0"
          >
            <Image
              src={slide.image}
              alt={`${slide.title} ${slide.titleAccent}`}
              fill
              className="object-cover object-center"
              sizes="100vw"
              priority={current === 0}
            />
          </motion.div>
          {/* Subtle bottom fade */}
          <div className="absolute bottom-0 left-0 right-0 h-20 z-10 pointer-events-none"
            style={{ background: "linear-gradient(0deg, #020108 0%, transparent 100%)" }} />

          {/* Side arrows on image */}
          <button
            onClick={() => { prev(); resetTimer(); }}
            className="absolute left-3 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full flex items-center justify-center text-white/50 bg-black/50"
            aria-label="Précédent"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={() => { next(); resetTimer(); }}
            className="absolute right-3 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full flex items-center justify-center text-white/50 bg-black/50"
            aria-label="Suivant"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Progress bar */}
        <div className="px-6 pt-4 pb-6">
          <div className="flex items-end gap-0">
            {slides.map((s, i) => (
              <button
                key={i}
                onClick={() => { goTo(i); resetTimer(); }}
                className={`flex-1 group cursor-pointer transition-all ${i > 0 ? "border-l border-white/[0.08]" : ""}`}
              >
                <div className="relative h-[2px] w-full bg-white/[0.08] mb-2 overflow-hidden rounded-full">
                  {i === current && (
                    <motion.div
                      className="absolute inset-y-0 left-0 bg-[#c9a84c]"
                      initial={{ width: "0%" }}
                      animate={{ width: "100%" }}
                      transition={{ duration: 6, ease: "linear" }}
                      key={`bar-mob-${current}-${Date.now()}`}
                    />
                  )}
                  {i !== current && (
                    <div className="absolute inset-y-0 left-0 bg-white/[0.15]" style={{ width: i < current ? "100%" : "0%" }} />
                  )}
                </div>
                <p className={`text-[10px] text-left pl-2 transition-colors ${i === current ? "text-white/80" : "text-white/25"}`}>
                  {s.title} {s.titleAccent}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Desktop: Original full-screen immersive layout ── */}
      <div className="relative w-full h-[100svh] hidden md:flex flex-col">

        {/* ── TOP: Text content (overlaid on image) ── */}
        <div className="absolute top-0 left-0 right-0 z-20 flex flex-col items-center text-center pt-24 pb-10 px-5">
          <motion.div
            key={`text-${current}`}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          >
            <p className="text-[#c9a84c]/80 text-xs font-medium tracking-[0.35em] uppercase mb-3">
              {slide.tag}
            </p>
            <h2 className="font-playfair text-6xl lg:text-7xl font-bold text-white leading-[1.08] mb-2">
              {slide.title}{" "}
              <span style={{ background: "linear-gradient(135deg, #c9a84c, #f59e0b)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                {slide.titleAccent}
              </span>
            </h2>
            <p className="text-white/50 text-lg mt-1 tracking-wide">
              {slide.subtitle}
            </p>
          </motion.div>

          {/* CTAs — golden primary */}
          <motion.div
            key={`cta-${current}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="flex items-center gap-3 mt-6"
          >
            <Link href={slide.cta1.href}
              className="group flex items-center gap-2 bg-gradient-to-r from-[#c9a84c] to-[#f59e0b] text-black font-bold px-8 py-3.5 rounded-full shadow-[0_4px_30px_rgba(201,168,76,0.4)] hover:shadow-[0_4px_50px_rgba(201,168,76,0.6)] transition-all text-sm">
              {slide.cta1.label} <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
            <Link href={slide.cta2.href}
              className="group flex items-center gap-2 border border-white/20 text-white font-semibold px-8 py-3.5 rounded-full hover:border-[#c9a84c]/40 hover:bg-white/[0.04] transition-all text-sm">
              {slide.cta2.label} <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </motion.div>
        </div>

        {/* ── FULL-BLEED product image (desktop) ── */}
        <div className="absolute inset-0 w-full h-full overflow-hidden">
          <motion.div
            key={`img-${current}`}
            initial={{ opacity: 0, x: direction > 0 ? 80 : -80 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, ease: [0.25, 0.1, 0.25, 1] }}
            className="absolute inset-0"
          >
            <Image
              src={slide.image}
              alt={`${slide.title} ${slide.titleAccent}`}
              fill
              className="object-cover object-center"
              sizes="100vw"
              priority={current === 0}
            />
          </motion.div>

          {/* Top gradient fade */}
          <div className="absolute top-0 left-0 right-0 h-64 z-10 pointer-events-none"
            style={{ background: "linear-gradient(180deg, #020108 0%, rgba(2,1,8,0.7) 40%, transparent 100%)" }} />
          {/* Bottom gradient fade */}
          <div className="absolute bottom-0 left-0 right-0 h-56 z-10 pointer-events-none"
            style={{ background: "linear-gradient(0deg, #020108 0%, rgba(2,1,8,0.6) 30%, transparent 100%)" }} />
        </div>

        {/* ── SIDE ARROWS (desktop) ── */}
        <button
          onClick={() => { prev(); resetTimer(); }}
          className="absolute left-6 top-1/2 -translate-y-1/2 z-30 w-12 h-12 rounded-full flex items-center justify-center text-white/40 hover:text-white hover:bg-white/[0.08] transition-all"
          aria-label="Précédent"
        >
          <ChevronLeft className="w-7 h-7" />
        </button>
        <button
          onClick={() => { next(); resetTimer(); }}
          className="absolute right-6 top-1/2 -translate-y-1/2 z-30 w-12 h-12 rounded-full flex items-center justify-center text-white/40 hover:text-white hover:bg-white/[0.08] transition-all"
          aria-label="Suivant"
        >
          <ChevronRight className="w-7 h-7" />
        </button>

        {/* ── BOTTOM: Progress bar + slide labels (desktop) ── */}
        <div className="absolute bottom-8 left-0 right-0 z-30 px-16">
          <div className="flex items-end gap-0">
            {slides.map((s, i) => (
              <button
                key={i}
                onClick={() => { goTo(i); resetTimer(); }}
                className={`flex-1 group cursor-pointer transition-all ${i > 0 ? "border-l border-white/[0.08]" : ""}`}
              >
                <div className="relative h-[2px] w-full bg-white/[0.08] mb-2 overflow-hidden rounded-full">
                  {i === current && (
                    <motion.div
                      className="absolute inset-y-0 left-0 bg-[#c9a84c]"
                      initial={{ width: "0%" }}
                      animate={{ width: "100%" }}
                      transition={{ duration: 6, ease: "linear" }}
                      key={`bar-${current}-${Date.now()}`}
                    />
                  )}
                  {i !== current && (
                    <div className="absolute inset-y-0 left-0 bg-white/[0.15]" style={{ width: i < current ? "100%" : "0%" }} />
                  )}
                </div>
                <p className={`text-xs text-left pl-2 transition-colors ${i === current ? "text-white/80" : "text-white/25 group-hover:text-white/40"}`}>
                  {s.title} {s.titleAccent}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── Immersive Sky: the living universe becomes the story ─── */
function ImmersiveSky({ isAr, lang }: { isAr: boolean; lang: string }) {
  const fr = lang === "fr";
  const tr = (ar: string, en: string, f: string) => (isAr ? ar : fr ? f : en);

  return (
    <section className="relative z-10 overflow-hidden py-14 md:py-20">
      {/* Ambient cosmic glow */}
      <div className="absolute inset-0 pointer-events-none"
        style={{ background: "radial-gradient(ellipse at 50% 20%, rgba(120,80,220,0.10) 0%, transparent 55%), radial-gradient(ellipse at 50% 80%, rgba(251,191,36,0.05) 0%, transparent 60%)" }} />

      <div className="max-w-6xl mx-auto px-4 relative z-10">
        {/* Section intro */}
        <div className="text-center mb-8 md:mb-10">
          <p className="text-[var(--gold-mid)] text-xs font-semibold tracking-[0.3em] uppercase mb-3">
            {tr("عالم حي", "A Living Universe", "Un Univers Vivant")}
          </p>
          <h2 className={`${isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair"} text-2xl md:text-4xl font-bold mb-4 leading-tight`}>
            {tr(
              "استكشف الكون أولاً. اكتشف القصة بعدها.",
              "First, explore the universe. Then discover the story.",
              "Explorez l’univers. Puis découvrez l’histoire."
            )}
          </h2>
          <p className="text-gray-400 text-sm md:text-base max-w-2xl mx-auto">
            {tr(
              "سماء ليلية حقيقية بأبراجها ونجومها. تنقّل، قرّب، واختر نجمة تصبح لك.",
              "A real night sky — true constellations, real stars. Drift, zoom, and choose the star that becomes yours.",
              "Un vrai ciel nocturne — constellations réelles, étoiles réelles. Naviguez, zoomez, et choisissez l’étoile qui deviendra la vôtre."
            )}
          </p>
        </div>

        {/* ── Live Sky Viewer — premium observatory instrument ── */}
        <div className="relative">
          {/* Ambient blue/violet halo radiating from the instrument — simplified for mobile */}
          <div className="absolute -inset-6 md:-inset-10 pointer-events-none -z-0"
            style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(120,90,230,0.20) 0%, rgba(80,120,240,0.08) 40%, transparent 70%)" }} />

          <div className="relative z-10 rounded-[1.75rem] overflow-hidden border border-[var(--gold-start)]/30 bg-[rgba(10,8,20,0.85)] shadow-[0_40px_100px_-30px_rgba(120,80,220,0.4)] group">
            {/* Museum-style gold frame corners */}
            <div className="absolute top-3 left-3 w-8 h-8 border-t-2 border-l-2 border-[var(--gold-start)]/50 rounded-tl-xl z-30 pointer-events-none" />
            <div className="absolute top-3 right-3 w-8 h-8 border-t-2 border-r-2 border-[var(--gold-start)]/50 rounded-tr-xl z-30 pointer-events-none" />
            <div className="absolute bottom-3 left-3 w-8 h-8 border-b-2 border-l-2 border-[var(--gold-start)]/50 rounded-bl-xl z-30 pointer-events-none" />
            <div className="absolute bottom-3 right-3 w-8 h-8 border-b-2 border-r-2 border-[var(--gold-start)]/50 rounded-br-xl z-30 pointer-events-none" />

            {/* Observatory header bar — glass */}
            <div className="relative z-20 flex items-center justify-center gap-3 px-5 py-3.5 border-b border-[var(--gold-start)]/20 bg-gradient-to-b from-white/[0.06] to-transparent">
              <span className="text-[var(--gold-mid)] text-sm">✦</span>
              <span className={`${isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair"} text-white/90 text-sm md:text-base font-semibold tracking-wide`}>
                {tr("استكشف السماء", "Explore the sky", "Explorez le ciel")}
              </span>
              <span className="text-[var(--gold-mid)] text-sm">✦</span>
            </div>

            {/* The living sky */}
            <div className="relative h-[58vh] min-h-[400px] md:h-[66vh] md:min-h-[540px] bg-[#060612]">
              <SkyViewer className="w-full h-full" showControls={false} defaultPanelOpen={false} showMilkyWay={false} />

              {/* Edge vignette — CSS gradient instead of box-shadow for GPU efficiency */}
              <div className="absolute inset-0 pointer-events-none"
                style={{ background: "radial-gradient(ellipse at 50% 50%, transparent 50%, rgba(2,1,8,0.75) 100%)" }} />

              {/* Explore hint (top) */}
              <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
                <div className="flex items-center gap-2 bg-black/60 border border-white/15 rounded-full px-4 py-1.5">
                  <MousePointerClick className="w-3.5 h-3.5 text-[var(--gold-mid)]" />
                  <span className="text-white/80 text-[11px] font-medium tracking-wide">
                    {tr("اسحب لاستكشاف السماء", "Drag to explore the sky", "Glissez pour explorer le ciel")}
                  </span>
                </div>
              </div>
            </div>

            {/* Observatory info bar — 3 instrument specs */}
            <div className="relative z-20 grid grid-cols-3 divide-x divide-white/[0.08] border-t border-[var(--gold-start)]/20 bg-[rgba(10,8,20,0.8)]">
              {[
                { icon: Star, label: tr("أكثر من 8900 نجم حقيقي", "8,900+ real stars", "8 900+ étoiles réelles") },
                { icon: Sparkles, label: tr("كوكبات مرسومة", "Illustrated constellations", "Constellations illustrées") },
                { icon: Orbit, label: tr("تنقّل غامر", "Immersive navigation", "Navigation immersive") },
              ].map((s, i) => (
                <div key={i} className="flex items-center justify-center gap-2 px-2 py-3.5 text-center">
                  <s.icon className="w-4 h-4 text-[var(--gold-mid)] flex-shrink-0" />
                  <span className="text-white/75 text-[10px] md:text-xs font-medium leading-tight">{s.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* CTA doré — under the instrument */}
        <div className="text-center mt-8 md:mt-10">
          <Link
            href="/sky-view"
            className="group/btn inline-flex items-center gap-2.5 bg-gradient-to-r from-[var(--gold-start)] to-[var(--gold-end)] text-black font-bold text-sm md:text-base px-8 py-4 rounded-full shadow-[0_10px_50px_-10px_rgba(251,191,36,0.7)] hover:scale-[1.04] transition-transform"
          >
            <Telescope className="w-4.5 h-4.5" />
            {tr("ادخل السماء الكاملة", "Enter the full sky", "Entrer dans le ciel complet")}
            <ArrowRight className={`w-4 h-4 group-hover/btn:translate-x-1 transition-transform ${isAr ? "rotate-180" : ""}`} />
          </Link>
        </div>

      </div>
    </section>
  );
}

export default function Home() {
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  // Disable parallax transforms on mobile — saves scroll-linked layout recalculations
  const isMobileRef = useRef(typeof window !== 'undefined' && window.innerWidth < 768);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.7], [1, isMobileRef.current ? 1 : 0.15]);
  const heroScale = useTransform(scrollYProgress, [0, 0.7], [1, isMobileRef.current ? 1 : 0.92]);
  const heroY = useTransform(scrollYProgress, [0, 0.7], [0, isMobileRef.current ? 0 : 80]);
  const { t, lang, formatPrice, dir } = useI18n();
  const isAr = lang === "ar";
  const tr = (ar: string, en: string, f: string) => (isAr ? ar : lang === "fr" ? f : en);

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
            src="/media/hero-cover-2026.png"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover"
            loading="eager"
            fetchPriority="high"
          />
          {/* Minimal gradient only at bottom for text readability */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#020108] via-[#020108]/60 to-transparent" />
        </div>

        {/* Star particles — lightweight CSS animation, hidden on mobile for perf */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden hidden md:block">
          {[...Array(12)].map((_, i) => (
            <div
              key={i}
              className="absolute rounded-full bg-white animate-pulse"
              style={{
                width: i % 5 === 0 ? 2 : 1,
                height: i % 5 === 0 ? 2 : 1,
                left: `${(i * 37 + 11) % 100}%`,
                top: `${(i * 53 + 7) % 100}%`,
                opacity: 0.2 + (i % 5) * 0.1,
                animationDuration: `${4 + (i % 5)}s`,
                animationDelay: `${(i * 0.3) % 5}s`,
              }}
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
            <Link href="/#packages"
              className="group relative overflow-hidden inline-flex items-center gap-2 px-8 sm:px-10 min-h-[56px] py-3.5 sm:py-4 rounded-full font-bold text-[#060B18] text-[15px] sm:text-base shadow-lg transition-all duration-300 hover:scale-[1.04] focus:outline-none focus:ring-2 focus:ring-[#EFBF04]/70"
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
              className="group inline-flex items-center gap-2 text-[12px] sm:text-[13px] text-white/70 hover:text-[var(--gold-mid)] transition-colors px-3 py-1.5 rounded-full border border-white/10 hover:border-[var(--gold-mid)]/40 bg-white/[0.04]"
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
      <section className="relative z-10 py-5 sm:py-5 border-y border-white/[0.06]">
        <div className="max-w-6xl mx-auto px-5">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { icon: Truck, title: t("trust.codTitle"), desc: t("trust.codDesc"), color: "text-emerald-400" },
              { icon: Timer, title: t("trust.deliveryTitle"), desc: t("trust.deliveryDesc"), color: "text-blue-400" },
              { icon: ShieldCheck, title: t("trust.guaranteeTitle"), desc: t("trust.guaranteeDesc"), color: "text-[var(--gold-mid)]" },
              { icon: Phone, title: t("trust.supportTitle"), desc: t("trust.supportDesc"), color: "text-purple-400" },
            ].map((item) => (
              <div key={item.title} className="flex gap-3 items-start p-2">
                <item.icon className={`w-7 h-7 sm:w-7 sm:h-7 ${item.color} flex-shrink-0 mt-0.5`} />
                <div className="min-w-0">
                  <div className="font-semibold text-white text-[13px] sm:text-sm leading-tight">{item.title}</div>
                  <div className="text-gray-400 text-[11px] sm:text-[11px] leading-snug mt-0.5 line-clamp-2">{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════ IMMERSIVE SKY — the universe is the story ═══════════ */}
      <ImmersiveSky isAr={isAr} lang={lang} />



      {/* ═══════════ HERO IMAGE — Designer Showcase ═══════════ */}
      <section className="relative z-10 w-full overflow-hidden" style={{ background: "#020108" }}>
        {/* Full-width clickable hero image */}
        <Link href="/#packages" className="relative block w-full">
          <Image
            src="/images/designer-hero.png"
            alt="Bien plus qu'une étoile — StarNomina, une expérience qui traverse le temps"
            width={1920}
            height={1080}
            className="w-full h-auto object-cover"
            sizes="100vw"
            loading="lazy"
          />
          {/* Clickable button overlay — positioned over the "Créer mon expérience" button in the image */}
          <span className="absolute bottom-[8%] left-[4%] md:bottom-[10%] md:left-[5%] bg-transparent w-[240px] h-[52px] md:w-[280px] md:h-[58px] rounded-lg cursor-pointer" aria-label="Créer mon expérience" />
        </Link>
      </section>

      {/* ═══════════ PACKAGE VIDEOS — Premium Cinematic Showcase ═══════════ */}
      <section className="relative z-10 py-14 md:py-20 overflow-hidden" style={{ background: "#020108" }}>
        <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(ellipse at 50% 30%, rgba(201,168,76,0.05) 0%, transparent 60%)" }} />
        <div className="max-w-6xl mx-auto px-4 relative z-10">
          {/* Section header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="text-center mb-10 md:mb-14"
          >
            <p className="text-[#c9a84c] text-[10px] md:text-xs font-bold tracking-[0.4em] uppercase mb-3">NOS PACKAGES</p>
            <h2 className="font-playfair text-2xl md:text-4xl lg:text-5xl font-bold text-white mb-3 leading-[1.1]">
              Découvrez nos{" "}
              <span style={{ background: "linear-gradient(135deg, #c9a84c, #f59e0b)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                expériences
              </span>
            </h2>
            <p className="text-gray-400 text-sm md:text-base max-w-lg mx-auto">
              Chaque package est conçu pour créer un souvenir éternel.
            </p>
          </motion.div>

          {/* Videos grid — cinematic 2-col layout */}
          <div className="grid md:grid-cols-2 gap-6 md:gap-8">
            {/* Video 1 — Premium Package */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
              className="relative group"
            >
              <div className="absolute -inset-1 bg-gradient-to-b from-[#c9a84c]/20 to-transparent rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <div className="relative rounded-2xl overflow-hidden border border-white/[0.08] group-hover:border-[#c9a84c]/30 transition-colors">
                <LazyVideo src="/videos/package-premium.mp4" poster="/images/designer-hero.png" />
                {/* Gold accent bar */}
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-[#c9a84c] to-[#f59e0b]" />
              </div>
              <div className="mt-4 text-center">
                <h3 className="text-white font-semibold text-base md:text-lg">Package Premium</h3>
                <p className="text-gray-500 text-xs mt-1">L&apos;expérience ultime, pour les moments qui comptent.</p>
              </div>
            </motion.div>

            {/* Video 2 — Standard Package */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: 0.15 }}
              className="relative group"
            >
              <div className="absolute -inset-1 bg-gradient-to-b from-[#c9a84c]/20 to-transparent rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <div className="relative rounded-2xl overflow-hidden border border-white/[0.08] group-hover:border-[#c9a84c]/30 transition-colors">
                <LazyVideo src="/videos/package-standard.mp4" poster="/images/designer-hero.png" />
                {/* Gold accent bar */}
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-[#c9a84c] to-[#f59e0b]" />
              </div>
              <div className="mt-4 text-center">
                <h3 className="text-white font-semibold text-base md:text-lg">Package Classique</h3>
                <p className="text-gray-500 text-xs mt-1">Un cadeau inoubliable, accessible et élégant.</p>
              </div>
            </motion.div>
          </div>

          {/* CTA */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="text-center mt-10"
          >
            <Link href="/#packages"
              className="group inline-flex items-center gap-2.5 bg-gradient-to-r from-[#c9a84c] to-[#f59e0b] text-black font-bold px-8 min-h-[56px] py-4 rounded-full hover:shadow-[0_0_50px_rgba(201,168,76,0.4)] transition-all text-sm">
              Choisir mon package <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </motion.div>
        </div>
      </section>



      
      {/* ═══════════ PACKAGES — Image Showcase ═══════════ */}
      <section id="packages" className="py-10 md:py-14 px-4 relative z-10 bg-[#020108]">
        <div className="max-w-6xl mx-auto">
          <p className="text-center text-[var(--gold-mid)] text-xs font-semibold tracking-widest uppercase mb-2">{t("pkg.label")}</p>
          <h2 className={`text-center ${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-2xl md:text-3xl font-bold mb-6`}>{t("pkg.title")}</h2>

          {/* Clickable image showcase — hidden on mobile */}
          <div className="relative w-full hidden md:block" style={{ aspectRatio: "1528 / 773" }}>
            <Image
              src="/images/packages-showcase.png"
              alt="Nos forfaits — Étoile Unique, Constellation, Binaire et Star Capsule"
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 1200px"
              loading="lazy"
            />

            {/* Clickable overlay zones — precisely mapped to card borders */}
            {/* Étoile Unique */}
            <Link
              href="/order?package=standard"
              className="absolute rounded-lg transition-all duration-300 hover:bg-white/[0.05] hover:shadow-[0_0_25px_rgba(201,168,76,0.2)] focus:outline-none focus:ring-2 focus:ring-yellow-400/40"
              style={{ left: "2.5%", top: "2.8%", width: "21.3%", height: "61.5%" }}
              aria-label="Étoile Unique — À partir de 68 TND"
            />
            {/* Étoile Constellation */}
            <Link
              href="/order?package=constellation"
              className="absolute rounded-lg transition-all duration-300 hover:bg-white/[0.05] hover:shadow-[0_0_25px_rgba(201,168,76,0.2)] focus:outline-none focus:ring-2 focus:ring-yellow-400/40"
              style={{ left: "25.2%", top: "2.8%", width: "22%", height: "61.5%" }}
              aria-label="Étoile Constellation — À partir de 79 TND"
            />
            {/* Étoile Binaire */}
            <Link
              href="/order?package=binary"
              className="absolute rounded-lg transition-all duration-300 hover:bg-white/[0.05] hover:shadow-[0_0_25px_rgba(201,168,76,0.2)] focus:outline-none focus:ring-2 focus:ring-yellow-400/40"
              style={{ left: "48.3%", top: "2.8%", width: "21.6%", height: "61.5%" }}
              aria-label="Étoile Binaire — À partir de 89 TND"
            />
            {/* Star Capsule */}
            <Link
              href="/capsule/create"
              className="absolute rounded-lg transition-all duration-300 hover:bg-white/[0.05] hover:shadow-[0_0_25px_rgba(201,168,76,0.2)] focus:outline-none focus:ring-2 focus:ring-yellow-400/40"
              style={{ left: "71%", top: "1.5%", width: "26.8%", height: "63%" }}
              aria-label="Star Capsule — À partir de 19 TND"
            />
            {/* Combo banner — Étoile + Capsule Temporelle */}
            <Link
              href="/order?package=constellation&capsule=true"
              className="absolute rounded-lg transition-all duration-300 hover:bg-white/[0.05] hover:shadow-[0_0_25px_rgba(201,168,76,0.2)] focus:outline-none focus:ring-2 focus:ring-yellow-400/40"
              style={{ left: "2.5%", top: "67%", width: "95.5%", height: "27.5%" }}
              aria-label="Étoile + Capsule Temporelle — À partir de 109 TND"
            />
          </div>

          {/* Mobile fallback: premium cards matching the design */}
          <div className="flex flex-col gap-3 mt-0 md:hidden">
            {/* Top 3 star packages */}
            {([
              { id: "standard", name: "Étoile Unique", desc: "Nommez une étoile unique et immortalisez une personne qui compte pour vous.", price: "68", href: "/order?package=standard", badge: null },
              { id: "constellation", name: "Étoile Constellation", desc: "Une constellation pour représenter un lien unique, une famille, ou un moment inoubliable.", price: "79", href: "/order?package=constellation", badge: "LE PLUS OFFERT" },
              { id: "binary", name: "Étoile Binaire", desc: "Deux étoiles liées pour symboliser un amour éternel, un duo inséparable.", price: "89", href: "/order?package=binary", badge: null },
            ] as const).map((pkg) => (
              <Link key={pkg.id} href={pkg.href}
                className="relative flex items-center gap-4 p-4 rounded-2xl border border-white/[0.08] hover:border-[#c9a84c]/40 transition-all group"
                style={{ background: "rgba(255,255,255,0.03)" }}>
                {pkg.badge && (
                  <span className="absolute -top-2.5 left-4 px-2.5 py-0.5 bg-[#c9a84c] text-black text-[9px] font-bold rounded-full tracking-wide">
                    {pkg.badge}
                  </span>
                )}
                <div className="relative w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 border border-white/[0.06]">
                  <Image src={`/images/packages/${pkg.id}.png`} alt={pkg.name} fill className="object-cover" sizes="80px" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-white font-bold text-sm">{pkg.name}</h3>
                  <p className="text-gray-500 text-[11px] leading-tight mt-0.5 line-clamp-2">{pkg.desc}</p>
                  <div className="flex items-center justify-between mt-2">
                    <div>
                      <span className="text-[10px] text-gray-600">À partir de</span>
                      <span className="ml-1.5 text-[#c9a84c] font-bold text-base">{pkg.price} <span className="text-xs">TND</span></span>
                    </div>
                    <span className="text-[#c9a84c] text-xs font-semibold group-hover:translate-x-0.5 transition-transform">
                      Choisir →
                    </span>
                  </div>
                </div>
              </Link>
            ))}

            {/* Star Capsule card */}
            <Link href="/capsule/create"
              className="relative flex items-center gap-4 p-4 rounded-2xl border border-[#c9a84c]/30 hover:border-[#c9a84c]/50 transition-all group"
              style={{ background: "linear-gradient(135deg, rgba(201,168,76,0.06) 0%, rgba(120,40,200,0.04) 100%)" }}>
              <span className="absolute -top-2.5 right-4 px-2.5 py-0.5 bg-[#c9a84c] text-black text-[9px] font-bold rounded-full tracking-wide">
                NOUVEAU
              </span>
              <div className="relative w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 border border-[#c9a84c]/20">
                <Image src="/images/packages/capsule.png" alt="Star Capsule" fill className="object-cover" sizes="80px"
                  onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#1a0a30] to-[#060210]">
                  <Package className="w-8 h-8 text-[#c9a84c]" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-white font-bold text-sm">Star Capsule</h3>
                <p className="text-gray-500 text-[11px] leading-tight mt-0.5 line-clamp-2">Conservez vos photos, vidéos, messages vocaux et lettres. Ouverture programmée dans le futur.</p>
                <div className="flex items-center justify-between mt-2">
                  <div>
                    <span className="text-[10px] text-gray-600">À partir de</span>
                    <span className="ml-1.5 text-[#c9a84c] font-bold text-base">19 <span className="text-xs">TND</span></span>
                  </div>
                  <span className="text-[#c9a84c] text-xs font-semibold group-hover:translate-x-0.5 transition-transform">
                    Ajouter →
                  </span>
                </div>
              </div>
            </Link>

            {/* Combo banner */}
            <Link href="/order?package=constellation&capsule=true"
              className="relative rounded-2xl border border-[#c9a84c]/40 p-4 transition-all hover:border-[#c9a84c]/60 group overflow-hidden"
              style={{ background: "linear-gradient(135deg, rgba(201,168,76,0.08) 0%, rgba(10,5,20,0.9) 100%)" }}>
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[#c9a84c] text-[9px] font-bold tracking-[0.15em] uppercase">L&apos;EXPÉRIENCE COMPLÈTE</span>
                  <h3 className="text-white font-bold text-base mt-1">Étoile + Capsule Temporelle</h3>
                  <p className="text-gray-500 text-[11px] mt-1">Le cadeau le plus mémorable. Immortalisez aujourd&apos;hui, revivez demain.</p>
                </div>
                <div className="text-right flex-shrink-0 ml-4">
                  <span className="text-[10px] text-gray-600">À partir de</span>
                  <div className="text-[#c9a84c] font-bold text-xl">109 <span className="text-xs">TND</span></div>
                </div>
              </div>
              <div className="flex items-center gap-3 mt-3 flex-wrap">
                {["Étoile nommée", "Certificat 4K", "Carte du ciel", "Capsule"].map(f => (
                  <span key={f} className="text-gray-500 text-[10px] flex items-center gap-1">
                    <span className="w-1 h-1 rounded-full bg-[#c9a84c]" />{f}
                  </span>
                ))}
              </div>
              <span className="absolute top-3 right-3 px-2 py-0.5 bg-[#c9a84c] text-black text-[8px] font-bold rounded-full">RECOMMANDÉ</span>
            </Link>

            {/* Trust badges */}
            <div className="flex items-center justify-center gap-4 mt-2 flex-wrap">
              <span className="text-gray-600 text-[10px] flex items-center gap-1"><ShieldCheck className="w-3 h-3 text-emerald-500" /> {tr("الخلاص عند التوصيل", "Pay on delivery", "Paiement à la livraison")}</span>
              <span className="text-gray-600 text-[10px] flex items-center gap-1"><Truck className="w-3 h-3 text-gray-500" /> {tr("توصيل 48 ساعة في تونس", "48h delivery in Tunisia", "Livraison 48h en Tunisie")}</span>
              <span className="text-gray-600 text-[10px] flex items-center gap-1"><Wallet className="w-3 h-3 text-gray-500" /> {tr("PDF في 20 دقيقة", "PDF in 20 min", "PDF en 20 min")}</span>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════ STAR CAPSULE — DJI-STYLE PREMIUM HERO CAROUSEL ═══════════ */}
      {(() => {
        const slides = [
          {
            tag: "✦ Nouveau",
            title: "La Capsule",
            titleAccent: "Temporelle",
            subtitle: "Même concept. Une nouvelle ère.",
            image: "/images/capsule-catalog.png",
            cta1: { label: "Découvrir", href: "/capsule" },
            cta2: { label: "Créer ma capsule", href: "/capsule/create" },
          },
          {
            tag: "Hier vs Aujourd'hui",
            title: "Star Capsule",
            titleAccent: "Réinventée",
            subtitle: "Plus qu'un souvenir. Une expérience.",
            image: "/capsule-comparison.png",
            cta1: { label: "Découvrir", href: "/capsule" },
            cta2: { label: "Créer ma capsule", href: "/capsule/create" },
          },
        ];
        return <CapsuleHeroCarousel slides={slides} />;
      })()}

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

        {/* Full-bleed image — desktop */}
        <div className="relative w-full mx-auto max-w-[1400px] px-4 hidden md:block">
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

        {/* Mobile: two stacked slices — fully visible, no horizontal scroll */}
        <div className="md:hidden px-4 space-y-4">
          <Image
            src="/coffret-mobile-1.jpg"
            alt="L'expérience StarNomina — Coffret, capsule, certificat et carte du ciel"
            width={916}
            height={699}
            className="w-full h-auto rounded-2xl"
            sizes="100vw"
          />
          <Image
            src="/coffret-mobile-2.jpg"
            alt="Contenu du coffret StarNomina — Certificat 4K, Carte du ciel, Application, Coffret premium, Capsule temporelle"
            width={598}
            height={727}
            className="w-full h-auto rounded-2xl"
            sizes="100vw"
          />
        </div>

        {/* Bottom CTA */}
        <div className="relative z-10 pb-16 pt-8 px-5">
          <div className="max-w-5xl mx-auto">
            {/* CTAs — full-width on mobile for 56px touch targets */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-3"
            >
              <Link href="/#packages"
                className="group flex items-center justify-center gap-2.5 bg-gradient-to-r from-[#c9a84c] to-[#f59e0b] text-black font-bold w-full sm:w-auto px-8 min-h-[56px] py-4 rounded-full hover:shadow-[0_0_50px_rgba(201,168,76,0.4)] transition-all text-sm">
                Nommer une Étoile <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link href="/capsule"
                className="flex items-center justify-center gap-2 border border-white/15 text-white font-semibold w-full sm:w-auto px-8 min-h-[56px] py-4 rounded-full hover:border-[#c9a84c]/40 hover:bg-white/[0.03] transition-all text-sm">
                Découvrir le coffret
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ═══════════ APP SECTION — Mobile App Showcase Visual ═══════════ */}
      <section className="py-10 md:py-14 px-4 relative z-10 overflow-hidden" style={{ background: "#020108" }}>
        <div className="max-w-6xl mx-auto relative z-10">
          {/* Text header — desktop only (mobile part-1 image carries its own header) */}
          <div className="text-center mb-8 hidden md:block">
            <p className="text-[#c9a84c] text-[10px] md:text-xs font-bold tracking-[0.4em] uppercase mb-3">{t("app.label")}</p>
            <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-2xl md:text-4xl lg:text-5xl font-bold text-white mb-3 leading-[1.1]`}>
              {t("app.title1")}{" "}
              <span className="text-gold">{t("app.title2")}</span>
            </h2>
          </div>

          {/* Desktop: Clickable image with precisely mapped overlay zones */}
          <div className="relative w-full hidden md:block" style={{ aspectRatio: "1528 / 880" }}>
            <Image
              src="/images/app-mobile-showcase.png"
              alt="Application StarNomina — Voyez votre étoile dans le vrai ciel avec la réalité augmentée"
              fill
              className="object-contain object-center"
              sizes="(max-width: 768px) 100vw, 1200px"
            />

            {/* Clickable overlay zones — precisely mapped to image elements */}
            {/* Phone / App — center smartphone */}
            <Link
              href="/sky-view"
              className="absolute rounded-2xl transition-all duration-300 hover:bg-white/[0.04] hover:shadow-[0_0_40px_rgba(201,168,76,0.2)] focus:outline-none focus:ring-2 focus:ring-yellow-400/40"
              style={{ left: "36%", top: "2%", width: "30%", height: "88%" }}
              aria-label="Application Sky View — Retrouvez votre étoile en réalité augmentée"
            />
            {/* Star Capsule — glass dome right */}
            <Link
              href="/capsule"
              className="absolute rounded-2xl transition-all duration-300 hover:bg-white/[0.04] hover:shadow-[0_0_40px_rgba(201,168,76,0.2)] focus:outline-none focus:ring-2 focus:ring-yellow-400/40"
              style={{ left: "69%", top: "15%", width: "29%", height: "70%" }}
              aria-label="Star Capsule — Préservez vos souvenirs dans le temps"
            />
            {/* CTA — Être prévenu du lancement */}
            <Link
              href="/mobile"
              className="absolute rounded-xl transition-all duration-300 hover:bg-white/[0.06] hover:shadow-[0_0_30px_rgba(201,168,76,0.35)] focus:outline-none focus:ring-2 focus:ring-yellow-400/40"
              style={{ left: "3%", top: "72%", width: "22%", height: "8%" }}
              aria-label="Être prévenu du lancement de l'application"
            />
            {/* Feature icons row — Réalité Augmentée, Position, Repérage, Ciel 3D */}
            <Link
              href="/sky-view"
              className="absolute rounded-xl transition-all duration-300 hover:bg-white/[0.04] hover:shadow-[0_0_30px_rgba(201,168,76,0.15)] focus:outline-none focus:ring-2 focus:ring-yellow-400/40"
              style={{ left: "3%", top: "49%", width: "33%", height: "22%" }}
              aria-label="Fonctionnalités — Réalité augmentée, position précise, repérage instantané, ciel 3D interactif"
            />
            {/* Stats bar — bottom */}
            <div
              className="absolute rounded-lg"
              style={{ left: "25%", top: "91%", width: "73%", height: "8%" }}
            />
          </div>

          {/* Mobile: two stacked slices adapted to the mobile experience */}
          <div className="md:hidden space-y-4">
            <Image
              src="/images/app-mobile-part1.png"
              alt="Application StarNomina — Voyez votre étoile dans le vrai ciel avec la réalité augmentée"
              width={557}
              height={827}
              className="w-full h-auto rounded-2xl"
              sizes="100vw"
            />
            <Link href="/mobile" aria-label="Découvrir l'application StarNomina" className="block group">
              <Image
                src="/images/app-mobile-part2.png"
                alt="Smartphone StarNomina — retrouvez votre étoile en réalité augmentée et votre Star Capsule"
                width={940}
                height={878}
                className="w-full h-auto rounded-2xl transition-transform group-active:scale-[0.99]"
                sizes="100vw"
              />
            </Link>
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

          {/* Experience showcase image — clickable zones (desktop) */}
          <div className="relative w-full hidden md:block" style={{ aspectRatio: "1400 / 280" }}>
            <Image
              src="/images/experience-showcase.png"
              alt="Votre Expérience Complète — Étoile nommée, Carte du ciel, Capsule temporelle, Coffret premium, Application mobile"
              fill
              className="object-cover rounded-2xl"
              sizes="(max-width: 768px) 100vw, 1100px"
            />

            {/* Clickable overlay zones — mapped to each card */}
            {/* Étoile Nommée */}
            <Link
              href="/order?package=standard"
              className="absolute rounded-xl transition-all duration-300 hover:bg-white/[0.06] hover:shadow-[0_0_30px_rgba(201,168,76,0.25)] focus:outline-none focus:ring-2 focus:ring-yellow-400/40"
              style={{ left: "1%", top: "8%", width: "18.5%", height: "88%" }}
              aria-label="Étoile Nommée — Un enregistrement officiel de votre étoile"
            />
            {/* Carte du Ciel */}
            <Link
              href="/order?package=constellation"
              className="absolute rounded-xl transition-all duration-300 hover:bg-white/[0.06] hover:shadow-[0_0_30px_rgba(201,168,76,0.25)] focus:outline-none focus:ring-2 focus:ring-yellow-400/40"
              style={{ left: "20.5%", top: "8%", width: "18.5%", height: "88%" }}
              aria-label="Carte du Ciel — La reproduction du ciel à votre date"
            />
            {/* Capsule Temporelle */}
            <Link
              href="/capsule/create"
              className="absolute rounded-xl transition-all duration-300 hover:bg-white/[0.06] hover:shadow-[0_0_30px_rgba(201,168,76,0.25)] focus:outline-none focus:ring-2 focus:ring-yellow-400/40"
              style={{ left: "40%", top: "8%", width: "20%", height: "88%" }}
              aria-label="Capsule Temporelle — Conservez vos souvenirs pour le futur"
            />
            {/* Coffret Premium */}
            <Link
              href="/order?package=binary"
              className="absolute rounded-xl transition-all duration-300 hover:bg-white/[0.06] hover:shadow-[0_0_30px_rgba(201,168,76,0.25)] focus:outline-none focus:ring-2 focus:ring-yellow-400/40"
              style={{ left: "61%", top: "8%", width: "18.5%", height: "88%" }}
              aria-label="Coffret Premium — Un coffret élégant, prêt à offrir"
            />
            {/* Application Mobile */}
            <Link
              href="/mobile"
              className="absolute rounded-xl transition-all duration-300 hover:bg-white/[0.06] hover:shadow-[0_0_30px_rgba(201,168,76,0.25)] focus:outline-none focus:ring-2 focus:ring-yellow-400/40"
              style={{ left: "80.5%", top: "8%", width: "18.5%", height: "88%" }}
              aria-label="Application Mobile — Retrouvez votre étoile et votre capsule partout"
            />
          </div>

          {/* Mobile: Same visual, horizontally scrollable for immersive experience */}
          <div className="md:hidden overflow-x-auto overflow-y-hidden -mx-4 px-0 scrollbar-hide">
            <div className="relative min-w-[800px] w-[800px] h-auto">
              <Image
                src="/images/experience-showcase.png"
                alt="Votre Expérience Complète — Étoile nommée, Carte du ciel, Capsule temporelle, Coffret premium, Application mobile"
                width={1400}
                height={280}
                className="w-full h-auto"
                sizes="800px"
              />
            </div>
          </div>
          <p className="text-center text-gray-600 text-[10px] mt-2 md:hidden">← Glissez pour explorer →</p>

          <p className="text-center text-gray-500 text-[11px] mt-5 tracking-wide">{t("social.local")}</p>
        </div>
      </section>

      {/* ═══════════ REVIEWS — Marquee catalog style ═══════════ */}
      <section className="py-14 md:py-16 relative z-10 overflow-hidden">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-8">
            <p className="text-[var(--gold-mid)] text-xs font-semibold tracking-widest uppercase mb-2">{t("reviews.label")}</p>
            <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-2xl md:text-3xl font-bold mb-2`}>
              {t("reviews.title")}
            </h2>
            <p className="text-gray-500 text-sm max-w-lg mx-auto">{t("reviews.subtitle")}</p>
          </div>
        </div>

        {/* Infinite marquee — same style as ProductShowcase gallery */}
        <div className="relative overflow-hidden">
          <style>{`
            @keyframes reviews-scroll {
              0% { transform: translateX(0); }
              100% { transform: translateX(-33.333%); }
            }
            .reviews-track {
              display: flex;
              animation: reviews-scroll 25s linear infinite;
              width: fit-content;
              will-change: transform;
            }
            .reviews-track:hover {
              animation-play-state: paused;
            }
            @media (prefers-reduced-motion: reduce) {
              .reviews-track { animation: none; }
            }
          `}</style>
          <div className="reviews-track">
            {[...REVIEW_KEYS, ...REVIEW_KEYS, ...REVIEW_KEYS].map((r, i) => (
              <div key={i} className="px-2 md:px-3 flex-shrink-0" style={{ width: "min(85vw, 340px)" }}>
                <div className="relative bg-gradient-to-b from-white/[0.06] to-white/[0.02] rounded-2xl p-4 border border-white/[0.08] group h-full">
                  {/* Stars */}
                  <div className="flex gap-0.5 mb-3">
                    {[...Array(r.rating)].map((_, s) => (
                      <Star key={s} className="w-3.5 h-3.5 text-[#c9a84c] fill-[#c9a84c]" />
                    ))}
                  </div>
                  {/* Quote */}
                  <p className="text-white/90 text-sm leading-relaxed mb-4 line-clamp-4">&ldquo;{t(`rev.${r.key}.content`)}&rdquo;</p>
                  {/* Author */}
                  <div className="flex items-center gap-3 mt-auto">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#c9a84c]/30 to-purple-500/20 border border-white/10 flex items-center justify-center">
                      <span className="text-white text-xs font-bold">{r.name.charAt(0)}</span>
                    </div>
                    <div>
                      <div className="text-white font-semibold text-xs">{r.name}</div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[#c9a84c] text-[10px]">{t(`rev.${r.key}.occasion`)}</span>
                        <span className="text-emerald-400 text-[9px]">✓ {t("rev.verified")}</span>
                      </div>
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
