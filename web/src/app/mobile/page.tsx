"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useI18n } from "@/lib/i18n";
import Observatory, { type ObsData } from "@/components/observatory/Observatory";
import FinderEntry from "@/components/observatory/FinderEntry";

/* ─── Types matching /api/lookup response ─── */
type StarData = {
  id: string; ra: number; dec: number; mag: number;
  constellation: string | null; properName: string | null;
  spect: string | null; dist: number | null;
  isBinary: boolean; hipId: number | null; colorIndex: number | null;
};
type LookupData = {
  demo?: boolean;
  registeredAt?: string;
  certificateDesign?: string; certificateBg?: string; certificateFrame?: string; certificateOrientation?: string; starMapBg?: string;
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

type Step = "entry" | "dashboard";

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
      codeLabel: "Entrez votre code",
      secure: "Vos données sont sécurisées et confidentielles",
      linkCopied: "Lien copié !",
      demoLink: "Voir un exemple avec le code",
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
      codeLabel: "Enter your code",
      secure: "Your data is secure and confidential",
      linkCopied: "Link copied!",
      demoLink: "See an example with the code",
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
      secure: "بياناتك آمنة وسرية",
      linkCopied: "تم نسخ الرابط!",
      demoLink: "شاهد مثالاً بالرمز",
    };
    return isAr ? ar : lang === "en" ? en : fr;
  }, [isAr, lang]);

  /* ── Lookup handler ── */
  const submit = useCallback(async (override?: string) => {
    const c = (override ?? code).trim().toUpperCase();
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
      window.scrollTo({ top: 0 });
      // shareable address of this observatory
      window.history.replaceState(null, "", `/mobile?code=${encodeURIComponent(c)}`);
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
    if (c) { setCode(c.toUpperCase()); submit(c); }
    // only on first load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="relative min-h-screen bg-[#040712] text-white overflow-x-clip" dir={dir}>
      <AmbientStars />
      <Navbar />

      <AnimatePresence mode="wait">
        {step === "entry" && (
          <FinderEntry
            key="entry"
            lang={(lang === "ar" || lang === "en" ? lang : "fr")}
            dir={dir === "rtl" ? "rtl" : "ltr"}
            help={L.help}
            placeholder={L.placeholder}
            secure={L.secure}
            code={code}
            setCode={setCode}
            loading={loading}
            error={error}
            submit={(c) => submit(c)}
            onDemo={() => { setCode("DEMO-2026"); submit("DEMO-2026"); }}
          />
        )}

        {step === "dashboard" && data && (
          <Observatory
            key="dashboard"
            data={data as ObsData}
            lang={(lang === "ar" || lang === "en" ? lang : "fr")}
            dir={dir === "rtl" ? "rtl" : "ltr"}
            onBack={() => { setStep("entry"); setData(null); setError(null); window.history.replaceState(null, "", "/mobile"); }}
          />
        )}

      </AnimatePresence>

      <Footer />
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   UI fragments
   ═══════════════════════════════════════════════════════════════ */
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
