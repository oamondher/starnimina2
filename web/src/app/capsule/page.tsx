"use client";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  ArrowRight, Play, Shield, Clock, Sparkles, Lock, Camera,
  Mic, FileText, Video, Check,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useI18n } from "@/lib/i18n";

const fadeUp = {
  initial: { opacity: 0, y: 25 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-50px" },
};

function tr(ar: string, en: string, fr: string, lang: string) {
  return lang === "ar" ? ar : lang === "en" ? en : fr;
}

/* ─── Hero Section ────────────────────────────────────── */
function Hero({ lang }: { lang: string }) {
  return (
    <section className="relative w-full h-[85vh] max-h-[700px] overflow-hidden flex flex-col justify-end">
      <Image
        src="/capsule-bg.png"
        alt={tr("ملجأ الكبسولات", "The Capsule Sanctuary", "Le Sanctuaire des Capsules", lang)}
        fill
        priority
        className="object-cover object-center"
      />
      <div className="absolute inset-0 z-[1]" style={{
        background: "linear-gradient(180deg, rgba(2,1,8,0.3) 0%, transparent 30%, transparent 60%, rgba(2,1,8,0.9) 100%)",
      }} />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="relative z-10 text-center pb-10 px-6"
      >
        <p className="text-[#c9a84c] text-[10px] font-bold uppercase tracking-[0.3em] mb-3">
          {tr("كبسولة الزمن", "Time Capsule", "Capsule Temporelle", lang)}
        </p>
        <h1 className="text-2xl md:text-3xl font-extrabold text-white leading-tight">
          {tr(
            "احفظ ذكرى. افتحها في المستقبل.",
            "Preserve a memory. Open it in the future.",
            "Préservez un souvenir. Ouvrez-le ",
            lang,
          )}
          <span className="bg-gradient-to-r from-[#c9a84c] to-[#f0b429] bg-clip-text text-transparent">
            {tr("", "", "dans le futur.", lang)}
          </span>
        </h1>
        <div className="flex items-center justify-center gap-3 mt-5">
          <Link href="/capsule/create"
            className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold text-black"
            style={{ background: "linear-gradient(135deg, #c9a84c, #f0b429)" }}>
            {tr("أنشئ كبسولة", "Create a Capsule", "Créer une Capsule", lang)}
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>
      </motion.div>
    </section>
  );
}

/* ─── How It Works ────────────────────────────────────── */
function HowItWorks({ lang }: { lang: string }) {
  const steps = [
    { num: "01", icon: Camera, title: tr("اختر", "Choose", "Choisissez", lang), sub: tr("لحظة", "a moment", "un moment", lang) },
    { num: "02", icon: FileText, title: tr("أضف", "Add", "Ajoutez", lang), sub: tr("ذكرياتك", "your memories", "vos souvenirs", lang) },
    { num: "03", icon: Clock, title: tr("حدد", "Pick a", "Choisissez une", lang), sub: tr("تاريخ الفتح", "date to open", "date d'ouverture", lang) },
    { num: "04", icon: Lock, title: tr("اختم", "Seal", "Scellez votre", lang), sub: tr("كبسولتك", "your capsule", "capsule", lang) },
    { num: "05", icon: Sparkles, title: tr("عش من جديد", "Relive", "Revivez vos", lang), sub: tr("ذكرياتك", "your memories", "souvenirs", lang) },
  ];
  return (
    <section className="relative py-8 bg-[#020108]">
      <div className="max-w-5xl mx-auto px-6">
        <motion.div {...fadeUp} transition={{ duration: 0.5 }} className="flex items-center justify-center gap-4 mb-8">
          <div className="flex-1 h-px bg-gradient-to-r from-transparent to-white/10" />
          <h2 className="text-white text-lg md:text-xl font-bold whitespace-nowrap">
            {tr("كيف تعمل؟", "How does it work?", "Comment ça fonctionne ?", lang)}
          </h2>
          <div className="flex-1 h-px bg-gradient-to-l from-transparent to-white/10" />
        </motion.div>

        <div className="flex flex-wrap justify-center items-start gap-3 md:gap-0">
          {steps.map((step, i) => {
            const StepIcon = step.icon;
            return (
              <motion.div key={step.num} {...fadeUp} transition={{ duration: 0.4, delay: i * 0.08 }}
                className="flex items-center">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 md:w-14 md:h-14 rounded-full border border-white/[0.08] flex items-center justify-center flex-shrink-0"
                    style={{ background: "rgba(201,168,76,0.04)" }}>
                    <StepIcon className="w-5 h-5 text-[#c9a84c]" />
                  </div>
                  <div>
                    <span className="text-[#c9a84c] text-xs font-bold">{step.num}</span>
                    <p className="text-white text-xs font-semibold leading-tight">{step.title}</p>
                    <p className="text-gray-500 text-[10px]">{step.sub}</p>
                  </div>
                </div>
                {i < steps.length - 1 && (
                  <div className="hidden md:flex items-center px-4">
                    <ArrowRight className="w-4 h-4 text-[#c9a84c]/30" />
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ─── Immersive Memories Section ─────────────────────── */
function MemoriesSection({ lang }: { lang: string }) {
  return (
    <section className="relative py-0 bg-[#020108] overflow-hidden">
      <div className="relative w-full min-h-[70vh] md:min-h-[80vh] flex items-center justify-center">
        <Image
          src="/capsule-memories-hero.png"
          alt={tr("احفظ أغلى ذكرياتك", "Preserve your most precious memories", "Préservez vos souvenirs les plus précieux", lang)}
          fill
          priority
          className="object-cover object-center"
        />
        <div className="absolute inset-0" style={{
          background: "linear-gradient(180deg, rgba(2,1,8,0.6) 0%, transparent 25%, transparent 65%, rgba(2,1,8,0.85) 100%)",
        }} />
        <div className="absolute inset-0" style={{
          background: "radial-gradient(ellipse at center, transparent 40%, rgba(2,1,8,0.7) 100%)",
        }} />

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 1, ease: "easeOut" }}
          className="relative z-10 text-center px-6 max-w-3xl mx-auto"
        >
          <p className="text-[#c9a84c] text-[10px] md:text-xs font-bold uppercase tracking-[0.4em] mb-4">
            {tr("املأ كبسولتك", "Fill your Capsule", "Remplissez votre Capsule", lang)}
          </p>
          <h2 className="text-white text-2xl md:text-4xl lg:text-5xl font-bold leading-[1.15] mb-5">
            {tr(
              "كل ذكرى تضيفها ستُحفظ للأبد",
              "Every memory you add will be preserved forever",
              "Chaque souvenir que vous ajoutez ",
              lang,
            )}
            <span className="bg-gradient-to-r from-[#c9a84c] to-[#f0b429] bg-clip-text text-transparent">
              {tr("", "", "sera préservé pour l'éternité", lang)}
            </span>
          </h2>
          <p className="text-gray-300/80 text-sm md:text-base leading-relaxed max-w-xl mx-auto mb-8">
            {tr(
              "صور، فيديوهات، رسائل حب، رسائل صوتية… احبسوا أغلى مشاعركم في كبسولة زمنية.",
              "Photos, videos, love letters, voice messages… Lock your most precious emotions in a time capsule.",
              "Photos, vidéos, lettres d'amour, messages vocaux… Enfermez vos émotions les plus précieuses dans un écrin temporel.",
              lang,
            )}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 mb-8">
            {[
              { icon: Camera, label: tr("صور", "Photos", "Photos", lang), color: "from-blue-400/20 to-blue-600/10" },
              { icon: Video, label: tr("فيديوهات", "Videos", "Vidéos", lang), color: "from-rose-400/20 to-rose-600/10" },
              { icon: Mic, label: tr("صوتيات", "Voice", "Vocaux", lang), color: "from-purple-400/20 to-purple-600/10" },
              { icon: FileText, label: tr("رسائل", "Letters", "Lettres", lang), color: "from-emerald-400/20 to-emerald-600/10" },
            ].map(item => {
              const ItemIcon = item.icon;
              return (
                <motion.div
                  key={item.label}
                  whileHover={{ scale: 1.05, y: -2 }}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-full border border-white/10 backdrop-blur-md bg-gradient-to-r ${item.color}`}
                >
                  <ItemIcon className="w-4 h-4 text-white/80" />
                  <span className="text-white/90 text-xs font-medium">{item.label}</span>
                </motion.div>
              );
            })}
          </div>

          <Link href="/capsule/create"
            className="group inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full text-sm font-bold text-black shadow-[0_0_30px_rgba(201,168,76,0.3)] hover:shadow-[0_0_50px_rgba(201,168,76,0.5)] transition-all duration-300"
            style={{ background: "linear-gradient(135deg, #c9a84c, #f0b429)" }}>
            {tr("ابدأ الآن", "Start filling", "Commencer à remplir", lang)}
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}

/* ─── Feature Cards ───────────────────────────────────── */
function FeatureCards({ lang }: { lang: string }) {
  return (
    <section className="relative py-10 bg-[#020108]">
      <div className="max-w-[1000px] mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Security */}
        <motion.div {...fadeUp} transition={{ duration: 0.5 }}
          className="rounded-2xl border border-white/[0.06] overflow-hidden flex flex-col h-[280px]"
          style={{ background: "rgba(8,4,20,0.8)" }}>
          <div className="p-5 flex-1">
            <Shield className="w-5 h-5 text-[#c9a84c] mb-2" />
            <h3 className="text-white font-bold text-sm">
              {tr("ذكرياتك في أمان", "Your memories, safe", "Vos souvenirs, en sécurité", lang)}
            </h3>
            <p className="text-gray-500 text-[10px] mt-1 leading-relaxed">
              {tr(
                "تشفير من طرف إلى طرف. لا أحد يمكنه الوصول إلى ملفاتك قبل الفتح.",
                "End-to-end encryption. Nobody can access your files before opening.",
                "Chiffrement de bout en bout. Personne ne peut accéder à vos fichiers avant l'ouverture.",
                lang,
              )}
            </p>
          </div>
          <div className="flex items-center justify-center p-6">
            <div className="w-16 h-16 rounded-full border border-[#c9a84c]/20 flex items-center justify-center" style={{ background: "rgba(201,168,76,0.06)" }}>
              <Lock className="w-7 h-7 text-[#c9a84c]/60" />
            </div>
          </div>
        </motion.div>

        {/* Preview */}
        <motion.div {...fadeUp} transition={{ duration: 0.5, delay: 0.1 }}
          className="rounded-2xl border border-white/[0.06] p-5 flex flex-col justify-between h-[280px]"
          style={{ background: "rgba(8,4,20,0.8)" }}>
          <div>
            <Sparkles className="w-5 h-5 text-[#c9a84c] mb-2" />
            <h3 className="text-white font-bold text-sm">
              {tr("ماذا يمكنك إضافته", "What you can add", "Ce que vous pouvez ajouter", lang)}
            </h3>
          </div>
          <div className="space-y-3 my-3">
            {[
              { icon: Camera, label: tr("صور بلا حدود", "Unlimited photos", "Photos illimitées", lang) },
              { icon: Mic, label: tr("رسائل صوتية", "Voice messages", "Messages vocaux", lang) },
              { icon: FileText, label: tr("رسائل مكتوبة", "Written letters", "Lettres écrites", lang) },
              { icon: Video, label: tr("فيديوهات", "Videos", "Vidéos", lang) },
            ].map(row => {
              const RowIcon = row.icon;
              return (
                <div key={row.label} className="flex items-center gap-2.5">
                  <RowIcon className="w-3.5 h-3.5 text-[#c9a84c]/60" />
                  <span className="text-gray-300 text-[11px]">{row.label}</span>
                </div>
              );
            })}
          </div>
          <Link href="/capsule/create"
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-xs font-bold text-black"
            style={{ background: "linear-gradient(135deg, #c9a84c, #f0b429)" }}>
            <Lock className="w-3.5 h-3.5" />
            {tr("أنشئ كبسولتي", "Create my Capsule", "Créer ma Capsule", lang)}
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </motion.div>

        {/* Opening example */}
        <motion.div {...fadeUp} transition={{ duration: 0.5, delay: 0.2 }}
          className="rounded-2xl border border-white/[0.06] overflow-hidden flex flex-col h-[280px]"
          style={{ background: "rgba(8,4,20,0.8)" }}>
          <div className="p-5 pb-2">
            <Play className="w-5 h-5 text-[#c9a84c] mb-2" />
            <h3 className="text-white font-bold text-sm">
              {tr("مثال على فتح كبسولة", "Opening example", "Exemple d'ouverture", lang)}
            </h3>
          </div>
          <div className="relative flex-1 mx-3 mb-3 rounded-xl overflow-hidden flex items-center justify-center border border-white/[0.06]"
            style={{ background: "rgba(201,168,76,0.03)" }}>
            <div className="text-center">
              <Sparkles className="w-8 h-8 text-[#c9a84c]/40 mx-auto mb-2" />
              <p className="text-gray-500 text-[10px]">
                {tr("تجربة افتتاح سينمائية", "Cinematic opening experience", "Expérience d'ouverture cinématique", lang)}
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ─── Pricing ─────────────────────────────────────────── */
function Pricing({ lang }: { lang: string }) {
  const plans = [
    {
      name: tr("أساسية", "Essential", "Essentielle", lang),
      desc: tr("الأساسي للحفاظ على ذكرياتك", "The essentials to keep your memories", "L'essentiel pour conserver vos souvenirs", lang),
      price: "19",
      popular: false,
      border: "border-white/[0.06]",
      packageType: "essentielle",
      features: [
        tr("صور بلا حدود", "Unlimited photos", "Photos illimitées", lang),
        tr("رسالة صوتية واحدة", "1 voice message", "1 message vocal", lang),
        tr("رسالة واحدة", "1 letter", "1 lettre", lang),
        tr("فتح تلقائي", "Automatic opening", "Ouverture automatique", lang),
        tr("رابط مشاركة", "Share link", "Lien de partage", lang),
      ],
    },
    {
      name: "Premium",
      desc: tr("أفضل توازن", "The best balance", "Le meilleur équilibre", lang),
      price: "39",
      popular: true,
      border: "border-[#c9a84c]/40",
      packageType: "premium",
      features: [
        tr("صور بلا حدود", "Unlimited photos", "Photos illimitées", lang),
        tr("5 رسائل صوتية", "5 voice messages", "5 messages vocaux", lang),
        tr("5 رسائل", "5 letters", "5 lettres", lang),
        tr("3 فيديوهات", "3 videos", "3 vidéos", lang),
        tr("فتح سينمائي", "Cinematic opening", "Ouverture cinématique", lang),
        tr("5 جيجا تخزين", "5 GB storage", "5 GB stockage", lang),
        tr("شهادة رقمية", "Digital certificate", "Certificat numérique", lang),
      ],
    },
    {
      name: tr("نجمة + بريميوم", "Star + Premium", "Étoile + Premium", lang),
      desc: tr("الهدية الكاملة", "The complete gift", "Le cadeau complet", lang),
      price: "109",
      popular: false,
      border: "border-purple-500/20",
      packageType: "etoile_premium",
      features: [
        tr("نجمة مخصصة", "Personalized star", "Étoile personnalisée", lang),
        tr("كل خطة بريميوم", "Everything in Premium", "Tout le plan Premium", lang),
        tr("خريطة السماء", "Sky map", "Carte du ciel", lang),
        tr("شهادة مؤطرة", "Framed certificate", "Certificat encadré", lang),
        tr("10 جيجا تخزين", "10 GB storage", "10 GB stockage", lang),
        tr("أولوية الدعم", "Priority support", "Priorité support", lang),
      ],
    },
  ];

  return (
    <section className="relative py-10 bg-[#020108]">
      <div className="max-w-5xl mx-auto px-6">
        <motion.div {...fadeUp} className="flex items-center justify-center gap-4 mb-8">
          <div className="flex-1 h-px bg-gradient-to-r from-transparent to-white/10" />
          <h2 className="text-white text-lg md:text-xl font-bold whitespace-nowrap">
            {tr("اختر كبسولتك", "Choose your Capsule", "Choisissez votre Capsule", lang)}
          </h2>
          <div className="flex-1 h-px bg-gradient-to-l from-transparent to-white/10" />
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {plans.map((plan, i) => (
            <motion.div
              key={plan.name}
              {...fadeUp}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className={`relative rounded-2xl border ${plan.border} p-6 space-y-5`}
              style={{ background: plan.popular ? "linear-gradient(135deg, rgba(201,168,76,0.04) 0%, rgba(8,4,20,0.9) 100%)" : "rgba(8,4,20,0.8)" }}
            >
              {plan.popular && (
                <div className="absolute -top-3 right-5 px-3 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider"
                  style={{ background: "linear-gradient(135deg, #c9a84c, #f0b429)", color: "black" }}>
                  {tr("الأكثر شعبية", "Popular", "Populaire", lang)}
                </div>
              )}
              <div>
                <h3 className={`font-bold text-base ${plan.popular ? "text-[#c9a84c]" : "text-white"}`}>{plan.name}</h3>
                <p className="text-gray-500 text-[10px] mt-0.5">{plan.desc}</p>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-white text-4xl font-bold">{plan.price}</span>
                <span className="text-gray-500 text-sm">TND</span>
              </div>
              <ul className="space-y-2">
                {plan.features.map(f => (
                  <li key={f} className="flex items-center gap-2 text-gray-300 text-[11px]">
                    <Check className="w-3 h-3 text-[#c9a84c] flex-shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link href={`/capsule/create?package=${plan.packageType}`}
                className={`flex items-center justify-center w-full py-3 rounded-xl text-xs font-bold transition-all ${
                  plan.popular ? "text-black" : "text-white border border-white/10 hover:border-white/20"
                }`}
                style={plan.popular ? { background: "linear-gradient(135deg, #c9a84c, #f0b429)" } : {}}>
                {tr("اختر هذه الخطة", "Choose this plan", "Choisir ce plan", lang)}
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── Page ────────────────────────────────────────────── */
export default function CapsuleLanding() {
  const { lang } = useI18n();

  return (
    <div className="min-h-screen bg-[#020108] text-white overflow-x-hidden">
      <Navbar />
      <div className="pt-16">
        <Hero lang={lang} />
      </div>
      <HowItWorks lang={lang} />
      <MemoriesSection lang={lang} />
      <FeatureCards lang={lang} />
      <Pricing lang={lang} />
      <Footer />
    </div>
  );
}
