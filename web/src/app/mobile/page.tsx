"use client";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { Star, Sparkles, MapPin, Bell, Smartphone, Heart, Shield, Globe, ChevronDown } from "lucide-react";
import Navbar from "@/components/Navbar";
import StarField from "@/components/StarField";
import Footer from "@/components/Footer";
import { useI18n } from "@/lib/i18n";
import { useRef, useMemo } from "react";

/* ─── Deterministic star positions (avoid hydration mismatch) ─── */
function seededRandom(seed: number) {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

export default function MobilePage() {
  const { t, lang, dir } = useI18n();
  const isAr = lang === "ar";
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const heroY = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.6], [1, 0]);

  const mockStarPositions = useMemo(() =>
    Array.from({ length: 30 }, (_, i) => ({
      top: `${seededRandom(i * 7 + 1) * 100}%`,
      left: `${seededRandom(i * 7 + 2) * 100}%`,
      size: seededRandom(i * 7 + 3) > 0.7 ? 2 : 1,
      opacity: 0.3 + seededRandom(i * 7 + 4) * 0.5,
      delay: seededRandom(i * 7 + 5) * 4,
    })), []);

  const fadeUp = { hidden: { opacity: 0, y: 30 }, visible: { opacity: 1, y: 0 } };
  const stagger = { visible: { transition: { staggerChildren: 0.12 } } };
  const fontH = isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair";

  const features = [
    { icon: Star, key: "see", color: "from-yellow-400/20 to-amber-400/10", border: "border-yellow-400/20", iconColor: "text-yellow-400" },
    { icon: MapPin, key: "find", color: "from-blue-400/20 to-indigo-400/10", border: "border-blue-400/20", iconColor: "text-blue-400" },
    { icon: Bell, key: "alert", color: "from-purple-400/20 to-pink-400/10", border: "border-purple-400/20", iconColor: "text-purple-400" },
    { icon: Smartphone, key: "phone", color: "from-green-400/20 to-emerald-400/10", border: "border-green-400/20", iconColor: "text-green-400" },
    { icon: Heart, key: "personal", color: "from-rose-400/20 to-pink-400/10", border: "border-rose-400/20", iconColor: "text-rose-400" },
    { icon: Globe, key: "sky", color: "from-cyan-400/20 to-blue-400/10", border: "border-cyan-400/20", iconColor: "text-cyan-400" },
  ];

  return (
    <div className="relative min-h-screen" dir={dir}>
      <StarField />
      <Navbar />

      {/* ═══════════════ SECTION 1 — Emotional Hero ═══════════════ */}
      <section ref={heroRef} className="relative min-h-[100vh] flex items-center justify-center overflow-hidden">
        {/* Ambient glow */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-yellow-400/5 blur-[120px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-[#04040e] to-transparent z-10 pointer-events-none" />

        <motion.div style={{ y: heroY, opacity: heroOpacity }} className="relative z-10 text-center px-4 max-w-4xl mx-auto">
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-yellow-400/30 bg-yellow-400/5 text-yellow-400 text-sm mb-8">
            <Sparkles className="w-4 h-4" /> {t("mob.heroLabel")}
          </motion.div>

          <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.7 }}
            className={`${fontH} text-3xl sm:text-4xl font-bold leading-tight mb-4`}>
            {t("mob.heroTitle1")}<br />
            <span className="bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-500 bg-clip-text text-transparent">
              {t("mob.heroTitle2")}
            </span>
          </motion.h1>

          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
            className="text-gray-300 text-base sm:text-lg max-w-2xl mx-auto mb-10 leading-relaxed">
            {t("mob.heroSub")}
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}
            className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/collections/stars"
              className="group bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold px-8 py-4 rounded-full hover:shadow-[0_0_30px_rgba(251,191,36,0.4)] transition-all text-lg">
              {t("mob.heroCta")} <span className="inline-block group-hover:translate-x-1 transition-transform">→</span>
            </Link>
            <a href="#how"
              className="border border-white/20 text-white px-8 py-4 rounded-full hover:border-white/40 hover:bg-white/5 transition-all text-lg">
              {t("mob.heroCtaSec")}
            </a>
          </motion.div>
        </motion.div>

        {/* Scroll hint */}
        <motion.div animate={{ y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 2 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 text-gray-500 flex flex-col items-center gap-1">
          <span className="text-xs">{t("mob.scroll")}</span>
          <ChevronDown className="w-4 h-4" />
        </motion.div>
      </section>

      {/* ═══════════════ SECTION 2 — The Magic Moment (Phone Mockup) ═══════════════ */}
      <section className="relative py-24 overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-yellow-400/20 to-transparent" />
        <div className="max-w-6xl mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
            {/* Phone Mockup */}
            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-50px" }}
              variants={{ hidden: { opacity: 0, x: isAr ? 40 : -40 }, visible: { opacity: 1, x: 0, transition: { duration: 0.8 } } }}
              className={`flex justify-center ${isAr ? "lg:order-2" : ""}`}>
              <div className="relative">
                {/* Glow behind phone */}
                <div className="absolute -inset-8 bg-yellow-400/10 rounded-full blur-3xl" />
                <div className="relative w-72 h-[580px] bg-gradient-to-b from-[#0d0d2b] to-[#1a1a4a] rounded-[42px] border-4 border-white/10 overflow-hidden shadow-[0_0_60px_rgba(0,0,0,0.8)]">
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-black rounded-b-2xl z-10" />
                  <div className="h-full flex flex-col">
                    <div className="flex justify-between px-6 pt-8 pb-2 text-xs text-gray-400">
                      <span>9:41</span><span>●●●</span>
                    </div>
                    {/* AR Sky simulation */}
                    <div className="flex-1 relative mx-4 rounded-2xl bg-[#04040e] overflow-hidden border border-white/10">
                      {mockStarPositions.map((s, i) => (
                        <motion.div key={i}
                          animate={{ opacity: [s.opacity * 0.5, s.opacity, s.opacity * 0.5] }}
                          transition={{ repeat: Infinity, duration: 2 + s.delay, delay: s.delay * 0.3 }}
                          className="absolute bg-white rounded-full"
                          style={{ top: s.top, left: s.left, width: s.size, height: s.size }} />
                      ))}
                      {/* Target star with pulse */}
                      <motion.div className="absolute top-[45%] left-[48%] -translate-x-1/2 -translate-y-1/2"
                        animate={{ scale: [1, 1.05, 1] }} transition={{ repeat: Infinity, duration: 3 }}>
                        <div className="w-20 h-20 rounded-full border-2 border-yellow-400/60 flex items-center justify-center">
                          <div className="w-16 h-16 rounded-full border border-yellow-400/30 flex items-center justify-center">
                            <motion.div animate={{ boxShadow: ["0 0 8px #fbbf24", "0 0 20px #fbbf24", "0 0 8px #fbbf24"] }}
                              transition={{ repeat: Infinity, duration: 2 }}
                              className="w-4 h-4 bg-yellow-400 rounded-full" />
                          </div>
                        </div>
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }}
                          className="absolute top-full left-1/2 -translate-x-1/2 mt-3 whitespace-nowrap">
                          <div className="bg-black/90 border border-yellow-400/30 rounded-lg px-3 py-1.5 text-center">
                            <div className="text-yellow-400 text-xs font-bold">✨ {t("mob.mockName")}</div>
                            <div className="text-gray-500 text-[10px]">Mag 4.2 · Auriga</div>
                          </div>
                        </motion.div>
                      </motion.div>
                      {/* Constellation lines */}
                      <svg className="absolute inset-0 w-full h-full opacity-20">
                        <line x1="20%" y1="15%" x2="35%" y2="30%" stroke="#6366f1" strokeWidth="0.5" />
                        <line x1="35%" y1="30%" x2="48%" y2="45%" stroke="#6366f1" strokeWidth="0.5" />
                        <line x1="65%" y1="20%" x2="75%" y2="40%" stroke="#6366f1" strokeWidth="0.5" />
                      </svg>
                      <div className="absolute bottom-3 left-3 flex items-center gap-1.5">
                        <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
                        <span className="text-xs text-green-400">{t("mob.mockAR")}</span>
                      </div>
                    </div>
                    <div className="p-4 text-center">
                      <div className="text-white font-bold text-sm">{t("mob.mockName")}</div>
                      <div className="text-yellow-400 text-[10px] font-mono tracking-wider">SR-2026-A3B7KX</div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Text Content */}
            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }}
              variants={stagger} className={isAr ? "lg:order-1 text-right" : ""}>
              <motion.div variants={fadeUp}
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-yellow-400/20 bg-yellow-400/5 text-yellow-400 text-xs mb-6">
                <Sparkles className="w-3 h-3" /> {t("mob.magicLabel")}
              </motion.div>
              <motion.h2 variants={fadeUp} className={`${fontH} text-2xl sm:text-3xl font-bold mb-4 leading-tight`}>
                {t("mob.magicTitle1")}<br />
                <span className="text-yellow-400">{t("mob.magicTitle2")}</span>
              </motion.h2>
              <motion.p variants={fadeUp} className="text-gray-400 text-base leading-relaxed mb-8">
                {t("mob.magicDesc")}
              </motion.p>

              {/* 3 key points */}
              <motion.div variants={stagger} className="space-y-4 mb-8">
                {[1, 2, 3].map(n => (
                  <motion.div key={n} variants={fadeUp}
                    className={`flex items-start gap-3 ${isAr ? "flex-row-reverse text-right" : ""}`}>
                    <div className="w-6 h-6 rounded-full bg-yellow-400/10 flex items-center justify-center shrink-0 mt-0.5">
                      <Star className="w-3 h-3 text-yellow-400" />
                    </div>
                    <p className="text-gray-300 text-sm">{t(`mob.magicPoint${n}`)}</p>
                  </motion.div>
                ))}
              </motion.div>

              <motion.div variants={fadeUp}>
                <Link href="/collections/stars"
                  className="inline-flex items-center gap-2 bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold px-6 py-3 rounded-full hover:shadow-[0_0_20px_rgba(251,191,36,0.4)] transition-all">
                  {t("mob.magicCta")} →
                </Link>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ═══════════════ SECTION 3 — How to Use (Journey) ═══════════════ */}
      <section id="how" className="relative py-24 bg-gradient-to-b from-transparent via-indigo-950/20 to-transparent">
        <div className="max-w-5xl mx-auto px-4 text-center">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={stagger}>
            <motion.div variants={fadeUp}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/10 bg-white/5 text-gray-400 text-xs mb-4">
              {t("mob.howLabel")}
            </motion.div>
            <motion.h2 variants={fadeUp} className={`${fontH} text-2xl sm:text-3xl font-bold mb-4`}>
              {t("mob.howTitle")}
            </motion.h2>
            <motion.p variants={fadeUp} className="text-gray-400 max-w-xl mx-auto mb-16">
              {t("mob.howSub")}
            </motion.p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8 relative">
            {/* Connecting line */}
            <div className="hidden md:block absolute top-16 left-[16.5%] right-[16.5%] h-px bg-gradient-to-r from-yellow-400/20 via-yellow-400/40 to-yellow-400/20" />

            {[1, 2, 3].map((n, i) => (
              <motion.div key={n} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ delay: i * 0.2 }}
                className="relative group">
                <div className="bg-white/[0.03] border border-white/10 rounded-3xl p-8 hover:border-yellow-400/20 transition-all duration-500 hover:bg-white/[0.05]">
                  <div className="w-12 h-12 bg-gradient-to-br from-yellow-400/20 to-amber-400/10 rounded-2xl flex items-center justify-center text-yellow-400 font-bold text-xl mb-6 mx-auto border border-yellow-400/20 group-hover:shadow-[0_0_15px_rgba(251,191,36,0.2)] transition-shadow">
                    {n}
                  </div>
                  <h3 className={`${fontH} font-semibold text-lg mb-3`}>{t(`mob.howStep${n}Title`)}</h3>
                  <p className="text-gray-400 text-sm leading-relaxed">{t(`mob.howStep${n}Desc`)}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════ SECTION 4 — Features Grid ═══════════════ */}
      <section className="relative py-24">
        <div className="max-w-6xl mx-auto px-4">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={stagger}
            className="text-center mb-16">
            <motion.div variants={fadeUp}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/10 bg-white/5 text-gray-400 text-xs mb-4">
              {t("mob.featLabel")}
            </motion.div>
            <motion.h2 variants={fadeUp} className={`${fontH} text-2xl sm:text-3xl font-bold mb-4`}>
              {t("mob.featTitle")}
            </motion.h2>
            <motion.p variants={fadeUp} className="text-gray-400 max-w-xl mx-auto">
              {t("mob.featSub")}
            </motion.p>
          </motion.div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <motion.div key={f.key} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ delay: i * 0.1 }}
                className={`group bg-gradient-to-br ${f.color} border ${f.border} rounded-2xl p-6 hover:scale-[1.02] transition-all duration-300`}>
                <div className={`w-12 h-12 rounded-xl bg-black/30 flex items-center justify-center mb-4 ${f.iconColor}`}>
                  <f.icon className="w-6 h-6" />
                </div>
                <h3 className={`${fontH} font-semibold text-lg mb-2`}>{t(`mob.feat.${f.key}.title`)}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{t(`mob.feat.${f.key}.desc`)}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════ SECTION 5 — Imagine Moment ═══════════════ */}
      <section className="relative py-24 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-purple-950/10 to-transparent" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-purple-500/5 blur-[100px]" />

        <div className="relative max-w-3xl mx-auto px-4 text-center">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={stagger}>
            <motion.div variants={fadeUp} className="text-5xl mb-8">🌌</motion.div>
            <motion.h2 variants={fadeUp}
              className={`${fontH} text-2xl sm:text-3xl font-bold mb-5 leading-tight`}>
              {t("mob.imagineTitle")}
            </motion.h2>
            <motion.p variants={fadeUp}
              className="text-gray-300 text-base sm:text-lg leading-relaxed mb-10 max-w-2xl mx-auto">
              {t("mob.imagineDesc")}
            </motion.p>

            {/* Trust signals */}
            <motion.div variants={fadeUp}
              className="flex flex-wrap justify-center gap-6 mb-10">
              {[
                { icon: Shield, text: t("mob.trust1") },
                { icon: Globe, text: t("mob.trust2") },
                { icon: Star, text: t("mob.trust3") },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-2 text-gray-400 text-sm">
                  <item.icon className="w-4 h-4 text-yellow-400/60" />
                  {item.text}
                </div>
              ))}
            </motion.div>

            <motion.div variants={fadeUp}>
              <Link href="/collections/stars"
                className="group inline-flex items-center gap-3 bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold px-8 py-3.5 rounded-full text-base hover:shadow-[0_0_40px_rgba(251,191,36,0.3)] transition-all">
                {t("mob.imagineCta")} <span className="group-hover:translate-x-1 transition-transform">★</span>
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ═══════════════ SECTION 6 — Final CTA ═══════════════ */}
      <section className="relative py-20">
        <div className="max-w-4xl mx-auto px-4">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
            className="relative overflow-hidden rounded-3xl border border-white/10">
            {/* Gradient background */}
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-950/80 via-purple-950/60 to-[#04040e]" />
            <div className="absolute top-0 right-0 w-64 h-64 bg-yellow-400/5 rounded-full blur-3xl" />

            <div className="relative p-8 sm:p-12 md:p-16 text-center">
              <motion.div animate={{ rotate: [0, 5, -5, 0] }} transition={{ repeat: Infinity, duration: 6, ease: "easeInOut" }}
                className="text-4xl mb-6">⭐</motion.div>
              <h2 className={`${fontH} text-2xl sm:text-3xl font-bold mb-4`}>
                {t("mob.ctaTitle")}
              </h2>
              <p className="text-gray-400 text-base max-w-lg mx-auto mb-8">
                {t("mob.ctaSub")}
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link href="/collections/stars"
                  className="bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold px-7 py-3.5 rounded-full hover:shadow-[0_0_30px_rgba(251,191,36,0.4)] transition-all text-base">
                  {t("mob.ctaBtn")}
                </Link>
                <Link href="/sky-view"
                  className="border border-white/20 text-white px-7 py-3.5 rounded-full hover:border-white/40 hover:bg-white/5 transition-all text-base">
                  {t("mob.ctaSky")}
                </Link>
              </div>
              <p className="text-gray-500 text-xs mt-6 flex items-center justify-center gap-2">
                <Shield className="w-3 h-3" /> {t("mob.ctaGuarantee")}
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
