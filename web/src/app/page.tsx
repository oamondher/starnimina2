"use client";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { Star, Package, Telescope, MapPin, Gift, ShieldCheck, Sparkles,
  ArrowRight, ChevronDown, Eye, Smartphone, Award, Globe, Heart,
} from "lucide-react";
import Image from "next/image";
import { PACKAGES } from "@/lib/packages";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import StarField from "@/components/StarField";
import ReviewCard from "@/components/ReviewCard";
import PackageCard from "@/components/PackageCard";
import VideoShowcase from "@/components/VideoShowcase";
import { useI18n } from "@/lib/i18n";

const REVIEWS = [
  { name: "Sarah M.", rating: 5, content: "My husband was absolutely speechless! The certificate is gorgeous and knowing we have a star named after us is incredible.", occasion: "Anniversary" },
  { name: "James K.", rating: 5, content: "Got this for my daughter's birthday. She couldn't stop crying happy tears. The app even helped her find the star the same night!", occasion: "Birthday" },
  { name: "Michael R.", rating: 5, content: "Named a star for my late mother. The certificate now hangs in our living room. A beautiful way to remember her.", occasion: "Memorial" },
  { name: "Clara N.", rating: 5, content: "I've given many gifts but this one stands out every time. The personalized message on the certificate was a perfect touch.", occasion: "Birthday" },
  { name: "Amira B.", rating: 5, content: "Parfait pour un cadeau original. La qualité du certificat est superbe et la livraison était rapide.", occasion: "Wedding" },
  { name: "Tom H.", rating: 5, content: "Super easy to order, received the PDF within minutes. The physical set arrived beautifully packaged. 10/10!", occasion: "Christmas" },
];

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
      <Navbar />

      {/* ═══════════ HERO ═══════════ */}
      <section ref={heroRef} className="relative z-10 flex flex-col items-center justify-center min-h-screen px-4 text-center">
        {/* ── Cinematic video background ── */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <video
            autoPlay muted loop playsInline
            className="absolute inset-0 w-full h-full object-cover opacity-50"
          >
            <source src="/media/backgroundvid.mp4" type="video/mp4" />
          </video>
          {/* Gradient overlays for readability */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#060612]/70 via-[#060612]/40 to-[#060612]" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#060612]/50 via-transparent to-[#060612]/50" />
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

          {/* Main headline */}
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.3 }}
            className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-bold leading-[1.05] mb-6 tracking-tight`}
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
            className="text-gray-300/90 text-lg sm:text-xl md:text-2xl mb-8 max-w-3xl mx-auto leading-relaxed"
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
              className="group relative inline-flex items-center justify-center gap-2 bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold px-10 py-4 rounded-full text-lg overflow-hidden transition-all hover:shadow-[0_0_50px_rgba(251,191,36,0.5)] hover:scale-[1.02] active:scale-[0.98]">
              <span className="absolute inset-0 bg-gradient-to-r from-yellow-300 to-amber-300 opacity-0 group-hover:opacity-100 transition-opacity" />
              <span className="relative flex items-center gap-2">
                {t("hero.cta1")}
                <ArrowRight className={`w-5 h-5 group-hover:translate-x-1 transition-transform ${isAr ? 'rotate-180' : ''}`} />
              </span>
            </Link>
            <Link href="/lookup"
              className="group inline-flex items-center justify-center gap-2 border border-white/20 text-white px-8 py-4 rounded-full text-lg backdrop-blur-sm hover:bg-white/10 hover:border-white/30 transition-all">
              <Telescope className="w-5 h-5 group-hover:rotate-12 transition-transform" />
              {t("hero.cta2")}
            </Link>
          </motion.div>

          {/* Stats row */}
          <div
            className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto"
          >
            {[
              { label: t("stats.customers"), value: "500,000+", icon: Heart },
              { label: t("stats.reviews"), value: "10,000+", icon: Star },
              { label: t("stats.experience"), value: "12+", icon: Award },
              { label: t("stats.countries"), value: "150+", icon: Globe },
            ].map((stat) => (
              <div
                key={stat.label}
                className="relative group bg-white/[0.04] backdrop-blur-sm rounded-2xl p-5 border border-white/[0.08] hover:border-yellow-400/20 transition-colors overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-b from-yellow-400/[0.03] to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <stat.icon className="w-5 h-5 text-yellow-400/60 mb-2" />
                <div className="text-2xl md:text-3xl font-bold text-white">{stat.value}</div>
                <div className="text-gray-500 text-xs mt-1 uppercase tracking-wider">{stat.label}</div>
              </div>
            ))}
          </div>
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

      {/* ═══════════ HOW IT WORKS ═══════════ */}
      <section className="py-16 md:py-20 px-4 relative z-10">
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: "linear-gradient(to bottom, transparent, rgba(6,6,18,0.5) 20%, rgba(6,6,18,0.5) 80%, transparent)" }} />
        <div className="max-w-6xl mx-auto relative z-10">
          <div className="text-center mb-12">
            <p className="text-yellow-400 text-sm font-semibold tracking-widest uppercase mb-3">{t("hiw.label")}</p>
            <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-4xl md:text-5xl font-bold mb-4`}>{t("hiw.title")}</h2>
            <p className="text-gray-400 text-lg max-w-xl mx-auto">{t("hiw.subtitle")}</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 md:gap-12">
            {[
              { step: "01", icon: Star, title: t("hiw.step1.title"), desc: t("hiw.step1.desc"), color: "yellow" },
              { step: "02", icon: Sparkles, title: t("hiw.step2.title"), desc: t("hiw.step2.desc"), color: "blue" },
              { step: "03", icon: Eye, title: t("hiw.step3.title"), desc: t("hiw.step3.desc"), color: "purple" },
            ].map((item, i) => (
              <div
                key={item.step}
                className="relative group"
              >
                {/* Connector line */}
                {i < 2 && (
                  <div className="hidden md:block absolute top-12 left-[calc(100%+0.5rem)] w-[calc(100%-1rem)] h-px bg-gradient-to-r from-white/10 to-transparent" />
                )}
                <div className="bg-white/[0.03] backdrop-blur-sm rounded-2xl p-8 border border-white/[0.06] hover:border-white/15 transition-all relative overflow-hidden">
                  <div className="absolute top-0 right-0 text-[120px] font-bold leading-none text-white/[0.02] font-playfair select-none">
                    {item.step}
                  </div>
                  <div className={`inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-6 ${
                    item.color === "yellow" ? "bg-yellow-400/10 border border-yellow-400/20" :
                    item.color === "blue" ? "bg-blue-400/10 border border-blue-400/20" :
                    "bg-purple-400/10 border border-purple-400/20"
                  }`}>
                    <item.icon className={`w-7 h-7 ${
                      item.color === "yellow" ? "text-yellow-400" :
                      item.color === "blue" ? "text-blue-400" : "text-purple-400"
                    }`} />
                  </div>
                  <h3 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-xl font-bold mb-3`}>{item.title}</h3>
                  <p className="text-gray-400 leading-relaxed text-sm">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════ WHY US ═══════════ */}
      <section className="py-16 md:py-20 px-4 relative z-10">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-yellow-400 text-sm font-semibold tracking-widest uppercase mb-3">{t("why.label")}</p>
            <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-4xl md:text-5xl font-bold mb-4`}>{t("why.title")}</h2>
            <p className="text-gray-400 text-lg max-w-xl mx-auto">{t("why.subtitle")}</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { icon: MapPin, title: t("why.visible.title"), desc: t("why.visible.desc"), accent: "from-blue-600/20 to-cyan-600/10" },
              { icon: ShieldCheck, title: t("why.registry.title"), desc: t("why.registry.desc"), accent: "from-emerald-600/20 to-green-600/10" },
              { icon: Package, title: t("why.delivery.title"), desc: t("why.delivery.desc"), accent: "from-amber-600/20 to-yellow-600/10" },
              { icon: Sparkles, title: t("why.ar.title"), desc: t("why.ar.desc"), accent: "from-purple-600/20 to-violet-600/10" },
            ].map((item, i) => (
              <div
                key={item.title}
                className="group relative bg-white/[0.03] rounded-2xl p-7 border border-white/[0.06] hover:border-yellow-400/20 transition-all overflow-hidden"
              >
                <div className={`absolute inset-0 bg-gradient-to-b ${item.accent} opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />
                <div className="relative z-10">
                  <item.icon className="w-10 h-10 text-yellow-400 mb-5" />
                  <h3 className="font-semibold text-lg mb-2">{item.title}</h3>
                  <p className="text-gray-400 text-sm leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════ PACKAGES ═══════════ */}
      <section id="packages" className="py-16 md:py-20 px-4 relative z-10">
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: "radial-gradient(ellipse at center, rgba(251,191,36,0.04) 0%, transparent 60%)" }} />
        <div className="max-w-6xl mx-auto relative z-10">
          <div className="text-center mb-12">
            <p className="text-yellow-400 text-sm font-semibold tracking-widest uppercase mb-3">{t("pkg.label")}</p>
            <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-4xl md:text-5xl font-bold mb-4`}>{t("pkg.title")}</h2>
            <p className="text-gray-400 text-lg max-w-xl mx-auto">{t("pkg.subtitle")}</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {Object.values(PACKAGES).map((pkg, i) => (
              <PackageCard key={pkg.id} pkg={pkg} index={i} />
            ))}
          </div>

          <p className="text-center text-gray-500 text-sm mt-10 flex items-center justify-center gap-3 flex-wrap">
            <span className="flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-emerald-400" /> {t("pkg.guarantee")}</span>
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
            <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-4xl md:text-5xl font-bold mb-4`}>{t("incl.title")}</h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { emoji: "📜", image: null, title: t("incl.cert.title"), desc: t("incl.cert.desc") },
              { emoji: null, image: "/media/Gemini_Generated_Image_l11h4jl11h4jl11h.png", title: t("incl.card.title"), desc: t("incl.card.desc") },
              { emoji: null, image: "/media/unnamed.jpg", title: t("incl.app.title"), desc: t("incl.app.desc") },
              { emoji: null, image: "/media/prodacut.jpeg", title: t("incl.gift.title"), desc: t("incl.gift.desc") },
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

      {/* ═══════════ VIDEO SHOWCASE ═══════════ */}
      <VideoShowcase />

      {/* ═══════════ APP SECTION ═══════════ */}
      <section className="py-16 md:py-20 px-4 relative z-10 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: "radial-gradient(ellipse at 70% 50%, rgba(99,102,241,0.06) 0%, transparent 60%)" }} />
        <div className="max-w-6xl mx-auto relative z-10">
          <div className="grid md:grid-cols-2 gap-10 items-center">
            <div>
              <p className="text-yellow-400 text-sm font-semibold tracking-widest uppercase mb-3">{t("app.label")}</p>
              <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-4xl md:text-5xl font-bold mb-6`}>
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
              <div className="flex gap-3 mt-8">
                <a href="#" className="inline-flex items-center gap-2 bg-white text-black px-6 py-3 rounded-xl font-semibold hover:bg-gray-100 hover:scale-[1.02] active:scale-[0.98] transition-all text-sm">
                  <span className="text-lg">🍎</span> {t("app.appStore")}
                </a>
                <a href="#" className="inline-flex items-center gap-2 bg-white text-black px-6 py-3 rounded-xl font-semibold hover:bg-gray-100 hover:scale-[1.02] active:scale-[0.98] transition-all text-sm">
                  <span className="text-lg">▶</span> {t("app.googlePlay")}
                </a>
              </div>
            </div>

            <div className="flex justify-center">
              <div className="relative">
                {/* Phone glow */}
                <div className="absolute -inset-8 bg-gradient-to-b from-indigo-500/10 to-purple-500/10 rounded-[60px] blur-2xl" />
                <div className="relative w-64 h-[500px] bg-gradient-to-b from-[#0a0e28] to-[#0d0520] rounded-[40px] border-2 border-white/15 flex flex-col items-center justify-center overflow-hidden shadow-2xl">
                  {/* Notch */}
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-28 h-6 bg-black rounded-b-2xl" />
                  {/* Star-map preview */}
                  <Image
                    src="/media/star-map-preview.png"
                    alt="Star Map Preview"
                    width={256}
                    height={500}
                    className="w-full h-full object-cover opacity-80"
                  />
                  {/* Overlay with app info */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0a0e28] via-transparent to-[#0a0e28]/60 flex flex-col items-center justify-end p-6">
                    <div className="text-center w-full">
                      <div className="relative inline-block">
                        <div className="text-4xl mb-1">🌟</div>
                        <div className="absolute -inset-3 bg-yellow-400/20 rounded-full blur-xl -z-10" />
                      </div>
                      <div className="text-white font-bold text-lg mt-2 mb-1 font-playfair">Your Star</div>
                      <div className="text-yellow-400 font-mono text-xs mb-4 bg-yellow-400/10 rounded-full px-3 py-1 inline-block">SR-2026-AB4XYZ</div>
                      <div className="space-y-1 text-xs text-gray-300">
                        <div className="flex justify-between py-1 border-b border-white/5">
                          <span className="text-gray-500">RA</span>
                          <span className="font-mono">5h 35m 17s</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-white/5">
                          <span className="text-gray-500">Dec</span>
                          <span className="font-mono">+45° 28&apos;</span>
                        </div>
                      </div>
                      <div className="mt-3 py-2 px-3 bg-yellow-400/10 border border-yellow-400/20 rounded-xl text-yellow-300 text-xs font-semibold">
                        ★ Rising at 21:34 tonight
                      </div>
                      <div className="mt-2 py-1.5 px-3 bg-indigo-500/10 border border-indigo-400/20 rounded-xl text-indigo-300 text-xs">
                        📍 Open AR Finder →
                      </div>
                    </div>
                  </div>
                </div>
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
            <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-4xl md:text-5xl font-bold mb-4`}>
              {t("reviews.title")}
            </h2>
            <p className="text-gray-400 text-lg">{t("reviews.subtitle")}</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {REVIEWS.map((review, i) => <ReviewCard key={i} review={review} index={i} />)}
          </div>
        </div>
      </section>

      {/* ═══════════ CTA ═══════════ */}
      <section className="py-16 md:py-20 px-4 relative z-10">
        <div className="max-w-4xl mx-auto">
          <div
            className="relative rounded-3xl p-10 md:p-14 text-center overflow-hidden"
          >
            {/* Gradient background */}
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-950/60 via-purple-950/40 to-blue-950/60 border border-white/[0.08] rounded-3xl" />
            <div className="absolute inset-0 pointer-events-none"
              style={{ background: "radial-gradient(circle at 50% 30%, rgba(251,191,36,0.08) 0%, transparent 50%)" }} />
            <div className="relative z-10">
              <div className="relative inline-block mb-6">
                <span className="text-6xl">⭐</span>
                <div className="absolute -inset-6 bg-yellow-400/15 rounded-full blur-2xl -z-10" />
              </div>
              <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-4xl md:text-5xl font-bold mb-4`}>{t("cta.title")}</h2>
              <p className="text-gray-300 mb-8 text-lg max-w-lg mx-auto">
                {t("cta.subtitle")}
              </p>
              <Link href="/collections/stars"
                className="group inline-flex items-center gap-2 bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold px-12 py-4 rounded-full text-lg hover:shadow-[0_0_50px_rgba(251,191,36,0.5)] hover:scale-[1.02] active:scale-[0.98] transition-all">
                <Gift className="w-5 h-5" />
                {t("cta.button")}
                <ArrowRight className={`w-5 h-5 group-hover:translate-x-1 transition-transform ${isAr ? 'rotate-180' : ''}`} />
              </Link>
              <p className="mt-5 text-gray-500 text-sm flex items-center justify-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400/60" />
                {t("cta.guarantee")}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════ FAQ ═══════════ */}
      <section className="py-16 md:py-20 px-4 relative z-10">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-10">
            <p className="text-yellow-400 text-sm font-semibold tracking-widest uppercase mb-3">{t("faq.label")}</p>
            <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-4xl md:text-5xl font-bold`}>{t("faq.title")}</h2>
          </div>

          <div className="space-y-3">
            {[
              { q: t("faq.q1"), a: t("faq.a1") },
              { q: t("faq.q2"), a: t("faq.a2") },
              { q: t("faq.q3"), a: t("faq.a3") },
              { q: t("faq.q4"), a: t("faq.a4") },
              { q: t("faq.q5"), a: t("faq.a5") },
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
