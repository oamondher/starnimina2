"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { motion, useScroll, useTransform } from "framer-motion";
import { useRef, useState, useEffect, useCallback } from "react";
import { Play, Instagram, Star, Package, ShieldCheck, Check,
  ArrowRight, ChevronDown, ChevronLeft, ChevronRight,
  Truck, Wallet, Gift, Baby,
  MousePointerClick, Telescope, Sparkles, Orbit,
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
import PackageCard from "@/components/PackageCard";
import PromoBanner from "@/components/PromoBanner";
import HeroStory from "@/components/HeroStory";
import StarTeaser from "@/components/home/StarTeaser";
import { useI18n } from "@/lib/i18n";
import { useVoiceGuide } from "@/components/voice/VoiceGuide";

/* ─── DJI-Style Premium Hero Carousel ─── */
interface CarouselSlide {
  tag: string; title: string; titleAccent: string; subtitle: string;
  image: string; cta1: { label: string; href: string }; cta2: { label: string; href: string };
}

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
      {/* Text ABOVE the image on every screen: the slides carry baked-in text,
          so the image is never cropped (object-cover cut it on desktop). */}
      <div className="flex flex-col md:pt-6 md:pb-4">
        {/* Text + CTAs block */}
        <div className="flex flex-col items-center text-center pt-10 pb-6 px-5">
          <motion.div
            key={`text-mob-${current}`}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          >
            <p className="text-[#c9a84c]/80 text-[11px] md:text-xs font-medium tracking-[0.35em] uppercase mb-3">
              {slide.tag}
            </p>
            <h2 className="font-playfair text-[28px] sm:text-4xl md:text-6xl font-bold text-white leading-[1.08] mb-2">
              {slide.title}{" "}
              <span style={{ background: "linear-gradient(135deg, #c9a84c, #f59e0b)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                {slide.titleAccent}
              </span>
            </h2>
            <p className="text-white/50 text-[13px] md:text-lg mt-1 tracking-wide max-w-xs md:max-w-xl mx-auto">
              {slide.subtitle}
            </p>
          </motion.div>

          {/* Golden CTAs — stacked, matching site style */}
          <motion.div
            key={`cta-mob-${current}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="flex flex-col md:flex-row md:justify-center items-center gap-3 mt-6 w-full px-2"
          >
            <Link href={slide.cta1.href}
              className="group flex items-center justify-center gap-2 bg-gradient-to-r from-[#c9a84c] to-[#f59e0b] text-black font-bold w-full md:w-auto md:px-8 min-h-[56px] md:min-h-0 py-3.5 rounded-full shadow-[0_4px_30px_rgba(201,168,76,0.4)] hover:shadow-[0_4px_50px_rgba(201,168,76,0.6)] transition-all text-sm">
              {slide.cta1.label} <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
            <Link href={slide.cta2.href}
              className="group flex items-center justify-center gap-2 border border-white/20 text-white font-semibold w-full md:w-auto md:px-8 min-h-[52px] md:min-h-0 py-3 md:py-3.5 rounded-full hover:border-[#c9a84c]/40 hover:bg-white/[0.04] transition-all text-sm">
              {slide.cta2.label} <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </motion.div>
        </div>

        {/* Image block — fixed 3:2 frame, image contained (never cropped, no layout jump) */}
        <div className="relative w-full md:max-w-6xl md:mx-auto md:rounded-2xl overflow-hidden" style={{ aspectRatio: "3 / 2" }}>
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
              className="object-contain object-center"
              sizes="(max-width: 768px) 100vw, 1152px"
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
        <div className="px-6 pt-4 pb-6 w-full md:max-w-6xl md:mx-auto">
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

    </section>
  );
}

/* ─── Mobile sticky CTA: visible after the hero, hidden while the packages are on screen ─── */
function MobileStickyCta({ label, priceLabel }: { label: string; priceLabel: string }) {
  const [show, setShow] = useState(false);
  const [packagesInView, setPackagesInView] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > window.innerHeight * 0.8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const el = document.getElementById("packages");
    const io = el ? new IntersectionObserver(([e]) => setPackagesInView(e.isIntersecting), { threshold: 0.05 }) : null;
    if (el && io) io.observe(el);
    return () => { window.removeEventListener("scroll", onScroll); io?.disconnect(); };
  }, []);
  const visible = show && !packagesInView;
  return (
    <div className={`md:hidden fixed inset-x-0 bottom-0 z-[55] px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 transition-all duration-500 ${visible ? "translate-y-0 opacity-100" : "translate-y-full opacity-0 pointer-events-none"}`}
      style={{ background: "linear-gradient(0deg, rgba(2,1,8,0.96) 60%, rgba(2,1,8,0))" }}>
      <Link href="/#packages"
        className="flex items-center justify-between gap-3 w-full min-h-[52px] px-5 rounded-full bg-gradient-to-r from-[#c9a84c] to-[#f59e0b] text-black font-bold text-[15px] shadow-[0_4px_30px_rgba(201,168,76,0.35)]">
        <span className="flex items-center gap-2"><Star className="w-4 h-4 fill-black" /> {label}</span>
        <span className="text-[12px] font-semibold opacity-80">{priceLabel}</span>
      </Link>
    </div>
  );
}

/* ─── Immersive Sky: the living universe becomes the story ─── */
function ImmersiveSky({ isAr, lang }: { isAr: boolean; lang: string }) {
  const fr = lang === "fr";
  const tr = (ar: string, en: string, f: string) => (isAr ? ar : fr ? f : en);
  const { say } = useVoiceGuide();
  const sectionRef = useRef<HTMLElement>(null);
  const [skyMode, setSkyMode] = useState<"ssr" | "mobile" | "desktop">("ssr");
  useEffect(() => {
    setSkyMode(window.innerWidth < 768 || /Mobi|Android/i.test(navigator.userAgent) ? "mobile" : "desktop");
  }, []);
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { say("sky_hint", { once: true }); io.disconnect(); }
    }, { threshold: 0.45 });
    io.observe(el);
    return () => io.disconnect();
  }, [say]);

  return (
    <section ref={sectionRef} className="relative z-10 overflow-hidden py-14 md:py-20">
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

            {/* The living sky — CSS fallback on mobile, full WebGL on desktop */}
            <div className="relative h-[58vh] min-h-[400px] md:h-[66vh] md:min-h-[540px] bg-[#060612]">
              {skyMode === "mobile" && (
                <div className="absolute inset-0" style={{
                  background: "radial-gradient(circle at 50% 40%, #1a2050, #0a0d22 65%, #04050f)",
                  backgroundImage: "radial-gradient(1px 1px at 10% 15%, rgba(255,255,255,0.9), transparent), radial-gradient(1px 1px at 25% 45%, rgba(255,255,255,0.7), transparent), radial-gradient(1px 1px at 40% 20%, rgba(255,255,255,0.8), transparent), radial-gradient(1px 1px at 55% 65%, rgba(255,255,255,0.6), transparent), radial-gradient(1px 1px at 70% 35%, rgba(255,255,255,0.7), transparent), radial-gradient(1px 1px at 85% 55%, rgba(255,255,255,0.5), transparent), radial-gradient(1px 1px at 15% 75%, rgba(255,255,255,0.6), transparent), radial-gradient(1px 1px at 60% 85%, rgba(255,255,255,0.4), transparent), radial-gradient(1px 1px at 90% 10%, rgba(255,255,255,0.7), transparent), radial-gradient(1px 1px at 35% 90%, rgba(255,255,255,0.5), transparent), radial-gradient(circle at 50% 40%, #1a2050, #0a0d22 65%, #04050f)",
                }} />
              )}
              {skyMode === "desktop" && (
                <SkyViewer className="w-full h-full" showControls={false} defaultPanelOpen={false} showMilkyWay={false} showConstellationArt={false} />
              )}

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
  // Occasion picked in the homepage bar, carried into the order flow
  const [occasion, setOccasion] = useState<string | null>(null);
  const { say } = useVoiceGuide();
  useEffect(() => { say("welcome", { once: true }); }, [say]);
  const occ = occasion ? `&occasion=${occasion}` : "";

  return (
    <div className="relative min-h-screen overflow-x-hidden vignette" dir={dir}>
      <StarField />
      <Navbar />

      {/* ═══════════ HERO — opening film: the story of the gift ═══════════ */}
      <section
        ref={heroRef}
        className="relative z-10 lg:min-h-[92vh] overflow-hidden flex flex-col items-start lg:justify-end text-left bg-[#020108]"
      >
        {/* ── Story video: stacked on mobile, full-bleed behind the text from md ── */}
        <HeroStory lang={lang} />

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
          className="relative z-10 max-w-3xl lg:max-w-[50%] xl:max-w-2xl px-6 sm:px-10 lg:px-16 -mt-2 pt-2 lg:mt-0 lg:pt-28 pb-12 lg:pb-24"
        >
          {/* Eyebrow: star, gold hairlines, spaced caps */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.2 }}
            className="hero-eyebrow mb-4 sm:mb-5"
            aria-hidden="true"
          >
            <span className="hero-eyebrow-star" />
            <span className="hero-eyebrow-row">
              <span className="hero-eyebrow-line" />
              <span className="hero-eyebrow-text">{isAr ? "هدية لا تُنسى" : lang === "en" ? "An unforgettable gift" : "Un cadeau inoubliable"}</span>
              <span className="hero-eyebrow-line hero-eyebrow-line--r" />
            </span>
          </motion.div>

          {/* H1 Title */}
          <motion.h1
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.2, delay: 0.35, ease: [0.25, 0.46, 0.45, 0.94] }}
            className={`${isAr ? "font-[family-name:var(--font-arabic)] font-bold leading-[1.15] text-3xl sm:text-4xl md:text-5xl lg:text-6xl" : "hero-title text-[2.6rem] sm:text-5xl md:text-6xl lg:text-[4.4rem] xl:text-[4.9rem] leading-[1.02]"} mb-5 sm:mb-6 text-[#f4ede0]`}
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
                    <span className="word-flare" aria-hidden="true" />
                  </span>
                </span>
              </>
            ) : lang === "en" ? (
              <>
                <span className="block">Give more than a gift&hellip;</span>
                <span className="block mt-1 relative">
                  give a{" "}
                  <span className="stardust-word stardust-script relative inline-block">
                    <span className="stardust-core">star</span>
                    <span className="spark-point spark-1" aria-hidden="true" />
                    <span className="spark-point spark-2" aria-hidden="true" />
                    <span className="spark-point spark-3" aria-hidden="true" />
                    <span className="spark-point spark-4" aria-hidden="true" />
                    <span className="word-flare" aria-hidden="true" />
                  </span>
                </span>
              </>
            ) : (
              <>
                <span className="block">Offrez plus qu&apos;un cadeau&hellip;</span>
                <span className="block mt-1 relative">
                  offrez une{" "}
                  <span className="stardust-word stardust-script relative inline-block">
                    <span className="stardust-core">étoile</span>
                    <span className="spark-point spark-1" aria-hidden="true" />
                    <span className="spark-point spark-2" aria-hidden="true" />
                    <span className="spark-point spark-3" aria-hidden="true" />
                    <span className="spark-point spark-4" aria-hidden="true" />
                    <span className="word-flare" aria-hidden="true" />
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
            className="text-[#e9e1d2]/80 text-[15px] sm:text-base md:text-lg lg:text-xl mb-7 sm:mb-8 max-w-xl leading-relaxed font-light tracking-[0.01em]"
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
            <div className="flex flex-wrap items-center gap-2.5">
              <Link href="/sky-view"
                className="group inline-flex items-center gap-2 min-h-[40px] text-[12px] sm:text-[13px] text-white/70 hover:text-[var(--gold-mid)] transition-colors px-3 py-1.5 rounded-full border border-white/10 hover:border-[var(--gold-mid)]/40 bg-white/[0.04]"
              >
                <span className="relative flex w-2 h-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--gold-mid)] opacity-70"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--gold-mid)]"></span>
                </span>
                {t("hero.ctaSky")}
              </Link>
              {/* Instagram follow — visible from the first screen */}
              <a
                href="https://www.instagram.com/starnomina.tn/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label={tr("تابعنا على إنستغرام @starnomina.tn", "Follow us on Instagram @starnomina.tn", "Suivez-nous sur Instagram @starnomina.tn")}
                className="group inline-flex items-center gap-2 min-h-[40px] ps-1 pe-3.5 py-1 rounded-full border border-white/10 bg-white/[0.06] backdrop-blur-sm hover:border-[#d62976]/60 hover:bg-white/[0.1] transition-all"
              >
                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-[linear-gradient(45deg,#feda75_0%,#fa7e1e_25%,#d62976_50%,#962fbf_75%,#4f5bd5_100%)] shadow-[0_4px_16px_rgba(214,41,118,0.45)] group-hover:scale-110 transition-transform">
                  <Instagram className="w-4 h-4 text-white" strokeWidth={2.25} />
                </span>
                <span className="flex flex-col leading-tight text-start">
                  <span className="text-[12px] sm:text-[13px] font-bold text-white">{tr("تابعنا", "Follow us", "Abonnez-vous")}</span>
                  <span className="text-[10px] sm:text-[11px] text-white/55" dir="ltr">@starnomina.tn</span>
                </span>
              </a>
            </div>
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

      {/* ═══════════ OCCASIONS — compact stories-style bar ═══════════ */}
      <section className="relative z-10 py-8 md:py-12 px-4" style={{ background: "#020108" }}>
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-5 md:mb-7">
            <p className="text-[var(--gold-mid)] text-[10px] md:text-xs font-bold tracking-[0.35em] uppercase mb-2">
              {tr("لأي مناسبة؟", "What's the occasion?", "Pour quelle occasion ?")}
            </p>
            <h2 className={`${isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair"} text-lg md:text-2xl font-bold text-white leading-tight`}>
              {tr("هدية تبقى في السماء إلى الأبد", "A gift that stays in the sky forever", "Un cadeau gravé dans le ciel pour toujours")}
            </h2>
          </div>

          <div className="flex md:justify-center gap-4 md:gap-8 overflow-x-auto snap-x snap-mandatory -mx-4 px-4 pb-2 [scrollbar-width:none]">
            {[
              { value: "birthday", label: tr("عيد ميلاد", "Birthday", "Anniversaire") },
              { value: "valentine", label: tr("عيد الحب", "Valentine's", "Saint-Valentin") },
              { value: "wedding", label: tr("زواج", "Wedding", "Mariage") },
              { value: "memorial", label: tr("ذكرى", "In memory", "Mémoire") },
              { value: "newborn", label: tr("مولود جديد", "New Baby", "Naissance") },
              { value: "graduation", label: tr("تخرّج", "Graduation", "Diplôme") },
            ].map((o) => (
              <a
                key={o.value}
                href="#packages"
                onClick={(e) => {
                  e.preventDefault();
                  setOccasion(o.value);
                  say("occasion_picked");
                  document.getElementById("packages")?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                aria-pressed={occasion === o.value}
                className="group flex-shrink-0 snap-start flex flex-col items-center gap-2 w-[76px] md:w-[96px]"
              >
                <span className={`relative block w-[68px] h-[68px] md:w-[84px] md:h-[84px] rounded-full p-[2px] ${occasion === o.value ? "scale-105 shadow-[0_0_28px_-2px_rgba(243,217,139,0.9)]" : ""} bg-gradient-to-br from-[#f3d98b] via-[#c9a84c] to-[#7a5a1e] group-hover:from-[#fff1c2] transition-colors shadow-[0_0_24px_-6px_rgba(201,168,76,0.6)] transition-transform`}>
                  <span className="relative block w-full h-full rounded-full overflow-hidden ring-2 ring-[#020108]">
                    <Image
                      src={`/media/occasions/${o.value}.webp`}
                      alt=""
                      fill
                      className="object-cover object-[50%_65%] transition-transform duration-500 group-hover:scale-110"
                      sizes="84px"
                    />
                  </span>
                </span>
                <span className="text-white/85 group-hover:text-white text-[12px] md:text-[13px] font-medium text-center leading-tight">{o.label}</span>
              </a>
            ))}
          </div>
        </div>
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
                <LazyVideo src="/videos/package-premium.mp4" poster="/images/designer-hero.webp" />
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
                <LazyVideo src="/videos/package-standard.mp4" poster="/images/designer-hero.webp" />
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

          {/* Package grid — real HTML on every screen (translatable, accessible, light) */}
          {(() => {
            const common = [
              tr("شهادة شخصية (PDF + مطبوعة)", "Personalised certificate (PDF + printed)", "Certificat personnalisé (PDF + imprimé)"),
              tr("خريطة السماء متاع تاريخك", "Sky map of your date", "Carte du ciel de votre date"),
              tr("صندوق هدية فاخر", "Premium gift box", "Coffret cadeau premium"),
              tr("تسجيل في سجل StarNomina", "Entry in the StarNomina Registry", "Inscription au Registre StarNomina"),
            ];
            const cards = [
              {
                id: "standard", price: PACKAGES.standard.price, badge: null as string | null,
                lead: tr("نجمة وحدة، تتشاف بالعين المجردة", "One star, visible to the naked eye", "Une étoile, visible à l'œil nu"),
              },
              {
                id: "constellation", price: PACKAGES.constellation.price,
                badge: tr("الأكثر إهداءً", "MOST GIFTED", "LE PLUS OFFERT"),
                lead: tr("نجمة في كوكبة مشهورة، ساهلة باش تلقاها", "A star in a famous constellation, easy to find", "Une étoile dans une constellation célèbre, facile à repérer"),
              },
              {
                id: "binary", price: PACKAGES.binary.price, badge: null,
                lead: tr("زوز نجوم يتسمّاو مع بعض، وحدة لكل واحد", "Two stars named together, one for each of you", "Deux étoiles nommées ensemble, une pour chacun"),
              },
            ] as const;
            return (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5">
                  {cards.map((c) => (
                    <Link key={c.id} href={`/order?package=${c.id}${occ}`}
                      className={`group relative flex md:flex-col rounded-2xl border overflow-hidden transition-all duration-300 hover:-translate-y-0.5 ${c.badge ? "border-[#c9a84c]/45 shadow-[0_0_40px_rgba(201,168,76,0.10)]" : "border-white/[0.08] hover:border-[#c9a84c]/35"}`}
                      style={{ background: "linear-gradient(180deg, rgba(255,255,255,0.035) 0%, rgba(255,255,255,0.01) 100%)" }}>
                      {c.badge && (
                        <span className="absolute top-3 left-3 z-10 px-2.5 py-0.5 bg-[#c9a84c] text-black text-[9px] font-bold rounded-full tracking-wide">{c.badge}</span>
                      )}
                      <div className="relative w-28 md:w-full flex-shrink-0 md:aspect-[4/3] overflow-hidden">
                        <Image src={`/images/packages/${c.id}.png`} alt={t(`pkg.${c.id}.name`)} fill
                          className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                          sizes="(max-width: 768px) 112px, 380px" />
                        <div className="absolute inset-0 hidden md:block bg-gradient-to-t from-[#020108] via-transparent to-transparent" />
                      </div>
                      <div className="flex-1 min-w-0 p-4 md:p-5 md:pt-1 flex flex-col">
                        <h3 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-white font-bold text-base md:text-xl`}>{t(`pkg.${c.id}.name`)}</h3>
                        <p className="text-[#e7d6a3] text-[12px] md:text-sm mt-1 leading-snug">{c.lead}</p>
                        <ul className="hidden md:block mt-4 space-y-1.5 text-[12px] text-gray-400">
                          {common.map((f) => (
                            <li key={f} className="flex items-start gap-2"><Check className="w-3.5 h-3.5 mt-0.5 text-[#c9a84c] flex-shrink-0" />{f}</li>
                          ))}
                        </ul>
                        <div className="flex items-end justify-between mt-3 md:mt-auto md:pt-5">
                          <div>
                            <span className="text-[10px] text-gray-500 block">{tr("ابتداءً من", "From", "À partir de")}</span>
                            <span className="text-[#c9a84c] font-bold text-lg md:text-2xl">{formatPrice(c.price)}</span>
                          </div>
                          <span className="text-[#c9a84c] text-xs md:text-sm font-semibold flex items-center gap-1 group-hover:gap-2 transition-all">
                            {tr("اختار", "Choose", "Choisir")} <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>

                {/* Included in every package — shown once on mobile */}
                <div className="md:hidden mt-3 rounded-2xl border border-white/[0.06] px-4 py-3 text-[11px] text-gray-400">
                  <p className="text-[#c9a84c] text-[10px] font-semibold tracking-widest uppercase mb-1.5">{tr("موجود في كل الباقات", "Included in every package", "Inclus dans chaque forfait")}</p>
                  {common.map((f) => (
                    <p key={f} className="flex items-start gap-2 leading-relaxed"><Check className="w-3 h-3 mt-1 text-[#c9a84c] flex-shrink-0" />{f}</p>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5 mt-4 md:mt-5">
                  {/* Star Capsule */}
                  <Link href="/capsule/create"
                    className="group relative flex items-center gap-4 p-4 rounded-2xl border border-[#c9a84c]/30 hover:border-[#c9a84c]/55 transition-all"
                    style={{ background: "linear-gradient(135deg, rgba(201,168,76,0.06) 0%, rgba(120,40,200,0.05) 100%)" }}>
                    <span className="absolute -top-2.5 right-4 px-2.5 py-0.5 bg-[#c9a84c] text-black text-[9px] font-bold rounded-full tracking-wide">{tr("جديد", "NEW", "NOUVEAU")}</span>
                    <div className="relative w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 border border-[#c9a84c]/20">
                      <Image src="/images/packages/capsule.png" alt="Star Capsule" fill className="object-cover" sizes="80px" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-white font-bold text-sm md:text-base">Star Capsule</h3>
                      <p className="text-gray-400 text-[11px] leading-snug mt-0.5 line-clamp-2">{tr("صور، فيديوهات، رسائل صوتية ورسائل — تتفتح في تاريخ تختارو.", "Photos, videos, voice messages and letters — opened on a date you choose.", "Photos, vidéos, messages vocaux et lettres — ouverts à la date que vous choisissez.")}</p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-[#c9a84c] font-bold text-base">{formatPrice(19)}</span>
                        <span className="text-[#c9a84c] text-xs font-semibold flex items-center gap-1">{tr("زيد", "Add", "Ajouter")} <ArrowRight className="w-3.5 h-3.5" /></span>
                      </div>
                    </div>
                  </Link>

                  {/* Combo — Star + Capsule */}
                  <Link href={`/order?package=constellation&capsule=true${occ}`}
                    className="group relative md:col-span-2 rounded-2xl border border-[#c9a84c]/45 p-4 md:p-5 transition-all hover:border-[#c9a84c]/70 overflow-hidden"
                    style={{ background: "linear-gradient(135deg, rgba(201,168,76,0.09) 0%, rgba(10,5,20,0.92) 100%)" }}>
                    <div className="flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <span className="text-[#c9a84c] text-[9px] font-bold tracking-[0.18em] uppercase">{tr("التجربة الكاملة", "The complete experience", "L'expérience complète")}</span>
                        <h3 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-white font-bold text-base md:text-xl mt-1`}>{tr("نجمة + كبسولة الزمن", "Star + Time Capsule", "Étoile + Capsule Temporelle")}</h3>
                        <p className="text-gray-400 text-[11px] md:text-xs mt-1">{tr("خلّد اليوم، وعاود عيشو غدوة.", "Immortalise today, relive it tomorrow.", "Immortalisez aujourd'hui, revivez demain.")}</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <span className="text-[10px] text-gray-500 block">{tr("ابتداءً من", "From", "À partir de")}</span>
                        <span className="text-[#c9a84c] font-bold text-xl md:text-2xl">{formatPrice(109)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-x-4 gap-y-1 mt-3 flex-wrap">
                      {[tr("نجمة مسمّاة", "Named star", "Étoile nommée"), tr("شهادة", "Certificate", "Certificat"), tr("خريطة السماء", "Sky map", "Carte du ciel"), tr("صندوق هدية", "Gift box", "Coffret"), tr("كبسولة الزمن", "Time capsule", "Capsule temporelle")].map(f => (
                        <span key={f} className="text-gray-400 text-[10px] md:text-[11px] flex items-center gap-1.5"><span className="w-1 h-1 rounded-full bg-[#c9a84c]" />{f}</span>
                      ))}
                    </div>
                  </Link>
                </div>

                {/* Trust badges */}
                <div className="flex items-center justify-center gap-x-5 gap-y-1 mt-5 flex-wrap">
                  <span className="text-gray-500 text-[11px] flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> {tr("الخلاص عند التوصيل", "Pay on delivery", "Paiement à la livraison")}</span>
                  <span className="text-gray-500 text-[11px] flex items-center gap-1.5"><Truck className="w-3.5 h-3.5 text-gray-400" /> {tr("توصيل 48 ساعة في تونس", "48h delivery in Tunisia", "Livraison 48h en Tunisie")}</span>
                  <span className="text-gray-500 text-[11px] flex items-center gap-1.5"><Wallet className="w-3.5 h-3.5 text-gray-400" /> {tr("PDF في 20 دقيقة", "PDF in 20 min", "PDF en 20 min")}</span>
                </div>
              </>
            );
          })()}
        </div>
      </section>

      {/* ═══════════ YOUR STAR EXISTS — compact real-star teaser ═══════════ */}
      <StarTeaser />

      {/* ═══════════ INSTAGRAM — real catalogue, invite to follow ═══════════ */}
      <section className="relative z-10 py-10 md:py-14 px-4" style={{ background: "#020108" }}>
        <div className="max-w-6xl mx-auto rounded-3xl border border-white/[0.08] bg-gradient-to-b from-white/[0.04] to-white/[0.01] p-5 md:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5 md:mb-6">
            <div>
              <p className="flex items-center gap-2 text-[var(--gold-mid)] text-[10px] md:text-xs font-bold tracking-[0.35em] uppercase mb-2">
                <Instagram className="w-4 h-4" /> Instagram
              </p>
              <h2 className={`${isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair"} text-xl md:text-3xl font-bold text-white leading-tight`}>
                {tr("شوف كيفاش يوصل الصندوق، في الفيديو", "See how the gift box arrives, on video", "Voyez comment ça se passe, en vidéo")}
              </h2>
              <p className="text-gray-400 text-sm mt-2 max-w-xl">
                {tr(
                  "فتح الصناديق، الريلز وكواليس التحضير: شوف كيفاش يبان صندوق StarNomina في الحقيقة قبل ما تطلب.",
                  "Unboxings, reels and behind the scenes: see what a StarNomina gift box really looks like before you order.",
                  "Unboxings, reels et coulisses : découvrez à quoi ressemble vraiment un coffret StarNomina avant de commander."
                )}
              </p>
            </div>
            <a
              href="https://www.instagram.com/starnomina.tn/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 self-start md:self-auto flex-shrink-0 min-h-[48px] px-6 rounded-full bg-[linear-gradient(45deg,#feda75_0%,#fa7e1e_25%,#d62976_50%,#962fbf_75%,#4f5bd5_100%)] text-white font-bold text-sm shadow-[0_6px_24px_rgba(214,41,118,0.35)] hover:shadow-[0_8px_36px_rgba(214,41,118,0.55)] hover:brightness-110 transition-all"
            >
              <Instagram className="w-5 h-5" strokeWidth={2.25} />
              {tr("تابعنا", "Follow", "S'abonner")} @starnomina.tn
            </a>
          </div>
          <div className="flex md:grid md:grid-cols-5 gap-3 overflow-x-auto snap-x snap-mandatory -mx-1 px-1 pb-1 [scrollbar-width:none]">
            {[
              { src: "/media/instagram/unboxing-client.jpg", href: "https://www.instagram.com/starnomina.tn/p/DcBaEDMiBVG/", alt: tr("فتح صندوق StarNomina", "Opening a StarNomina gift box", "Ouverture d'un coffret StarNomina") },
              { src: "/media/instagram/reel-coffret.jpg", href: "https://www.instagram.com/starnomina.tn/reel/DcLn5o8IHe_/", alt: tr("ريل: الصندوق والشهادة", "Reel: gift box and certificate", "Reel : coffret et certificat"), reel: true },
              { src: "/media/instagram/ce-que-vous-recevez.jpg", href: "https://www.instagram.com/starnomina.tn/p/Db4YU5WiMlQ/", alt: tr("شنوّة يوصلك", "What you receive", "Ce que vous recevez") },
              { src: "/media/instagram/explorez-le-ciel.jpg", href: "https://www.instagram.com/starnomina.tn/p/Dbo0JEOiKdX/", alt: tr("إستكشف السماء", "Explore the sky", "Explorez le ciel") },
              { src: "/media/instagram/votre-etoile-vous-attend.jpg", href: "https://www.instagram.com/starnomina.tn/p/DcFDreYiOCi/", alt: tr("نجمتك تستنّى فيك", "Your star is waiting", "Votre étoile vous attend") },
            ].map((p) => (
              <a
                key={p.src}
                href={p.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative flex-shrink-0 w-[42%] sm:w-[30%] md:w-auto snap-start aspect-square rounded-2xl overflow-hidden border border-white/[0.08]"
              >
                <Image src={p.src} alt={p.alt} fill className="object-cover transition-transform duration-700 group-hover:scale-105" sizes="(max-width: 768px) 42vw, 220px" />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors" />
                {p.reel && <Play className="absolute top-2.5 right-2.5 w-5 h-5 text-white fill-white drop-shadow" />}
                <Instagram className="absolute bottom-2.5 right-2.5 w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow" />
              </a>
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

      {/* ═══════════ SKY VIEW — Honest "explore the sky" block ═══════════ */}
      <section className="py-10 md:py-14 px-4 relative z-10 overflow-hidden" style={{ background: "#020108" }}>
        <div className="max-w-4xl mx-auto relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 25 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="text-center"
          >
            <p className="text-[var(--gold-mid)] text-[10px] md:text-xs font-bold tracking-[0.35em] uppercase mb-3">
              {tr("تجربة رقمية", "Digital Experience", "Expérience Numérique")}
            </p>
            <h2 className={`${isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair"} text-2xl md:text-4xl font-bold text-white mb-4 leading-tight`}>
              {tr("شوف نجمتك في السماء الحقيقية", "See your star in the real sky", "Voyez votre étoile dans le vrai ciel")}
            </h2>
            <p className="text-gray-400 text-sm md:text-base max-w-xl mx-auto mb-8 leading-relaxed">
              {tr(
                "Sky View متاعنا يخلّيك تتنقّل في سماء حقيقية — أكثر من 8900 نجم وكوكبات مرسومة. تقدر تلقى نجمتك المسمّاة وتشاركها.",
                "Our Sky View lets you navigate a real sky — 8,900+ stars and illustrated constellations. Find your named star and share it.",
                "Notre Sky View vous permet de naviguer dans un vrai ciel — 8 900+ étoiles et constellations illustrées. Trouvez votre étoile nommée et partagez-la."
              )}
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link href="/sky-view"
                className="group flex items-center justify-center gap-2.5 bg-gradient-to-r from-[var(--gold-start)] to-[var(--gold-end)] text-black font-bold w-full sm:w-auto px-8 min-h-[56px] py-4 rounded-full shadow-[0_10px_50px_-10px_rgba(251,191,36,0.5)] hover:scale-[1.04] transition-transform text-sm">
                <Telescope className="w-4.5 h-4.5" />
                {tr("ادخل Sky View", "Enter Sky View", "Entrer dans Sky View")}
                <ArrowRight className={`w-4 h-4 group-hover:translate-x-1 transition-transform ${isAr ? "rotate-180" : ""}`} />
              </Link>
              <Link href="/lookup"
                className="flex items-center justify-center gap-2 border border-white/15 text-white font-semibold w-full sm:w-auto px-8 min-h-[52px] py-3.5 rounded-full hover:border-[var(--gold-start)]/40 hover:bg-white/[0.03] transition-all text-sm">
                {tr("تحقّق من نجمتك", "Look up your star", "Vérifier votre étoile")}
              </Link>
            </div>

            <p className="text-gray-600 text-[11px] mt-6 flex items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-white/[0.06] bg-white/[0.02]">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400/60 animate-pulse" />
                {tr("تطبيق الموبايل — قريباً", "Mobile app — coming soon", "Application mobile — en préparation")}
              </span>
            </p>
          </motion.div>
        </div>
      </section>

      <Footer />
      <MobileStickyCta label={tr("اهدي نجمة", "Gift a star", "Offrir une étoile")} priceLabel={`${tr("ابتداءً من", "from", "dès")} ${formatPrice(PACKAGES.standard.price)}`} />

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
          width: 9px;
          height: 9px;
          background: radial-gradient(circle, #fffdf2 0%, #ffe9a6 40%, #e9b949 100%);
          clip-path: polygon(50% 0%, 60% 40%, 100% 50%, 60% 60%, 50% 100%, 40% 60%, 0% 50%, 40% 40%);
          filter: drop-shadow(0 0 4px rgba(255, 226, 140, 0.9));
          animation: stardust-twinkle 2.6s ease-in-out infinite;
          pointer-events: none;
        }

        /* ── Modern hero typography ── */
        .hero-title {
          font-family: "Cormorant Garamond", "Playfair Display", Georgia, serif;
          font-weight: 500;
          letter-spacing: -0.012em;
          text-shadow: 0 2px 24px rgba(0, 0, 0, 0.45);
        }
        .hero-eyebrow { display: inline-flex; flex-direction: column; align-items: center; gap: 6px; }
        .hero-eyebrow-star {
          width: 12px; height: 12px;
          background: linear-gradient(180deg, #fff3c4, #e3b552);
          clip-path: polygon(50% 0%, 58% 42%, 100% 50%, 58% 58%, 50% 100%, 42% 58%, 0% 50%, 42% 42%);
          filter: drop-shadow(0 0 5px rgba(255, 220, 130, 0.9));
          animation: stardust-twinkle 3.4s ease-in-out infinite;
        }
        .hero-eyebrow-row { display: inline-flex; align-items: center; gap: 14px; }
        .hero-eyebrow-line { width: 44px; height: 1px; background: linear-gradient(90deg, rgba(227, 195, 114, 0), rgba(227, 195, 114, 0.85)); }
        .hero-eyebrow-line--r { transform: scaleX(-1); }
        .hero-eyebrow-text {
          font-family: var(--font-cinzel), Cinzel, "Playfair Display", serif;
          font-size: 11px;
          font-weight: 500;
          letter-spacing: 0.32em;
          text-transform: uppercase;
          color: #e3c372;
          white-space: nowrap;
        }
        @media (min-width: 640px) {
          .hero-eyebrow-line { width: 64px; }
          .hero-eyebrow-text { font-size: 12.5px; }
        }

        /* Script « étoile »: luminous gold, like a shining star */
        .stardust-script .stardust-core {
          font-family: var(--font-great-vibes), "Great Vibes", "Playfair Display", cursive;
          font-weight: 400;
          font-size: 1.28em;
          line-height: 0.9;
          padding: 0 0.12em 0.08em 0.04em;
          background: linear-gradient(105deg, #b9822a 0%, #f2c867 24%, #fff6d6 44%, #f6d27a 58%, #c48f2f 100%);
          background-size: 230% auto;
          -webkit-background-clip: text;
          background-clip: text;
        }
        .stardust-script { filter: drop-shadow(0 0 8px rgba(255, 214, 110, 0.55)) drop-shadow(0 0 22px rgba(239, 180, 40, 0.35)); animation: star-breathe 3.6s ease-in-out infinite; }
        .word-flare {
          position: absolute;
          right: -0.42em;
          bottom: 0.18em;
          width: 0.62em;
          height: 0.62em;
          pointer-events: none;
          background:
            radial-gradient(circle, #fffef5 0 7%, rgba(255, 228, 150, 0.9) 12%, rgba(255, 214, 110, 0) 42%),
            linear-gradient(90deg, rgba(255, 230, 160, 0) 0%, rgba(255, 244, 210, 0.95) 50%, rgba(255, 230, 160, 0) 100%) center / 100% 2px no-repeat,
            linear-gradient(0deg, rgba(255, 230, 160, 0) 0%, rgba(255, 244, 210, 0.95) 50%, rgba(255, 230, 160, 0) 100%) center / 2px 100% no-repeat;
          animation: flare-pulse 2.8s ease-in-out infinite;
        }
        [dir="rtl"] .word-flare { right: auto; left: -0.42em; }
        @keyframes star-breathe {
          0%, 100% { filter: drop-shadow(0 0 6px rgba(255, 214, 110, 0.45)) drop-shadow(0 0 16px rgba(239, 180, 40, 0.25)); }
          50% { filter: drop-shadow(0 0 11px rgba(255, 224, 140, 0.75)) drop-shadow(0 0 30px rgba(239, 180, 40, 0.45)); }
        }
        @keyframes flare-pulse {
          0%, 100% { transform: scale(0.7) rotate(0deg); opacity: 0.65; }
          50% { transform: scale(1.15) rotate(12deg); opacity: 1; }
        }
        @media (prefers-reduced-motion: reduce) {
          .stardust-script, .word-flare, .spark-point, .hero-eyebrow-star, .stardust-core, .stardust-word::after { animation: none !important; }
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
