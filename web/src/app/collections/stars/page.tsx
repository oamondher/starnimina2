"use client";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  Check, Star, Sparkles, ShieldCheck, Truck, ArrowRight,
  Eye, Telescope, Smartphone, Package, Gift, Clock,
  Zap, Heart, Crown, ChevronDown,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import StarField from "@/components/StarField";
import ReviewCard from "@/components/ReviewCard";
import { PACKAGES, PackageType } from "@/lib/packages";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const REVIEWS = [
  { name: "Sarah M.", rating: 5, content: "My husband was absolutely speechless! The certificate is gorgeous and knowing we have a star named after us is incredible.", occasion: "Anniversary" },
  { name: "James K.", rating: 5, content: "Got this for my daughter's birthday. She couldn't stop crying happy tears. The app even helped her find the star the same night!", occasion: "Birthday" },
  { name: "Michael R.", rating: 5, content: "Named a star for my late mother. The certificate now hangs in our living room. A beautiful way to remember her.", occasion: "Memorial" },
];

const fadeUp = { hidden: { opacity: 0, y: 30 }, visible: { opacity: 1, y: 0 } };
const stagger = { visible: { transition: { staggerChildren: 0.1 } } };

/* ─── Delivery date helper ─── */
function getDeliveryDate() {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/* ─── Product Card (collection-style) ─── */
function ProductCard({
  pkg,
  index,
}: {
  pkg: (typeof PACKAGES)[PackageType];
  index: number;
}) {
  const { t, lang, formatPrice, dir } = useI18n();
  const isAr = lang === "ar";
  const isPopular = pkg.badge === "MOST POPULAR";
  const isPremium = pkg.badge === "PREMIUM";

  const name = t(`pkg.${pkg.id}.name`);
  const tagline = t(`pkg.${pkg.id}.tagline`);
  const deliveryDate = getDeliveryDate();

  // What makes this special
  const specialKeys: Record<string, string[]> = {
    standard: ["col.std.s1", "col.std.s2", "col.std.s3"],
    constellation: ["col.con.s1", "col.con.s2", "col.con.s3"],
    binary: ["col.bin.s1", "col.bin.s2", "col.bin.s3"],
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6, delay: index * 0.15 }}
      dir={dir}
      className={cn(
        "relative group flex flex-col rounded-3xl overflow-hidden border transition-all duration-500",
        isPopular
          ? "border-yellow-400/50 bg-gradient-to-b from-yellow-400/[0.08] via-[#0c0c24] to-[#0c0c24] shadow-[0_0_60px_rgba(251,191,36,0.12)] scale-[1.02] z-10"
          : isPremium
          ? "border-purple-400/30 bg-gradient-to-b from-purple-400/[0.06] via-[#0c0c24] to-[#0c0c24] hover:border-purple-400/50"
          : "border-white/10 bg-[#0c0c24] hover:border-white/25"
      )}
    >
      {/* Badge */}
      {pkg.badge && (
        <div className={cn(
          "absolute top-4 left-1/2 -translate-x-1/2 z-10 px-5 py-1.5 rounded-full text-xs font-bold tracking-wider shadow-lg",
          isPopular
            ? "bg-gradient-to-r from-yellow-400 to-amber-400 text-black"
            : "bg-gradient-to-r from-purple-500 to-violet-500 text-white"
        )}>
          {isPopular ? t("col.recommended") : t("col.premium")}
        </div>
      )}

      {/* Image area */}
      <div className="relative pt-12 pb-6 px-8 flex justify-center">
        <div className="relative">
          <div className={cn(
            "absolute -inset-6 rounded-full blur-3xl opacity-30",
            isPopular ? "bg-yellow-400/20" : isPremium ? "bg-purple-400/20" : "bg-blue-400/15"
          )} />
          <div className="relative text-8xl">
            {pkg.id === "standard" ? "⭐" : pkg.id === "constellation" ? "✨" : "💫"}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col px-8 pb-8">
        {/* Name & Price */}
        <div className="text-center mb-6">
          <h3 className={cn(
            "text-2xl font-bold mb-1",
            isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair"
          )}>
            {name}
          </h3>
          <p className="text-gray-400 text-sm mb-4">{tagline}</p>

          {/* Price block */}
          <div className="flex items-center justify-center gap-3 mb-1">
            <span className="text-gray-500 line-through text-lg">{formatPrice(pkg.originalPrice)}</span>
            <span className={cn(
              "text-xs font-bold px-2 py-0.5 rounded-full",
              isPopular ? "bg-yellow-400/20 text-yellow-400" : isPremium ? "bg-purple-400/20 text-purple-300" : "bg-emerald-400/20 text-emerald-400"
            )}>
              {t("col.specialOffer")} - {t("pkg.save")} {pkg.discount}
            </span>
          </div>
          <div className={cn(
            "text-5xl font-bold",
            isPopular ? "text-yellow-400" : isPremium ? "text-purple-300" : "text-white"
          )}>
            {formatPrice(pkg.price)}
          </div>
        </div>

        {/* Feature list */}
        <ul className="space-y-2.5 mb-6 flex-1">
          {pkg.features.map((f, i) => (
            <li key={i} className="flex items-start gap-2.5 text-sm text-gray-300">
              <Check className={cn(
                "w-4 h-4 shrink-0 mt-0.5",
                isPopular ? "text-yellow-400" : isPremium ? "text-purple-400" : "text-emerald-400"
              )} />
              {f}
            </li>
          ))}
        </ul>

        {/* What makes it special */}
        {specialKeys[pkg.id] && (
          <div className={cn(
            "rounded-xl p-4 mb-6 border",
            isPopular
              ? "bg-yellow-400/5 border-yellow-400/15"
              : isPremium
              ? "bg-purple-400/5 border-purple-400/15"
              : "bg-white/[0.02] border-white/5"
          )}>
            <p className={cn(
              "text-xs font-semibold uppercase tracking-wider mb-2",
              isPopular ? "text-yellow-400" : isPremium ? "text-purple-300" : "text-gray-400"
            )}>
              {isPopular ? t("col.whyPopular") : t("col.whySpecial")}
            </p>
            <ul className="space-y-1.5">
              {specialKeys[pkg.id].map((key) => (
                <li key={key} className="flex items-center gap-2 text-xs text-gray-300">
                  <Sparkles className="w-3 h-3 text-yellow-400/60" />
                  {t(key)}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Delivery info */}
        <div className="flex items-center gap-2 text-xs text-gray-500 mb-4 justify-center">
          <Truck className="w-3.5 h-3.5" />
          <span>{t("col.delivery")}: <span className="text-gray-300">{t("col.before")} {deliveryDate}</span></span>
        </div>

        <p className="text-center text-xs text-emerald-400/80 mb-4 flex items-center justify-center gap-1.5">
          <Zap className="w-3 h-3" />
          {t("col.digitalPdf")}
        </p>

        {/* CTA */}
        <Link
          href={`/order?package=${pkg.id}`}
          className={cn(
            "w-full flex items-center justify-center gap-2 py-4 rounded-xl font-bold text-lg transition-all active:scale-[0.98]",
            isPopular
              ? "bg-gradient-to-r from-yellow-400 to-amber-400 text-black hover:shadow-[0_0_40px_rgba(251,191,36,0.4)] hover:scale-[1.02]"
              : isPremium
              ? "bg-gradient-to-r from-purple-500 to-violet-500 text-white hover:shadow-[0_0_40px_rgba(168,85,247,0.3)] hover:scale-[1.02]"
              : "border-2 border-yellow-400/50 text-yellow-400 hover:bg-yellow-400/10 hover:scale-[1.02]"
          )}
        >
          {t("col.nameAStar")}
          <ArrowRight className={cn("w-5 h-5", isAr && "rotate-180")} />
        </Link>
      </div>
    </motion.div>
  );
}

/* ================================================================
   MAIN PAGE
   ================================================================ */
export default function StarsCollectionPage() {
  const { t, lang, dir, formatPrice } = useI18n();
  const isAr = lang === "ar";

  return (
    <div className="relative min-h-screen" dir={dir}>
      <StarField />
      <Navbar />

      {/* ═══════ Hero ═══════ */}
      <section className="relative pt-32 pb-16 text-center px-4 overflow-hidden">
        {/* Background accents */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[900px] h-[500px]"
            style={{ background: "radial-gradient(ellipse, rgba(251,191,36,0.06) 0%, transparent 65%)" }} />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="relative z-10 max-w-4xl mx-auto"
        >
          {/* Top bar */}
          <div className="flex flex-wrap items-center justify-center gap-4 mb-8">
            <span className="inline-flex items-center gap-1.5 bg-yellow-400/10 border border-yellow-400/20 rounded-full px-4 py-1.5 text-yellow-400 text-xs font-semibold">
              <Gift className="w-3.5 h-3.5" /> {t("col.fullGiftSet")}
            </span>
            <span className="inline-flex items-center gap-1.5 bg-emerald-400/10 border border-emerald-400/20 rounded-full px-4 py-1.5 text-emerald-400 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" /> {t("col.bestPrice")}
            </span>
          </div>

          <h1 className={cn(
            "text-5xl sm:text-6xl md:text-7xl font-bold mb-6",
            isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair"
          )}>
            {t("col.heroTitle")}
          </h1>
          <p className="text-gray-300 text-lg md:text-xl max-w-2xl mx-auto leading-relaxed mb-8">
            {t("col.heroSubtitle")}
          </p>

          {/* Trust stats */}
          <div className="flex flex-wrap justify-center gap-6 text-sm text-gray-400">
            <span className="flex items-center gap-1.5">
              <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" /> {t("col.stat1")}
            </span>
            <span className="text-white/10">|</span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" /> {t("col.stat2")}
            </span>
            <span className="text-white/10">|</span>
            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-blue-400" /> {t("col.stat3")}
            </span>
          </div>
        </motion.div>
      </section>

      {/* ═══════ Product Cards ═══════ */}
      <section className="relative max-w-7xl mx-auto px-4 pb-28">
        <div className="grid md:grid-cols-3 gap-6 lg:gap-8 items-start">
          {(Object.values(PACKAGES) as (typeof PACKAGES)[PackageType][]).map((pkg, i) => (
            <ProductCard key={pkg.id} pkg={pkg} index={i} />
          ))}
        </div>

        {/* Trust line */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="flex flex-wrap items-center justify-center gap-4 mt-10 text-sm text-gray-500"
        >
          <span className="flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-emerald-400" /> {t("pkg.guarantee")}</span>
          <span className="text-white/10">·</span>
          <span>{t("pkg.sameDay")}</span>
          <span className="text-white/10">·</span>
          <span>{t("pkg.freeReturns")}</span>
        </motion.div>
      </section>

      {/* ═══════ All Offers Include ═══════ */}
      <section className="py-24 px-4 relative">
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: "linear-gradient(to bottom, transparent, rgba(6,6,18,0.6) 20%, rgba(6,6,18,0.6) 80%, transparent)" }} />
        <div className="max-w-6xl mx-auto relative z-10">
          <motion.div
            initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-80px" }} variants={stagger}
            className="text-center mb-16"
          >
            <motion.p variants={fadeUp} className="text-yellow-400 text-sm font-semibold tracking-widest uppercase mb-3">{t("col.includesLabel")}</motion.p>
            <motion.h2 variants={fadeUp} className={cn("text-4xl md:text-5xl font-bold mb-5", isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair")}>
              {t("col.includesTitle")}
            </motion.h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                img: "/media/star-map-preview.png",
                icon: Star,
                title: t("incl.cert.title"),
                desc: t("incl.cert.desc"),
              },
              {
                img: "/media/hero-image.png",
                icon: Smartphone,
                title: t("incl.app.title"),
                desc: t("incl.app.desc"),
              },
              {
                img: null,
                icon: Package,
                title: t("incl.gift.title"),
                desc: t("incl.gift.desc"),
                emoji: "📦",
              },
            ].map((item, i) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
                className="group bg-white/[0.03] rounded-2xl border border-white/[0.06] hover:border-white/15 transition-all overflow-hidden"
              >
                {/* Image or emoji */}
                <div className="relative h-48 overflow-hidden bg-gradient-to-b from-white/[0.02] to-transparent">
                  {item.img ? (
                    <Image
                      src={item.img}
                      alt={item.title}
                      fill
                      className="object-cover opacity-60 group-hover:opacity-80 group-hover:scale-105 transition-all duration-700"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <span className="text-7xl group-hover:scale-110 transition-transform">{item.emoji}</span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0c0c24] to-transparent" />
                  <div className="absolute bottom-4 left-4">
                    <div className="w-10 h-10 rounded-xl bg-yellow-400/10 border border-yellow-400/20 flex items-center justify-center">
                      <item.icon className="w-5 h-5 text-yellow-400" />
                    </div>
                  </div>
                </div>
                <div className="p-6">
                  <h3 className={cn("text-lg font-bold mb-2", isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair")}>{item.title}</h3>
                  <p className="text-gray-400 text-sm leading-relaxed">{item.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════ Star Finder App ═══════ */}
      <section className="py-24 px-4 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: "radial-gradient(ellipse at 70% 50%, rgba(99,102,241,0.05) 0%, transparent 60%)" }} />
        <div className="max-w-6xl mx-auto relative z-10">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <motion.div initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
              <p className="text-yellow-400 text-sm font-semibold tracking-widest uppercase mb-3">{t("col.appLabel")}</p>
              <h2 className={cn("text-4xl md:text-5xl font-bold mb-6", isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair")}>
                {t("col.appTitle")}
              </h2>
              <p className="text-gray-400 mb-8 leading-relaxed">{t("col.appDesc")}</p>

              <div className="space-y-4 mb-8">
                {[
                  { icon: Telescope, title: t("col.appFeat1"), desc: t("col.appFeat1Desc") },
                  { icon: Eye, title: t("col.appFeat2"), desc: t("col.appFeat2Desc") },
                  { icon: Heart, title: t("col.appFeat3"), desc: t("col.appFeat3Desc") },
                ].map((f) => (
                  <div key={f.title} className="flex gap-4 items-start p-3 rounded-xl bg-white/[0.02] border border-white/[0.04] hover:border-white/10 transition-all">
                    <div className="w-9 h-9 rounded-lg bg-yellow-400/10 border border-yellow-400/20 flex items-center justify-center shrink-0">
                      <f.icon className="w-4 h-4 text-yellow-400" />
                    </div>
                    <div>
                      <div className="font-semibold text-sm text-white">{f.title}</div>
                      <div className="text-gray-500 text-xs">{f.desc}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-3">
                <a href="#" className="inline-flex items-center gap-2 bg-white text-black px-5 py-2.5 rounded-xl font-semibold hover:bg-gray-100 hover:scale-[1.02] active:scale-[0.98] transition-all text-sm">
                  <span className="text-lg">🍎</span> App Store
                </a>
                <a href="#" className="inline-flex items-center gap-2 bg-white text-black px-5 py-2.5 rounded-xl font-semibold hover:bg-gray-100 hover:scale-[1.02] active:scale-[0.98] transition-all text-sm">
                  <span className="text-lg">▶</span> Google Play
                </a>
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, x: 30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}
              className="flex justify-center">
              <div className="relative">
                <div className="absolute -inset-8 bg-gradient-to-b from-indigo-500/10 to-purple-500/10 rounded-[60px] blur-2xl" />
                <div className="relative w-64 h-[500px] bg-gradient-to-b from-[#0a0e28] to-[#0d0520] rounded-[40px] border-2 border-white/15 overflow-hidden shadow-2xl">
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-28 h-6 bg-black rounded-b-2xl z-10" />
                  <Image
                    src="/media/star-map-preview.png"
                    alt="StarNomina App"
                    width={256}
                    height={500}
                    className="w-full h-full object-cover opacity-80"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0a0e28] via-transparent to-[#0a0e28]/50 flex flex-col items-center justify-end p-6">
                    <div className="text-center w-full">
                      <div className="text-4xl mb-2">🌟</div>
                      <div className="text-white font-bold text-lg font-playfair">Your Star</div>
                      <div className="text-yellow-400 font-mono text-xs bg-yellow-400/10 rounded-full px-3 py-1 inline-block mt-1">SR-2026-AB4XYZ</div>
                      <div className="mt-3 py-2 px-3 bg-yellow-400/10 border border-yellow-400/20 rounded-xl text-yellow-300 text-xs font-semibold">
                        ★ Rising at 21:34 tonight
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ═══════ Guarantees ═══════ */}
      <section className="py-20 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="grid md:grid-cols-2 gap-6">
            {[
              {
                icon: ShieldCheck,
                title: t("col.guaranteeTitle"),
                desc: t("col.guaranteeDesc"),
                accent: "emerald",
              },
              {
                icon: Truck,
                title: t("col.shipTitle"),
                desc: t("col.shipDesc"),
                accent: "blue",
              },
            ].map((g, i) => (
              <motion.div
                key={g.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="flex gap-5 items-start bg-white/[0.03] border border-white/[0.06] rounded-2xl p-7 hover:border-white/15 transition-all"
              >
                <div className={cn(
                  "w-12 h-12 rounded-xl flex items-center justify-center shrink-0",
                  g.accent === "emerald" ? "bg-emerald-400/10 border border-emerald-400/20" : "bg-blue-400/10 border border-blue-400/20"
                )}>
                  <g.icon className={cn("w-6 h-6", g.accent === "emerald" ? "text-emerald-400" : "text-blue-400")} />
                </div>
                <div>
                  <h3 className="font-bold text-lg mb-1">{g.title}</h3>
                  <p className="text-gray-400 text-sm leading-relaxed">{g.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════ Mini Reviews ═══════ */}
      <section className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial="hidden" whileInView="visible" viewport={{ once: true }} variants={stagger}
            className="text-center mb-12"
          >
            <motion.h2 variants={fadeUp} className={cn("text-3xl md:text-4xl font-bold", isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair")}>
              {t("col.reviewsTitle")}
            </motion.h2>
          </motion.div>
          <div className="grid md:grid-cols-3 gap-6">
            {REVIEWS.map((review, i) => (
              <ReviewCard key={i} review={review} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* ═══════ Bottom CTA ═══════ */}
      <section className="py-24 px-4">
        <div className="max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="relative rounded-3xl p-12 md:p-16 text-center overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-950/60 via-purple-950/40 to-blue-950/60 border border-white/[0.08] rounded-3xl" />
            <div className="absolute inset-0 pointer-events-none"
              style={{ background: "radial-gradient(circle at 50% 30%, rgba(251,191,36,0.08) 0%, transparent 50%)" }} />
            <div className="relative z-10">
              <span className="text-6xl mb-4 inline-block">⭐</span>
              <h2 className={cn("text-3xl md:text-4xl font-bold mb-4", isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair")}>
                {t("col.ctaTitle")}
              </h2>
              <p className="text-gray-300 mb-8 max-w-md mx-auto">{t("col.ctaSubtitle")}</p>
              <Link
                href="/order?package=constellation"
                className="group inline-flex items-center gap-2 bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold px-10 py-4 rounded-full text-lg hover:shadow-[0_0_50px_rgba(251,191,36,0.5)] hover:scale-[1.02] active:scale-[0.98] transition-all"
              >
                {t("col.ctaButton")}
                <ArrowRight className={cn("w-5 h-5 group-hover:translate-x-1 transition-transform", isAr && "rotate-180")} />
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
