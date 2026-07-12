"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Star, Search, Loader2, AlertCircle, Telescope, Compass,
  MapPin, Sparkles, ArrowRight, ArrowLeft, Heart, Calendar,
  Share2, Eye, Zap, ChevronDown,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useI18n } from "@/lib/i18n";

// SkyViewer is heavy & not SSR-safe (Three.js)
const SkyViewer = dynamic(() => import("@/components/SkyViewer"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 grid place-items-center bg-[#040712]">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="w-8 h-8 text-[#EFBF04] animate-spin" />
        <p className="text-[#EFBF04]/70 text-xs tracking-widest uppercase">Loading sky engine…</p>
      </div>
    </div>
  ),
});

/* ─── Spectral class → star color ─── */
function spectColor(spect?: string | null): string {
  const s = (spect || "G")[0]?.toUpperCase();
  const map: Record<string, string> = {
    O: "#9bb0ff", B: "#aabfff", A: "#cad7ff", F: "#f8f7ff",
    G: "#fff4e8", K: "#ffddb4", M: "#ffbd6f",
  };
  return map[s] ?? "#EFBF04";
}

function spectName(spect: string): string {
  const c = spect[0]?.toUpperCase();
  const map: Record<string, string> = {
    O: "Blue giant", B: "Blue-white", A: "White", F: "Yellow-white",
    G: "Sun-like", K: "Orange", M: "Red dwarf",
  };
  return map[c] ?? spect;
}

/* ─── Coordinate formatters ─── */
function raToHMS(ra: number) {
  const h = Math.floor(ra);
  const m = Math.floor((ra - h) * 60);
  const s = Math.round(((ra - h) * 60 - m) * 60);
  return `${h}h ${m}m ${s}s`;
}
function decToDMS(dec: number) {
  const sign = dec >= 0 ? "+" : "−";
  const d = Math.abs(dec);
  const deg = Math.floor(d);
  const min = Math.floor((d - deg) * 60);
  const sec = Math.round(((d - deg) * 60 - min) * 60);
  return `${sign}${deg}° ${min}′ ${sec}″`;
}

/* ─── Full constellation names ─── */
const CONSTELLATIONS: Record<string, string> = {
  And: "Andromeda", Aqr: "Aquarius", Aql: "Aquila", Ari: "Aries", Aur: "Auriga",
  Boo: "Boötes", Cnc: "Cancer", CMa: "Canis Major", CMi: "Canis Minor",
  Cap: "Capricornus", Cas: "Cassiopeia", Cen: "Centaurus", Cep: "Cepheus",
  Cet: "Cetus", CrB: "Corona Borealis", Crv: "Corvus", Cyg: "Cygnus",
  Del: "Delphinus", Dra: "Draco", Eri: "Eridanus", Gem: "Gemini", Her: "Hercules",
  Hya: "Hydra", Leo: "Leo", Lep: "Lepus", Lib: "Libra", Lyr: "Lyra",
  Oph: "Ophiuchus", Ori: "Orion", Peg: "Pegasus", Per: "Perseus", Psc: "Pisces",
  Sgr: "Sagittarius", Sco: "Scorpius", Ser: "Serpens", Tau: "Taurus", UMa: "Ursa Major",
  UMi: "Ursa Minor", Vir: "Virgo",
};

/* ─── Types matching /api/lookup response ─── */
type StarData = {
  id: string; ra: number; dec: number; mag: number;
  constellation: string | null; properName: string | null;
  spect: string | null; dist: number | null;
  isBinary: boolean; hipId: number | null; colorIndex: number | null;
};
type LookupData = {
  registrationCode: string;
  starName: string;
  dedicatedTo: string | null;
  personalMessage: string | null;
  dedicationDate: string;
  occasion: string;
  packageType: string;
  star: StarData;
  secondStar?: StarData;
  secondStarName?: string;
};

type Step = "entry" | "dashboard" | "sky";

export default function MobileExperiencePage() {
  const { lang, dir } = useI18n();
  const isAr = lang === "ar";

  const [step, setStep] = useState<Step>("entry");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<LookupData | null>(null);

  /* ── Localized labels (inline, like the rest of the codebase) ── */
  const L = useMemo(() => {
    const fr = {
      label: "Star Finder — Trouvez votre étoile",
      title1: "Votre étoile",
      title2: "vous attend là-haut.",
      subtitle: "Entrez votre code de certificat pour révéler votre étoile, ses coordonnées exactes et la voir scintiller dans le ciel — en direct depuis votre navigateur.",
      placeholder: "SR-2026-XXXXXX",
      cta: "Trouver mon étoile",
      ctaLoading: "Recherche dans le ciel…",
      noCodeYet: "Vous n'avez pas encore de code ?",
      orderStar: "Nommer une étoile →",
      help: "Le code se trouve sur votre certificat et dans l'email de confirmation.",
      errorNotFound: "Code introuvable. Vérifiez la saisie ou contactez-nous.",
      errorPending: "Paiement en attente de validation. Votre étoile sera activée dès que la commande sera confirmée.",
      errorNetwork: "Impossible de joindre nos serveurs. Réessayez dans un instant.",
      back: "Retour",
      welcome: "Bienvenue dans votre univers",
      dedicatedTo: "Dédiée à",
      message: "Votre message",
      registered: "Enregistrée le",
      constellation: "Constellation",
      magnitude: "Magnitude",
      brightness: "Luminosité",
      distance: "Distance",
      lightYears: "années-lumière",
      spectralType: "Type spectral",
      coordinates: "Coordonnées célestes",
      ra: "Ascension droite",
      dec: "Déclinaison",
      raHelp: "Position horizontale dans le ciel (équivalent céleste de la longitude).",
      decHelp: "Position verticale (équivalent céleste de la latitude).",
      viewInSky: "Voir mon étoile dans le ciel",
      shareStar: "Partager",
      sky: "Ciel en direct",
      skyHelp: "Votre étoile est marquée par le repère doré. Touchez l'écran pour explorer le ciel autour.",
      backToDashboard: "Retour à mon étoile",
      locating: "Localisation de votre étoile…",
      yourStar: "Votre étoile",
      binary: "Étoile double",
      binaryDesc: "Votre dédicace inclut deux étoiles compagnes.",
      tipTitle: "Le saviez-vous ?",
      tip: "La lumière de votre étoile a quitté sa surface il y a parfois des centaines d'années. Vous voyez son passé.",
      codeLabel: "Code",
      linkCopied: "Lien copié !",
    };
    const en = {
      label: "Star Finder — Locate your star",
      title1: "Your star",
      title2: "is waiting above.",
      subtitle: "Enter your certificate code to reveal your star, its exact coordinates, and watch it shine — live, in your browser.",
      placeholder: "SR-2026-XXXXXX",
      cta: "Find my star",
      ctaLoading: "Searching the sky…",
      noCodeYet: "Don't have a code yet?",
      orderStar: "Name a star →",
      help: "Your code is on your certificate and confirmation email.",
      errorNotFound: "Code not found. Please check it or contact us.",
      errorPending: "Payment pending. Your star will activate once the order is confirmed.",
      errorNetwork: "We couldn't reach our servers. Please try again.",
      back: "Back",
      welcome: "Welcome to your universe",
      dedicatedTo: "Dedicated to",
      message: "Your message",
      registered: "Registered on",
      constellation: "Constellation",
      magnitude: "Magnitude",
      brightness: "Brightness",
      distance: "Distance",
      lightYears: "light-years",
      spectralType: "Spectral type",
      coordinates: "Celestial coordinates",
      ra: "Right Ascension",
      dec: "Declination",
      raHelp: "Horizontal position in the sky (celestial equivalent of longitude).",
      decHelp: "Vertical position (celestial equivalent of latitude).",
      viewInSky: "See my star in the sky",
      shareStar: "Share",
      sky: "Live sky",
      skyHelp: "Your star is marked by the gold reticle. Touch the screen to explore the sky around it.",
      backToDashboard: "Back to my star",
      locating: "Locating your star…",
      yourStar: "Your star",
      binary: "Binary star",
      binaryDesc: "Your dedication includes two companion stars.",
      tipTitle: "Did you know?",
      tip: "The light from your star left its surface sometimes centuries ago. You are seeing its past.",
      codeLabel: "Code",
      linkCopied: "Link copied!",
    };
    const ar = {
      label: "ابحث عن نجمتك",
      title1: "نجمتك",
      title2: "تنتظرك في الأعلى.",
      subtitle: "أدخل رمز شهادتك لاكتشاف نجمتك، إحداثياتها الدقيقة، ومشاهدتها تتلألأ في السماء مباشرة من متصفحك.",
      placeholder: "SR-2026-XXXXXX",
      cta: "ابحث عن نجمتي",
      ctaLoading: "نبحث في السماء…",
      noCodeYet: "ليس لديك رمز بعد؟",
      orderStar: "سمِّ نجمة ←",
      help: "ستجد الرمز على شهادتك وفي رسالة التأكيد.",
      errorNotFound: "الرمز غير موجود. تحقق منه أو تواصل معنا.",
      errorPending: "الدفع قيد المراجعة. ستُفعَّل نجمتك فور تأكيد الطلب.",
      errorNetwork: "تعذّر الاتصال بالخوادم. حاول مرة أخرى.",
      back: "رجوع",
      welcome: "أهلاً بك في كونك",
      dedicatedTo: "مُهداة إلى",
      message: "رسالتك",
      registered: "سُجِّلت في",
      constellation: "الكوكبة",
      magnitude: "القدر",
      brightness: "السطوع",
      distance: "المسافة",
      lightYears: "سنة ضوئية",
      spectralType: "النوع الطيفي",
      coordinates: "الإحداثيات السماوية",
      ra: "المطلع المستقيم",
      dec: "الميل",
      raHelp: "الموضع الأفقي في السماء (يكافئ خط الطول الأرضي).",
      decHelp: "الموضع العمودي (يكافئ خط العرض الأرضي).",
      viewInSky: "شاهد نجمتي في السماء",
      shareStar: "مشاركة",
      sky: "السماء المباشرة",
      skyHelp: "نجمتك مُعلَّمة بالعلامة الذهبية. المس الشاشة لاستكشاف السماء من حولها.",
      backToDashboard: "العودة إلى نجمتي",
      locating: "جارٍ تحديد موقع نجمتك…",
      yourStar: "نجمتك",
      binary: "نجم ثنائي",
      binaryDesc: "إهداؤك يشمل نجمتين توأمتين.",
      tipTitle: "هل تعلم؟",
      tip: "ضوء نجمتك غادر سطحها أحياناً منذ قرون. أنت ترى ماضيها.",
      codeLabel: "الرمز",
      linkCopied: "تم نسخ الرابط!",
    };
    return isAr ? ar : lang === "en" ? en : fr;
  }, [isAr, lang]);

  /* ── Lookup handler ── */
  const submit = useCallback(async () => {
    const c = code.trim().toUpperCase();
    if (!c) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/lookup?code=${encodeURIComponent(c)}`);
      if (res.status === 404) { setError(L.errorNotFound); return; }
      if (res.status === 402) { setError(L.errorPending); return; }
      if (!res.ok) { setError(L.errorNetwork); return; }
      const json = await res.json();
      setData(json);
      setStep("dashboard");
    } catch {
      setError(L.errorNetwork);
    } finally {
      setLoading(false);
    }
  }, [code, L]);

  /* ── Auto-load code from ?code= URL parameter ── */
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const c = params.get("code");
    if (c) setCode(c.toUpperCase());
  }, []);

  /* ── When entering "sky" step, repeatedly dispatch sky-navigate so the engine
     receives it as soon as it's ready (avoids the visible default-view flash). ── */
  useEffect(() => {
    if (step !== "sky" || !data) return;
    const detail = { ra: data.star.ra, dec: data.star.dec, fov: 6 };
    const timers: ReturnType<typeof setTimeout>[] = [];
    for (const delay of [80, 300, 600, 1000, 1600, 2400]) {
      timers.push(setTimeout(() => {
        window.dispatchEvent(new CustomEvent("sky-navigate", { detail }));
      }, delay));
    }
    return () => { for (const t of timers) clearTimeout(t); };
  }, [step, data]);

  /* ── Share ── */
  const handleShare = useCallback(async () => {
    if (!data) return;
    const shareUrl = `${window.location.origin}/mobile?code=${data.registrationCode}`;
    const shareData = {
      title: data.starName,
      text: `${data.starName}${data.dedicatedTo ? ` — ${L.dedicatedTo} ${data.dedicatedTo}` : ""}`,
      url: shareUrl,
    };
    if (typeof navigator !== "undefined" && navigator.share) {
      try { await navigator.share(shareData); } catch { /* user cancelled */ }
    } else {
      try {
        await navigator.clipboard.writeText(shareUrl);
        alert(L.linkCopied);
      } catch { /* ignored */ }
    }
  }, [data, L]);

  return (
    <div className="relative min-h-screen bg-[#040712] text-white overflow-x-hidden" dir={dir}>
      {step !== "sky" && <AmbientStars />}
      {step !== "sky" && <Navbar />}

      <AnimatePresence mode="wait">
        {step === "entry" && (
          <EntryScreen
            key="entry"
            L={L}
            isAr={isAr}
            code={code}
            setCode={setCode}
            loading={loading}
            error={error}
            submit={submit}
          />
        )}

        {step === "dashboard" && data && (
          <DashboardScreen
            key="dashboard"
            L={L}
            isAr={isAr}
            lang={lang}
            data={data}
            onSky={() => setStep("sky")}
            onBack={() => { setStep("entry"); setData(null); setError(null); }}
            onShare={handleShare}
          />
        )}

        {step === "sky" && data && (
          <SkyScreen
            key="sky"
            L={L}
            data={data}
            onBack={() => setStep("dashboard")}
          />
        )}
      </AnimatePresence>

      {step !== "sky" && <Footer />}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   ENTRY SCREEN — Code input
   ═══════════════════════════════════════════════════════════════ */
function EntryScreen({
  L, isAr, code, setCode, loading, error, submit,
}: {
  L: Record<string, string>; isAr: boolean; code: string;
  setCode: (v: string) => void; loading: boolean; error: string | null;
  submit: () => void;
}) {
  return (
    <motion.section
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="relative z-10 min-h-screen flex flex-col items-center justify-center px-5 sm:px-8 py-24"
    >
      <div className="absolute inset-0 pointer-events-none"
        style={{ background: "radial-gradient(ellipse at 50% 35%, rgba(239,191,4,0.10) 0%, transparent 55%)" }} />

      <div className="relative max-w-xl w-full text-center">
        <motion.div
          initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#EFBF04]/40 bg-[#EFBF04]/[0.08] mb-7"
        >
          <Telescope className="w-3.5 h-3.5 text-[#EFBF04]" />
          <span className="text-[10px] font-bold tracking-[0.22em] uppercase text-[#EFBF04]">{L.label}</span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18, duration: 0.8 }}
          className={`${isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair"} text-4xl sm:text-5xl md:text-6xl font-bold leading-[1.08] mb-5 tracking-tight`}
        >
          <span className="block text-white">{L.title1}</span>
          <span className="block mt-1.5 italic bg-gradient-to-r from-[#CFAE5D] via-[#F5E6A8] to-[#CFAE5D] bg-clip-text text-transparent">
            {L.title2}
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.7 }}
          className="text-white/65 text-sm sm:text-base leading-relaxed max-w-md mx-auto mb-9 font-light"
        >
          {L.subtitle}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.42, duration: 0.7 }}
          className="relative"
        >
          <div className="relative rounded-3xl p-[1.5px] bg-gradient-to-b from-[#EFBF04]/40 via-white/10 to-[#EFBF04]/15 shadow-[0_30px_80px_-30px_rgba(239,191,4,0.35)]">
            <div className="rounded-3xl bg-[#070C1A]/95 backdrop-blur-xl p-5 sm:p-6">
              <label className="block text-left rtl:text-right text-[10px] font-bold tracking-[0.22em] uppercase text-[#EFBF04]/85 mb-2.5">
                {L.codeLabel}
              </label>
              <div className="relative">
                <Search className="absolute top-1/2 -translate-y-1/2 left-4 rtl:left-auto rtl:right-4 w-4 h-4 text-[#EFBF04]/60 pointer-events-none" />
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  onKeyDown={(e) => e.key === "Enter" && submit()}
                  placeholder={L.placeholder}
                  className="w-full bg-black/40 border border-white/10 rounded-2xl pl-11 rtl:pl-4 rtl:pr-11 pr-4 py-4 text-base font-mono tracking-[0.18em] text-white placeholder:text-white/25 focus:outline-none focus:border-[#EFBF04]/60 focus:ring-2 focus:ring-[#EFBF04]/20 transition"
                  autoFocus
                  autoComplete="off"
                  spellCheck={false}
                  dir="ltr"
                />
              </div>
              <p className="text-[11px] text-white/45 mt-2.5 leading-snug text-left rtl:text-right">{L.help}</p>

              <button
                onClick={submit}
                disabled={loading || !code.trim()}
                className="group relative overflow-hidden mt-5 w-full inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl font-bold text-[#060B18] text-[15px] shadow-lg transition-all duration-300 hover:scale-[1.015] disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100"
                style={{ background: "linear-gradient(135deg, #EFBF04 0%, #FCD740 50%, #EFBF04 100%)" }}
              >
                <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                {loading ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> {L.ctaLoading}</>
                ) : (
                  <><Star className="w-4 h-4 fill-[#060B18]/60" /> {L.cta}</>
                )}
              </button>

              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-4 flex items-start gap-2.5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs text-left rtl:text-right"
                  >
                    <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>{error}</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-8 text-sm text-white/55"
        >
          {L.noCodeYet}{" "}
          <Link href="/collections/stars" className="text-[#EFBF04] hover:text-[#FCD740] font-semibold transition-colors">
            {L.orderStar}
          </Link>
        </motion.p>
      </div>
    </motion.section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   DASHBOARD SCREEN — Star info
   ═══════════════════════════════════════════════════════════════ */
function DashboardScreen({
  L, isAr, lang, data, onSky, onBack, onShare,
}: {
  L: Record<string, string>; isAr: boolean; lang: string; data: LookupData;
  onSky: () => void; onBack: () => void; onShare: () => void;
}) {
  const color = spectColor(data.star.spect);
  const constName = data.star.constellation
    ? (CONSTELLATIONS[data.star.constellation] ?? data.star.constellation)
    : "—";
  const distLy = data.star.dist ? Math.round(data.star.dist * 3.2616) : null;
  const regDate = new Date(data.dedicationDate).toLocaleDateString(
    isAr ? "ar-TN" : lang === "fr" ? "fr-FR" : "en-US",
    { year: "numeric", month: "long", day: "numeric" }
  );

  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="relative z-10 min-h-screen pt-24 pb-16 px-4 sm:px-6"
    >
      <div className="max-w-2xl mx-auto">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs text-white/55 hover:text-[#EFBF04] transition-colors mb-6"
        >
          {isAr ? <ArrowRight className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
          {L.back}
        </button>

        {/* Hero star card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.05, duration: 0.6 }}
          className="relative overflow-hidden rounded-[28px] p-[1.5px] bg-gradient-to-b from-[#EFBF04]/45 via-white/12 to-[#EFBF04]/15 shadow-[0_40px_100px_-30px_rgba(239,191,4,0.35)]"
        >
          <div className="relative rounded-[26px] bg-gradient-to-b from-[#0A1024] to-[#050813] p-7 sm:p-9 overflow-hidden">
            <div className="absolute -top-12 -right-12 w-56 h-56 rounded-full pointer-events-none"
              style={{ background: `radial-gradient(circle, ${color}33 0%, transparent 70%)` }} />
            <div className="absolute top-6 right-6 rtl:right-auto rtl:left-6">
              <PulsingStar color={color} />
            </div>

            <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-[#EFBF04]/85 mb-2">{L.welcome}</p>
            <h2 className={`${isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair"} text-3xl sm:text-4xl md:text-5xl font-bold leading-tight text-white mb-3`}>
              <span className="italic bg-gradient-to-r from-[#CFAE5D] via-[#F5E6A8] to-[#CFAE5D] bg-clip-text text-transparent">
                {data.starName}
              </span>
            </h2>

            {data.dedicatedTo && (
              <p className="text-white/75 text-sm sm:text-base mb-1">
                <Heart className="inline w-3.5 h-3.5 text-rose-300 mb-0.5 mr-1.5 rtl:mr-0 rtl:ml-1.5" />
                {L.dedicatedTo} <span className="font-semibold text-white">{data.dedicatedTo}</span>
              </p>
            )}

            <p className="text-white/45 text-xs mt-2 tracking-wider">
              <Calendar className="inline w-3 h-3 mb-0.5 mr-1.5 rtl:mr-0 rtl:ml-1.5" />
              {L.registered} {regDate}
            </p>

            <div className="mt-5 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/40 border border-white/10">
              <span className="text-[10px] uppercase tracking-widest text-white/40">{L.codeLabel}</span>
              <span className="text-xs font-mono font-bold text-[#EFBF04] tracking-[0.15em]">{data.registrationCode}</span>
            </div>
          </div>
        </motion.div>

        {/* Personal message */}
        {data.personalMessage && (
          <motion.div
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18 }}
            className="mt-5 relative rounded-2xl border border-[#EFBF04]/20 bg-gradient-to-b from-[#EFBF04]/[0.06] to-transparent p-5"
          >
            <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-[#EFBF04]/85 mb-2">{L.message}</p>
            <p className="text-white/85 text-sm sm:text-base italic leading-relaxed font-light">
              &ldquo;{data.personalMessage}&rdquo;
            </p>
          </motion.div>
        )}

        {/* Primary CTA — see in sky */}
        <motion.button
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          onClick={onSky}
          className="group relative overflow-hidden mt-6 w-full inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl font-bold text-[#060B18] text-[15px] shadow-xl transition-all duration-300 hover:scale-[1.015]"
          style={{ background: "linear-gradient(135deg, #EFBF04 0%, #FCD740 50%, #EFBF04 100%)" }}
        >
          <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
          <Eye className="w-5 h-5" />
          {L.viewInSky}
          <ArrowRight className={`w-4 h-4 group-hover:translate-x-1 transition-transform ${isAr ? "rotate-180 group-hover:-translate-x-1" : ""}`} />
        </motion.button>

        {/* Stats grid */}
        <motion.div
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.32 }}
          className="mt-6 grid grid-cols-2 gap-3"
        >
          <StatCard icon={Compass} label={L.constellation} value={constName} color={color} />
          <StatCard icon={Zap} label={L.brightness} value={data.star.mag.toFixed(2)} sublabel={L.magnitude} color={color} />
          {distLy !== null && (
            <StatCard icon={MapPin} label={L.distance}
              value={distLy.toLocaleString(isAr ? "ar" : lang === "fr" ? "fr-FR" : "en-US")}
              sublabel={L.lightYears} color={color} />
          )}
          {data.star.spect && (
            <StatCard icon={Sparkles} label={L.spectralType}
              value={data.star.spect} sublabel={spectName(data.star.spect)} color={color} />
          )}
        </motion.div>

        {/* Coordinates */}
        <motion.div
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mt-6 rounded-2xl border border-white/10 bg-white/[0.025] backdrop-blur p-5"
        >
          <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-[#EFBF04]/85 mb-4">{L.coordinates}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-white/55 text-[11px] uppercase tracking-wider mb-1">{L.ra}</p>
              <p className="font-mono text-white text-lg" dir="ltr">{raToHMS(data.star.ra)}</p>
              <p className="text-white/40 text-[11px] mt-1 leading-snug">{L.raHelp}</p>
            </div>
            <div>
              <p className="text-white/55 text-[11px] uppercase tracking-wider mb-1">{L.dec}</p>
              <p className="font-mono text-white text-lg" dir="ltr">{decToDMS(data.star.dec)}</p>
              <p className="text-white/40 text-[11px] mt-1 leading-snug">{L.decHelp}</p>
            </div>
          </div>
        </motion.div>

        {/* Binary */}
        {data.secondStar && (
          <motion.div
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.48 }}
            className="mt-6 rounded-2xl border border-violet-400/25 bg-gradient-to-b from-violet-500/10 to-transparent p-5"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-violet-400/15 border border-violet-400/30 flex items-center justify-center flex-shrink-0">
                <Star className="w-5 h-5 text-violet-300" />
              </div>
              <div>
                <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-violet-300 mb-1">{L.binary}</p>
                <p className="text-white font-semibold text-sm">{data.secondStarName ?? "—"}</p>
                <p className="text-white/55 text-xs mt-1">{L.binaryDesc}</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Tip */}
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          transition={{ delay: 0.55 }}
          className="mt-6 rounded-2xl border border-[#EFBF04]/15 bg-gradient-to-br from-[#EFBF04]/[0.05] to-transparent p-5"
        >
          <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-[#EFBF04]/85 mb-1.5">{L.tipTitle}</p>
          <p className="text-white/70 text-sm leading-relaxed">{L.tip}</p>
        </motion.div>

        {/* Share */}
        <motion.button
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          onClick={onShare}
          className="mt-5 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl border border-white/12 hover:border-[#EFBF04]/40 bg-white/[0.03] hover:bg-[#EFBF04]/[0.06] text-white/85 hover:text-[#EFBF04] text-sm font-semibold transition-all"
        >
          <Share2 className="w-4 h-4" />
          {L.shareStar}
        </motion.button>
      </div>
    </motion.section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   SKY SCREEN — Embedded SkyViewer focused on the star
   ═══════════════════════════════════════════════════════════════ */
function SkyScreen({ L, data, onBack }: {
  L: Record<string, string>; data: LookupData; onBack: () => void;
}) {
  // Hide the canvas during initial engine load + camera animation
  // to eliminate the visible default-view flash / pan glitch.
  const [revealed, setRevealed] = useState(false);
  // Star pointer label appears slightly after the reveal, once camera locks on.
  const [labelVisible, setLabelVisible] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setRevealed(true), 2600);
    const t2 = setTimeout(() => setLabelVisible(true), 3400);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  return (
    <motion.section
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="fixed inset-0 z-50 bg-[#040712]"
    >
      <div className="absolute inset-0">
        <SkyViewer
          location={{ lat: 36.81, lon: 10.18 }}
          time={new Date()}
          showControls
          defaultPanelOpen={false}
          customStar={{
            id: data.star.id,
            hipId: data.star.hipId,
            name: data.starName,
            dedicatedTo: data.dedicatedTo,
          }}
        />
      </div>

      {/* Black fade-in overlay — hides the initial engine glitch */}
      <AnimatePresence>
        {!revealed && (
          <motion.div
            key="sky-cover"
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.0, ease: "easeOut" }}
            className="absolute inset-0 z-40 bg-[#040712] flex flex-col items-center justify-center pointer-events-none"
          >
            <AmbientStars />
            <div className="relative flex flex-col items-center gap-4">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                className="relative w-16 h-16"
              >
                <div className="absolute inset-0 rounded-full border border-[#EFBF04]/30" />
                <div className="absolute inset-2 rounded-full border border-[#EFBF04]/50" />
                <div className="absolute inset-1/2 -translate-x-1/2 -translate-y-1/2 w-1 h-1 bg-[#EFBF04] rounded-full shadow-[0_0_16px_4px_#EFBF04]" />
              </motion.div>
              <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-[#EFBF04]">{L.locating}</p>
              <p className="text-white/70 text-sm italic">{data.starName}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating star-name pointer — appears once camera has locked onto the star.
          The engine animation lands at screen center, so a fixed centered pointer
          accurately marks the star. */}
      <AnimatePresence>
        {labelVisible && (
          <motion.div
            key="star-pointer"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="absolute left-1/2 top-1/2 -translate-x-1/2 z-40 pointer-events-none"
            style={{ transform: "translate(-50%, calc(-50% - 90px))" }}
          >
            <div className="flex flex-col items-center">
              <div className="px-3.5 py-1.5 rounded-full bg-black/70 backdrop-blur-md border border-[#EFBF04]/50 shadow-[0_8px_32px_-8px_rgba(239,191,4,0.6)]">
                <p className="text-[9px] font-bold tracking-[0.22em] uppercase text-[#EFBF04]/90 text-center">{L.yourStar}</p>
                <p className="text-white text-sm font-semibold whitespace-nowrap mt-0.5 italic">{data.starName}</p>
              </div>
              <motion.div
                animate={{ y: [0, 4, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                className="mt-0.5"
              >
                <ChevronDown className="w-5 h-5 text-[#EFBF04] drop-shadow-[0_0_8px_rgba(239,191,4,0.8)]" />
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="absolute top-0 left-0 right-0 z-50 pointer-events-none">
        <div className="flex items-start justify-between gap-3 p-3 sm:p-4">
          <button
            onClick={onBack}
            className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-black/60 backdrop-blur-md border border-white/15 hover:border-[#EFBF04]/50 text-white/90 hover:text-[#EFBF04] text-xs font-semibold transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {L.backToDashboard}
          </button>
          <div className="pointer-events-auto max-w-[60%] text-right">
            <p className="text-[9px] font-bold tracking-[0.22em] uppercase text-[#EFBF04]/90 truncate">{L.sky}</p>
            <p className="text-white text-xs sm:text-sm font-semibold truncate mt-0.5">{data.starName}</p>
          </div>
        </div>
      </div>

      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-50 pointer-events-none px-4 w-full max-w-md">
        <div className="bg-black/60 backdrop-blur-md border border-white/12 rounded-2xl px-4 py-2.5 text-center">
          <p className="text-white/75 text-[11px] leading-snug">{L.skyHelp}</p>
        </div>
      </div>
    </motion.section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   UI fragments
   ═══════════════════════════════════════════════════════════════ */
function StatCard({ icon: Icon, label, value, sublabel, color }: {
  icon: React.ComponentType<{ className?: string }>;
  label: string; value: string; sublabel?: string; color: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.025] backdrop-blur p-4">
      <div className="absolute -top-6 -right-6 w-20 h-20 rounded-full opacity-40"
        style={{ background: `radial-gradient(circle, ${color}33 0%, transparent 70%)` }} />
      <div className="relative">
        <div className="flex items-center gap-2 mb-2.5">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{ background: `${color}22`, border: `1px solid ${color}55`, color }}>
            <Icon className="w-3.5 h-3.5" />
          </div>
          <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-white/55">{label}</p>
        </div>
        <p className="text-white text-lg font-semibold leading-tight">{value}</p>
        {sublabel && <p className="text-white/50 text-[11px] mt-0.5">{sublabel}</p>}
      </div>
    </div>
  );
}

function PulsingStar({ color }: { color: string }) {
  return (
    <div className="relative w-12 h-12">
      <motion.div
        className="absolute inset-0 rounded-full"
        style={{ background: `radial-gradient(circle, ${color}88 0%, transparent 60%)` }}
        animate={{ scale: [1, 1.6, 1], opacity: [0.8, 0.2, 0.8] }}
        transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute top-1/2 left-1/2 w-3 h-3 -mt-1.5 -ml-1.5 rounded-full"
        style={{ background: color, boxShadow: `0 0 18px 4px ${color}` }}
        animate={{ opacity: [1, 0.6, 1] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
      />
    </div>
  );
}

function AmbientStars() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {Array.from({ length: 40 }).map((_, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full bg-white"
          style={{
            width: i % 7 === 0 ? 2 : 1,
            height: i % 7 === 0 ? 2 : 1,
            left: `${(i * 41 + 11) % 100}%`,
            top: `${(i * 67 + 17) % 100}%`,
            opacity: 0.2 + (i % 5) * 0.1,
          }}
          animate={{ opacity: [0.15, 0.7, 0.15] }}
          transition={{ duration: 3 + (i % 5), repeat: Infinity, ease: "easeInOut", delay: (i * 0.27) % 5 }}
        />
      ))}
    </div>
  );
}
