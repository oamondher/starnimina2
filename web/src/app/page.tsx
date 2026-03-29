"use client";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { useRef, useState, useEffect, useCallback } from "react";
import { Star, Package, Telescope, MapPin, ShieldCheck, Sparkles,
  ArrowRight, ChevronDown, Eye, Smartphone, Globe,
  Truck, Phone, Timer,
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

const REVIEWS = [
  { name: "Amira B.", rating: 5, content: "My husband literally cried when he opened it. The certificate is gorgeous and when we found the star with the app that night… magical. Best gift I've ever given.", occasion: "Anniversary", verified: true },
  { name: "Yassine M.", rating: 5, content: "Ordered for my fiancée — the gift box arrived perfectly packaged. She framed the certificate immediately. The COD option made it so easy.", occasion: "Engagement", verified: true },
  { name: "Nour S.", rating: 5, content: "Got this for my baby girl's birth. A star with her name! The star map with her exact birth date is now on our wall. So precious.", occasion: "New Baby", verified: true },
  { name: "Rania K.", rating: 5, content: "I was skeptical at first but wow — the quality exceeded my expectations. Called to confirm, delivered next day. 100% recommend.", occasion: "Birthday", verified: true },
  { name: "Mohamed A.", rating: 5, content: "Named a star for my late father. The certificate hangs in our living room. Every night I look up and feel close to him again.", occasion: "Memorial", verified: true },
  { name: "Sarra T.", rating: 5, content: "Super easy to order, paid on delivery. The whole family gathered to find the star with the app. Unforgettable night!", occasion: "Wedding", verified: true },
];

/* ─── Product Showcase: Continuous Scrolling Photo Gallery ─── */
function ProductShowcase({ t, isAr }: { t: (k: string) => string; isAr: boolean }) {
  const photos = [
    { src: "/media/starmap-client-1.jpeg", name: t("gallery.client1"), occasion: t("gallery.occasion1") },
    { src: "/media/starmap-client-2.jpeg", name: t("gallery.client2"), occasion: t("gallery.occasion2") },
    { src: "/media/starmap-client-3.jpeg", name: t("gallery.client3"), occasion: t("gallery.occasion3") },
    { src: "/media/starmap-client-4.jpeg", name: t("gallery.client4"), occasion: t("gallery.occasion4") },
    { src: "/media/starmap-client-5.jpeg", name: t("gallery.client5"), occasion: t("gallery.occasion5") },
    { src: "/media/starmap-client-6.jpeg", name: t("gallery.client6"), occasion: t("gallery.occasion6") },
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
          <p className="text-yellow-400 text-xs font-semibold tracking-widest uppercase mb-2">{t("gallery.label")}</p>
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
                        <div className="w-1.5 h-1.5 rounded-full bg-yellow-400" />
                        <span className="text-yellow-400 text-[10px] font-semibold uppercase tracking-wider">{item.occasion}</span>
                      </div>
                      <p className="text-white font-semibold text-xs">{t("gallery.orderedBy")} {item.name}</p>
                    </div>
                  </div>
                  {/* Frame corner accents */}
                  <div className="absolute top-1 left-1 w-3 h-3 border-t border-l border-yellow-400/20 rounded-tl-lg" />
                  <div className="absolute top-1 right-1 w-3 h-3 border-t border-r border-yellow-400/20 rounded-tr-lg" />
                  <div className="absolute bottom-1 left-1 w-3 h-3 border-b border-l border-yellow-400/20 rounded-bl-lg" />
                  <div className="absolute bottom-1 right-1 w-3 h-3 border-b border-r border-yellow-400/20 rounded-br-lg" />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="text-center mt-6">
          <Link href="/collections/stars"
            className="group inline-flex items-center gap-2 text-yellow-400 hover:text-yellow-300 font-semibold text-xs transition-colors">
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
    <div className="relative min-h-screen overflow-x-hidden" dir={dir}>
      <StarField />
      <PromoBanner />
      <Navbar />

      {/* ═══════════ HERO ═══════════ */}
      <section ref={heroRef} className="relative z-10 flex flex-col items-center justify-center min-h-screen px-4 text-center">
        {/* ── Cinematic cover image background ── */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <img
            src="/media/hero-cover.png"
            alt="Star4you - Name a Star"
            className="absolute inset-0 w-full h-full object-cover opacity-60"
          />
          {/* Gradient overlays for readability */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#060612]/60 via-[#060612]/30 to-[#060612]" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#060612]/40 via-transparent to-[#060612]/40" />
        </div>

        {/* Radial light behind hero text */}
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] pointer-events-none"
          style={{ background: "radial-gradient(circle, rgba(251,191,36,0.06) 0%, transparent 60%)" }} />

        <motion.div
          style={{ opacity: heroOpacity, scale: heroScale, y: heroY }}
          className="relative z-10 max-w-5xl mx-auto pt-24"
        >
          {/* Floating badges */}
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="flex flex-wrap justify-center gap-3 mb-5">
            <span className="inline-flex items-center gap-1.5 bg-yellow-400/10 border border-yellow-400/25 rounded-full px-4 py-1.5 text-yellow-400 text-xs font-semibold backdrop-blur-sm">
              <Star className="w-3.5 h-3.5 fill-yellow-400" /> {t("hero.badge1")}
            </span>
            <span className="inline-flex items-center gap-1.5 bg-emerald-400/10 border border-emerald-400/25 rounded-full px-4 py-1.5 text-emerald-400 text-xs font-semibold backdrop-blur-sm">
              <ShieldCheck className="w-3.5 h-3.5" /> {t("hero.badge2")}
            </span>
            <span className="inline-flex items-center gap-1.5 bg-blue-400/10 border border-blue-400/25 rounded-full px-4 py-1.5 text-blue-300 text-xs font-semibold backdrop-blur-sm">
              <Globe className="w-3.5 h-3.5" /> {t("hero.badge3")}
            </span>
          </motion.div>

          {/* Main headline — Playfair luxury serif */}
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.3 }}
            className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-4xl sm:text-5xl md:text-7xl font-bold leading-[1.1] mb-5 tracking-tight`}
          >
            {t("hero.title1")}
            <br />
            <span className="relative inline-block">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-amber-300 to-yellow-400"
                style={{ textShadow: "0 0 80px rgba(251,191,36,0.3)" }}>
                {t("hero.title2")}
              </span>
              {/* Animated underline glow */}
              <motion.span
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 1.2, delay: 1 }}
                className="absolute -bottom-2 left-0 right-0 h-[3px] bg-gradient-to-r from-transparent via-yellow-400 to-transparent origin-left"
              />
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7, duration: 1 }}
            className="text-gray-300/90 text-base sm:text-lg md:text-xl mb-7 max-w-2xl mx-auto leading-relaxed"
          >
            {t("hero.subtitle").split(/<cert>|<\/cert>|<ar>|<\/ar>/).map((part, i) =>
              i === 1 ? <span key={i} className="text-white font-medium">{part}</span> :
              i === 3 ? <span key={i} className="text-yellow-400 font-medium">{part}</span> :
              <span key={i}>{part}</span>
            )}
          </motion.p>

          {/* CTA buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9 }}
            className="flex flex-col sm:flex-row gap-4 justify-center mb-10"
          >
            <Link href="/collections/stars"
              className="group relative inline-flex items-center justify-center gap-2 bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold px-8 py-3.5 rounded-full text-base overflow-hidden transition-all hover:shadow-[0_0_50px_rgba(251,191,36,0.5)] hover:scale-[1.02] active:scale-[0.98]">
              <span className="absolute inset-0 bg-gradient-to-r from-yellow-300 to-amber-300 opacity-0 group-hover:opacity-100 transition-opacity" />
              <span className="relative flex items-center gap-2">
                {t("hero.cta1")}
                <ArrowRight className={`w-5 h-5 group-hover:translate-x-1 transition-transform ${isAr ? 'rotate-180' : ''}`} />
              </span>
            </Link>
            <Link href="/lookup"
              className="group inline-flex items-center justify-center gap-2 border border-white/20 text-white px-7 py-3.5 rounded-full text-base backdrop-blur-sm hover:bg-white/10 hover:border-white/30 transition-all">
              <Telescope className="w-5 h-5 group-hover:rotate-12 transition-transform" />
              {t("hero.cta2")}
            </Link>
          </motion.div>
        </motion.div>

        {/* Scroll hint */}
        <motion.div
          animate={{ y: [0, 10, 0] }}
          transition={{ repeat: Infinity, duration: 2.5, ease: "easeInOut" }}
          className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-gray-600"
        >
          <span className="text-[10px] uppercase tracking-[0.2em]">{t("hero.scroll")}</span>
          <ChevronDown className="w-5 h-5" />
        </motion.div>
      </section>

      {/* ═══════════ TRUST BAR ═══════════ */}
      <section className="relative z-10 py-8 border-y border-white/[0.06]">
        <div className="max-w-6xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { icon: Truck, title: t("trust.codTitle"), desc: t("trust.codDesc"), color: "text-emerald-400" },
              { icon: Timer, title: t("trust.deliveryTitle"), desc: t("trust.deliveryDesc"), color: "text-blue-400" },
              { icon: ShieldCheck, title: t("trust.guaranteeTitle"), desc: t("trust.guaranteeDesc"), color: "text-yellow-400" },
              { icon: Phone, title: t("trust.supportTitle"), desc: t("trust.supportDesc"), color: "text-purple-400" },
            ].map((item) => (
              <div key={item.title} className="flex gap-3 items-start p-3 rounded-xl">
                <item.icon className={`w-8 h-8 ${item.color} flex-shrink-0 mt-0.5`} />
                <div>
                  <div className="font-semibold text-white text-sm">{item.title}</div>
                  <div className="text-gray-500 text-xs leading-snug mt-0.5">{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════ PRODUCT SHOWCASE — Photos + Videos ═══════════ */}
      <ProductShowcase t={t} isAr={isAr} />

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
              <p className="text-yellow-400 text-sm font-semibold tracking-widest uppercase mb-3">{t("emotion.label")}</p>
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
                ].map((point, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1, duration: 0.5 }}
                    className="flex items-start gap-3 text-white/90 text-base"
                  >
                    <span className="text-lg leading-none mt-0.5">{point.slice(0, 2)}</span>
                    <span>{point.slice(3)}</span>
                  </motion.div>
                ))}
              </div>
              <Link href="/collections/stars"
                className="group inline-flex items-center gap-2 bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold px-8 py-3.5 rounded-full text-base hover:shadow-[0_0_50px_rgba(251,191,36,0.5)] hover:scale-[1.02] active:scale-[0.98] transition-all">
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
              <div className="absolute -inset-4 bg-gradient-to-b from-yellow-400/5 to-purple-400/5 rounded-3xl blur-2xl" />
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
                      <div className="text-yellow-400 font-bold text-xs">⭐ {lang === 'ar' ? 'تجربة الهدية الكاملة' : lang === 'fr' ? 'Expérience Cadeau Complète' : 'Complete Gift Experience'}</div>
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

      {/* ═══════════ HOW IT WORKS — 2026 Bento Grid Style ═══════════ */}
      <section className="py-16 md:py-20 px-4 relative z-10">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <p className="text-yellow-400/80 text-xs font-semibold tracking-[0.25em] uppercase mb-3">{t("hiw.label")}</p>
            <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-3xl md:text-4xl font-bold mb-3`}>{t("hiw.title")}</h2>
            <p className="text-gray-500 text-sm max-w-md mx-auto">{t("hiw.subtitle")}</p>
          </div>

          <div className="grid md:grid-cols-3 gap-4 md:gap-5">
            {[
              { step: "01", icon: Star, title: t("hiw.step1.title"), desc: t("hiw.step1.desc"), gradient: "from-yellow-400/10 to-amber-400/5", border: "border-yellow-400/15", accent: "text-yellow-400", glow: "bg-yellow-400/10" },
              { step: "02", icon: Sparkles, title: t("hiw.step2.title"), desc: t("hiw.step2.desc"), gradient: "from-blue-400/10 to-indigo-400/5", border: "border-blue-400/15", accent: "text-blue-400", glow: "bg-blue-400/10" },
              { step: "03", icon: Eye, title: t("hiw.step3.title"), desc: t("hiw.step3.desc"), gradient: "from-purple-400/10 to-violet-400/5", border: "border-purple-400/15", accent: "text-purple-400", glow: "bg-purple-400/10" },
            ].map((item, i) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.12, duration: 0.5 }}
                className={`group relative bg-gradient-to-b ${item.gradient} rounded-2xl p-6 md:p-7 border ${item.border} hover:border-white/20 transition-all duration-300 overflow-hidden`}
              >
                {/* Subtle glow */}
                <div className={`absolute top-0 right-0 w-32 h-32 ${item.glow} rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />
                
                <div className="relative z-10">
                  {/* Step number */}
                  <span className={`${item.accent} text-[11px] font-mono font-bold tracking-widest opacity-60`}>{item.step}</span>
                  
                  {/* Icon */}
                  <div className={`w-11 h-11 rounded-xl ${item.glow} border ${item.border} flex items-center justify-center mt-3 mb-4 group-hover:scale-110 transition-transform duration-300`}>
                    <item.icon className={`w-5 h-5 ${item.accent}`} />
                  </div>
                  
                  <h3 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : ''} text-white text-base md:text-lg font-semibold mb-2`}>{item.title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{item.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════ WHY US ═══════════ */}
      <section className="py-8 md:py-10 px-4 relative z-10">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { icon: MapPin, title: t("why.visible.title") },
              { icon: ShieldCheck, title: t("why.registry.title") },
              { icon: Package, title: t("why.delivery.title") },
              { icon: Sparkles, title: t("why.ar.title") },
            ].map((item) => (
              <div key={item.title} className="flex items-center gap-2 bg-white/[0.03] rounded-xl p-3 border border-white/[0.06]">
                <item.icon className="w-5 h-5 text-yellow-400 shrink-0" />
                <span className="text-white text-xs md:text-sm font-medium leading-tight">{item.title}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════ REAL PHOTOS LIFESTYLE SHOWCASE ═══════════ */}
      <section className="py-16 md:py-20 px-4 relative z-10">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-10">
            <p className="text-yellow-400 text-xs font-semibold tracking-widest uppercase mb-2">
              {isAr ? 'لحظات حقيقية' : lang === 'fr' ? 'Moments Réels' : 'Real Moments'}
            </p>
            <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-2xl md:text-3xl font-bold mb-3`}>
              {isAr ? 'عملاؤنا يعيشون التجربة' : lang === 'fr' ? "Nos Clients Vivent l'Expérience" : 'Our Customers Live the Experience'}
            </h2>
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            {/* Couple & child unboxing */}
            <motion.div
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="group relative rounded-2xl overflow-hidden border border-white/[0.08] bg-black/30"
            >
              <img src="/media/pic1.jpeg" alt="Happy family with Star4you gift box" className="w-full aspect-[4/5] object-cover group-hover:scale-[1.03] transition-transform duration-700" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4">
                <span className="text-yellow-400 text-[10px] font-bold uppercase tracking-wider">
                  {isAr ? 'لحظة سعادة عائلية' : lang === 'fr' ? 'Bonheur en Famille' : 'Family Joy'}
                </span>
                <p className="text-white text-sm font-semibold mt-1">
                  {isAr ? 'صندوق الهدايا مع الإطار والشهادة' : lang === 'fr' ? 'Le coffret avec le cadre et le certificat' : 'Gift box with frame & certificate'}
                </p>
              </div>
            </motion.div>

            {/* Phone + box discovery */}
            <motion.div
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="group relative rounded-2xl overflow-hidden border border-white/[0.08] bg-black/30"
            >
              <img src="/media/pic3.jpeg" alt="Discovering Star4you with phone and gift box" className="w-full aspect-[4/5] object-cover group-hover:scale-[1.03] transition-transform duration-700" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4">
                <span className="text-yellow-400 text-[10px] font-bold uppercase tracking-wider">
                  {isAr ? 'اكتشاف التطبيق' : lang === 'fr' ? "Découverte de l'App" : 'App Discovery'}
                </span>
                <p className="text-white text-sm font-semibold mt-1">
                  {isAr ? 'افتح التطبيق واكتشف نجمتك' : lang === 'fr' ? "Ouvrez l'app et découvrez votre étoile" : 'Open the app & discover your star'}
                </p>
              </div>
            </motion.div>

            {/* Product on desk */}
            <motion.div
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="group relative rounded-2xl overflow-hidden border border-white/[0.08] bg-black/30"
            >
              <img src="/media/prodacut.jpeg" alt="Star4you gift set on desk" className="w-full aspect-[4/5] object-cover group-hover:scale-[1.03] transition-transform duration-700" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4">
                <span className="text-yellow-400 text-[10px] font-bold uppercase tracking-wider">
                  {isAr ? 'الهدية المتكاملة' : lang === 'fr' ? 'Le Cadeau Complet' : 'The Complete Gift'}
                </span>
                <p className="text-white text-sm font-semibold mt-1">
                  {isAr ? 'كل ما تحتاجه في صندوق واحد' : lang === 'fr' ? "Tout ce qu'il faut dans un coffret" : 'Everything in one premium box'}
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ═══════════ PACKAGES ═══════════ */}
      <section id="packages" className="py-10 md:py-14 px-4 relative z-10">
        <div className="max-w-6xl mx-auto">
          <p className="text-center text-yellow-400 text-xs font-semibold tracking-widest uppercase mb-2">{t("pkg.label")}</p>
          <h2 className={`text-center ${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-2xl md:text-3xl font-bold mb-6`}>{t("pkg.title")}</h2>

          <div className="grid md:grid-cols-3 gap-5">
            {Object.values(PACKAGES).map((pkg, i) => (
              <PackageCard key={pkg.id} pkg={pkg} index={i} />
            ))}
          </div>

          <p className="text-center text-gray-500 text-xs mt-6 flex items-center justify-center gap-2 flex-wrap">
            <span className="flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> {t("pkg.guarantee")}</span>
            <span className="text-white/10">·</span>
            <span>{t("pkg.sameDay")}</span>
            <span className="text-white/10">·</span>
            <span>{t("pkg.freeReturns")}</span>
          </p>
        </div>
      </section>

      {/* ═══════════ WHAT'S INCLUDED ═══════════ */}
      <section className="py-16 md:py-20 px-4 relative z-10">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-yellow-400 text-sm font-semibold tracking-widest uppercase mb-3">{t("incl.label")}</p>
            <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-3xl md:text-4xl font-bold mb-4`}>{t("incl.title")}</h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { emoji: "📜", image: null, title: t("incl.cert.title"), desc: t("incl.cert.desc") },
              { emoji: null, image: "/media/Gemini_Generated_Image_l11h4jl11h4jl11h.png", title: t("incl.card.title"), desc: t("incl.card.desc") },
              { emoji: null, image: "/media/unnamed.jpg", title: t("incl.app.title"), desc: t("incl.app.desc") },
              { emoji: null, image: "/media/pic3.jpeg", title: t("incl.gift.title"), desc: t("incl.gift.desc") },
            ].map((item, i) => (
              <div
                key={item.title}
                className="group bg-white/[0.03] rounded-2xl p-8 border border-white/[0.06] hover:border-white/15 transition-all text-center"
              >
                {item.image ? (
                  <div className="mb-5 group-hover:scale-105 transition-transform overflow-hidden rounded-xl">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full rounded-xl object-contain"
                    />
                  </div>
                ) : (
                  <div className="text-5xl mb-5 group-hover:scale-110 transition-transform">{item.emoji}</div>
                )}
                <h3 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-xl font-bold mb-3`}>{item.title}</h3>
                <p className="text-gray-400 leading-relaxed text-sm">{item.desc}</p>
              </div>
            ))}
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
              <p className="text-yellow-400/80 text-xs font-semibold tracking-[0.25em] uppercase mb-3">{t("app.label")}</p>
              <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-3xl md:text-4xl font-bold mb-5`}>
                {t("app.title1")} <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-amber-300">{t("app.title2")}</span>
              </h2>
              <div className="space-y-4">
                {[
                  { icon: Telescope, title: t("app.locate.title"), desc: t("app.locate.desc") },
                  { icon: Smartphone, title: t("app.ar.title"), desc: t("app.ar.desc") },
                  { icon: Eye, title: t("app.explore.title"), desc: t("app.explore.desc") },
                ].map((f) => (
                  <div key={f.title} className="flex gap-4 p-4 rounded-xl bg-white/[0.03] border border-white/[0.06] hover:border-white/15 transition-all group">
                    <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-yellow-400/10 border border-yellow-400/20 flex items-center justify-center">
                      <f.icon className="w-5 h-5 text-yellow-400" />
                    </div>
                    <div>
                      <div className="font-semibold text-white mb-0.5">{f.title}</div>
                      <div className="text-gray-400 text-sm">{f.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
              {/* Official store badges */}
              <div className="flex items-center gap-3 mt-8">
                <a href="#" className="hover:opacity-80 transition-opacity">
                  <img
                    src={
                      lang === "ar"
                        ? "/media/appstore-ar.svg"
                        : lang === "fr"
                          ? "/media/appstore-fr.svg"
                          : "/media/appstore-en.svg"
                    }
                    alt="Download on the App Store"
                    className="h-[44px] w-auto"
                  />
                </a>
                <a href="#" className="hover:opacity-80 transition-opacity">
                  <img
                    src="/media/googleplay-badge.png"
                    alt="Get it on Google Play"
                    className="h-[44px] w-auto"
                  />
                </a>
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

      {/* ═══════════ SOCIAL PROOF STATS ═══════════ */}
      <section className="py-8 px-4 relative z-10">
        <div className="max-w-4xl mx-auto">
          <div className="bg-gradient-to-r from-yellow-400/5 via-yellow-400/[0.08] to-yellow-400/5 border border-yellow-400/10 rounded-2xl p-8">
            <div className="grid grid-cols-3 gap-6 text-center">
              <div>
                <div className="text-2xl md:text-3xl font-bold text-yellow-400">99.2%</div>
                <div className="text-gray-400 text-xs mt-1 uppercase tracking-wider">{t("social.satisfactionRate")}</div>
              </div>
              <div>
                <div className="text-2xl md:text-3xl font-bold text-white">8,921</div>
                <div className="text-gray-400 text-xs mt-1 uppercase tracking-wider">{t("social.starsNamed")}</div>
              </div>
              <div>
                <div className="text-2xl md:text-3xl font-bold text-white">150+</div>
                <div className="text-gray-400 text-xs mt-1 uppercase tracking-wider">{t("social.countriesServed")}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════ REVIEWS ═══════════ */}
      <section className="py-16 md:py-20 px-4 relative z-10">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-yellow-400 text-sm font-semibold tracking-widest uppercase mb-3">{t("reviews.label")}</p>
            <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-3xl md:text-4xl font-bold mb-4`}>
              {t("reviews.title")}
            </h2>
            <p className="text-gray-400 text-base">{t("reviews.subtitle")}</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {REVIEWS.map((review, i) => <ReviewCard key={i} review={review} index={i} />)}
          </div>
        </div>
      </section>

      {/* ═══════════ FAQ ═══════════ */}
      <section className="py-16 md:py-20 px-4 relative z-10">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-10">
            <p className="text-yellow-400 text-sm font-semibold tracking-widest uppercase mb-3">{t("faq.label")}</p>
            <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-3xl md:text-4xl font-bold`}>{t("faq.title")}</h2>
          </div>

          <div className="space-y-3">
            {[
              { q: t("faq.q1"), a: t("faq.a1") },
              { q: t("faq.q2"), a: t("faq.a2") },
              { q: t("faq.q3"), a: t("faq.a3") },
              { q: t("faq.q4"), a: t("faq.a4") },
              { q: t("faq.q5"), a: t("faq.a5") },
              { q: t("faq.q6"), a: t("faq.a6") },
              { q: t("faq.q7"), a: t("faq.a7") },
              { q: t("faq.q8"), a: t("faq.a8") },
            ].map((faq, i) => (
              <details
                key={i}
                className="group bg-white/[0.03] border border-white/[0.06] rounded-xl overflow-hidden hover:border-white/15 transition-colors"
              >
                <summary className="cursor-pointer p-5 font-semibold flex justify-between items-center list-none text-white">
                  {faq.q}
                  <ChevronDown className="w-5 h-5 text-gray-500 group-open:rotate-180 transition-transform flex-shrink-0 ml-4" />
                </summary>
                <p className="px-5 pb-5 text-gray-400 text-sm leading-relaxed">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
