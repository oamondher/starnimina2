"use client";
import { useState, Suspense, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { Search, Telescope, Copy, Check, ChevronDown } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import Navbar from "@/components/Navbar";
import StarField from "@/components/StarField";
import Footer from "@/components/Footer";
import { raToHMS, decToDMS, constellationFullName } from "@/lib/utils";
import { occasionPhrase } from "@/lib/packages";

type LookupResult = {
  registrationCode: string;
  starName: string;
  dedicatedTo?: string;
  dedicationDate: string;
  occasion: string;
  packageType: string;
  registeredAt: string;
  star: {
    ra: number;
    dec: number;
    mag: number;
    constellation: string | null;
    properName: string | null;
    spect: string | null;
    dist: number | null;
    isBinary: boolean;
    hipId: number | null;
    colorIndex: number | null;
  };
};

/* ── Spectral-class → glow colour for UI ── */
function spectGlow(spect: string | null): string {
  if (!spect) return "#FFD700";
  const s = spect[0]?.toUpperCase() ?? "G";
  const map: Record<string, string> = {
    O: "#9bb0ff", B: "#aabfff", A: "#cad7ff", F: "#f8f7ff",
    G: "#fff4e8", K: "#ffddb4", M: "#ffbd6f",
  };
  return map[s] ?? "#FFD700";
}

/* ── Animated typing text ── */
function TypeWriter({ text, delay = 30, className }: { text: string; delay?: number; className?: string }) {
  const [displayed, setDisplayed] = useState("");
  useEffect(() => {
    let i = 0;
    const iv = setInterval(() => {
      setDisplayed(text.slice(0, ++i));
      if (i >= text.length) clearInterval(iv);
    }, delay);
    return () => clearInterval(iv);
  }, [text, delay]);
  return <span className={className}>{displayed}<span className="animate-pulse">|</span></span>;
}

/* ── Animated counter ── */
function Counter({ value, decimals = 0, suffix = "" }: { value: number; decimals?: number; suffix?: string }) {
  const [current, setCurrent] = useState(0);
  useEffect(() => {
    const dur = 1200;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min((now - start) / dur, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      setCurrent(value * ease);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [value]);
  return <>{current.toFixed(decimals)}{suffix}</>;
}

/* ── Scan-line animation component ── */
function ScanLine() {
  return (
    <motion.div
      className="absolute left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent pointer-events-none z-10"
      initial={{ top: "0%" }}
      animate={{ top: "100%" }}
      transition={{ duration: 2, repeat: Infinity, repeatDelay: 1, ease: "linear" }}
    />
  );
}

/* ── Pulsing star visual ── */
function PulsingStar({ color, size = 120 }: { color: string; size?: number }) {
  return (
    <div className="relative" style={{ width: size, height: size }}>
      {/* Outer rings */}
      {[1, 2, 3].map(i => (
        <motion.div
          key={i}
          className="absolute rounded-full border"
          style={{
            borderColor: color,
            inset: `${-i * 12}px`,
            opacity: 0.1,
          }}
          animate={{ scale: [1, 1.1, 1], opacity: [0.05, 0.15, 0.05] }}
          transition={{ duration: 2 + i * 0.5, repeat: Infinity, ease: "easeInOut", delay: i * 0.3 }}
        />
      ))}
      {/* Glow */}
      <motion.div
        className="absolute rounded-full"
        style={{
          background: `radial-gradient(circle, ${color}40 0%, ${color}10 40%, transparent 70%)`,
          inset: "-30%",
        }}
        animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0.8, 0.5] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
      />
      {/* Core */}
      <motion.div
        className="absolute rounded-full"
        style={{
          background: `radial-gradient(circle, #fff 0%, ${color} 30%, ${color}80 60%, transparent 80%)`,
          inset: "15%",
        }}
        animate={{ scale: [0.95, 1.05, 0.95] }}
        transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
      />
      {/* Cross spikes */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="absolute w-[1px] opacity-30" style={{ height: size * 1.3, backgroundColor: color }} />
        <div className="absolute h-[1px] opacity-30" style={{ width: size * 1.3, backgroundColor: color }} />
      </div>
    </div>
  );
}

/* ── Occasion phrase, localised (EN comes from packages.ts, shared with the certificate) ── */
function localOccasionPhrase(lang: string, occasion: string, dedicatedTo?: string): string {
  if (lang !== "fr" && lang !== "ar") return occasionPhrase(occasion, dedicatedTo);
  const n = dedicatedTo?.trim();
  const fr: Record<string, string> = {
    birthday:    `Une étoile qui brille un peu plus à chaque anniversaire${n ? ` — pour ${n}` : ""}`,
    anniversary: "Une étoile pour célébrer un amour qui grandit chaque année",
    wedding:     "Deux cœurs, une étoile — scellés dans le ciel en ce jour d’union",
    valentine:   `Une étoile née de l’amour${n ? `, pour ${n}` : ""} — aujourd’hui et pour toujours`,
    christmas:   `Un cadeau enveloppé de lumière d’étoile${n ? ` — joyeux Noël, ${n}` : ""}`,
    memorial:    "Une étoile qui brille pour toujours — en souvenir, elle veille sur nous",
    newborn:     `Une nouvelle étoile pour une nouvelle vie${n ? ` — bienvenue, ${n}` : ""}`,
    graduation:  `Une étoile de réussite — le ciel n’est que le début${n ? ` pour ${n}` : ""}`,
    retirement:  `Une vie de talent, désormais inscrite parmi les étoiles${n ? ` — félicitations, ${n}` : ""}`,
    other:       `Une étoile nommée avec amour${n ? `, pour ${n}` : ""}`,
  };
  const ar: Record<string, string> = {
    birthday:    `نجمة يزداد بريقها مع كل عيد ميلاد${n ? ` — من أجل ${n}` : ""}`,
    anniversary: "نجمة تحتفل بحبّ يكبر عامًا بعد عام",
    wedding:     "قلبان ونجمة واحدة — مختومان في السماء في يوم الزفاف",
    valentine:   `نجمة وُلدت من الحب${n ? ` من أجل ${n}` : ""} — اليوم وإلى الأبد`,
    christmas:   `هدية ملفوفة بضوء النجوم${n ? ` — عيد ميلاد مجيد يا ${n}` : ""}`,
    memorial:    "نجمة تضيء إلى الأبد — في الذكرى، تسهر علينا من الأعلى",
    newborn:     `نجمة جديدة لحياة جديدة${n ? ` — مرحبًا بك يا ${n}` : ""}`,
    graduation:  `نجمة النجاح — السماء ليست إلا البداية${n ? ` لـ${n}` : ""}`,
    retirement:  `مسيرة من التألق، خالدة الآن بين النجوم${n ? ` — مبروك يا ${n}` : ""}`,
    other:       `نجمة سُمّيت بحب${n ? ` من أجل ${n}` : ""}`,
  };
  const table = lang === "fr" ? fr : ar;
  return table[occasion.toLowerCase()] ?? table.other;
}

function LookupInner() {
  const searchParams = useSearchParams();
  const [code, setCode] = useState(searchParams.get("code") ?? "");
  const [result, setResult] = useState<LookupResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);
  const { t, lang, dir } = useI18n();
  const isAr = lang === "ar";
  const tr = (ar: string, en: string, f: string) => (isAr ? ar : lang === "fr" ? f : en);
  const dateLocale = isAr ? "ar-TN" : lang === "fr" ? "fr-FR" : "en-US";
  const visibility = (mag: number) =>
    mag <= 1.5 ? tr("ساطعة جدًا", "Among the brightest stars", "Parmi les plus brillantes")
    : mag <= 3.5 ? tr("ساطعة، تُرى بسهولة", "Bright, easy to see", "Brillante, facile à voir")
    : mag <= 5 ? tr("مرئية بالعين المجردة", "Visible to the naked eye", "Visible à l’œil nu")
    : mag <= 6.5 ? tr("مرئية تحت سماء مظلمة", "Visible under a dark sky", "Visible sous un ciel sombre")
    : tr("تحتاج إلى منظار", "Needs binoculars", "Visible aux jumelles");
  const tOr = (key: string, fallback: string) => { const v = t(key); return v === key ? fallback : v; };

  const lookup = async () => {
    if (!code.trim()) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch(`/api/lookup?code=${encodeURIComponent(code.trim().toUpperCase())}`);
      const data = await res.json();
      if (!res.ok) {
        setError(
          res.status === 402
            ? tr("هذا التسجيل لم يتم تأكيده بعد.", "This registration is not confirmed yet.", "Cet enregistrement n'est pas encore confirmé.")
            : res.status === 400
              ? tr("يرجى إدخال رمز التسجيل.", "Please enter a registration code.", "Veuillez saisir un code d'enregistrement.")
              : tr("لم نجد أي نجمة بهذا الرمز. تحقق من الرمز في بريدك الإلكتروني.", "No star found with this code. Check the code in your confirmation email.", "Aucune étoile trouvée avec ce code. Vérifiez le code dans votre e-mail de confirmation.")
        );
      } else {
        setResult(data);
        setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 300);
      }
    } finally {
      setLoading(false);
    }
  };

  const copyCode = () => {
    if (!result) return;
    navigator.clipboard.writeText(result.registrationCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const glow = result ? spectGlow(result.star.spect) : "#FFD700";
  const knownDist = result?.star.dist && result.star.dist < 100000 ? result.star.dist : null;
  const lightYears = knownDist ? Math.round(knownDist * 3.2616) : null;
  const constellation = result?.star.constellation ? constellationFullName(result.star.constellation) : null;

  return (
    <div className="relative min-h-screen vignette" dir={dir}>
      <StarField />
      <Navbar />
      <div className="relative z-10 max-w-3xl mx-auto px-4 pt-28 pb-20">

        {/* ── Header ── */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-10"
        >
          <div className="inline-flex items-center gap-2 glass-panel rounded-full px-4 py-1.5 text-xs text-white/50 tracking-widest uppercase mb-6">
            <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            {tr("سجل النجوم StarNomina", "StarNomina Registry", "Registre StarNomina")}
          </div>
          <h1 className="font-playfair text-3xl md:text-4xl font-bold mb-4 text-gold">
            {tr("ابحث عن نجمتك", "Find your star", "Retrouvez votre étoile")}
          </h1>
          <p className="text-gray-400 max-w-md mx-auto">
            {tr("أدخل رمز التسجيل الموجود في بريدك الإلكتروني أو على شهادتك.", "Enter the registration code from your email or certificate.", "Saisissez le code d\u2019enregistrement indiqué dans votre e-mail ou sur votre certificat.")}
          </p>
        </motion.div>

        {/* ── Search Box ── */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="relative mb-8"
        >
          <div className="relative group">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-[var(--gold-start)]/20 via-[var(--gold-start)]/10 to-[var(--gold-start)]/20 rounded-2xl blur opacity-0 group-focus-within:opacity-100 transition-opacity duration-500" />
            <div className="relative flex gap-3 glass-panel rounded-2xl p-2 focus-within:border-[var(--gold-start)]/30">
              <input
                value={code}
                onChange={e => setCode(e.target.value)}
                onKeyDown={e => e.key === "Enter" && lookup()}
                placeholder="SR-2026-XXXXXX"
                className="flex-1 bg-transparent px-4 py-3 text-white placeholder-gray-600 font-mono text-lg focus:outline-none uppercase tracking-wider"
              />
              <button
                onClick={lookup}
                disabled={loading}
                aria-label={tr("بحث", "Search", "Rechercher")}
                className="btn-luxury px-8 py-3 rounded-xl disabled:opacity-50"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                ) : (
                  <>
                    <Search className="w-5 h-5 relative z-10" />
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>

        {/* ── Error ── */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-red-950/40 border border-red-500/20 rounded-xl p-4 text-red-300 text-sm text-center mb-6 backdrop-blur-sm"
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ═══════════ RESULT ═══════════ */}
        <AnimatePresence>
          {result && (
            <motion.div
              ref={resultRef}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
              className="space-y-5"
            >
              {/* ── Hero Card ── */}
              <motion.div
                initial={{ opacity: 0, y: 30, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ delay: 0.1, type: "spring", stiffness: 80 }}
                className="relative overflow-hidden rounded-3xl border border-white/10"
                style={{ boxShadow: `0 0 80px ${glow}15, 0 0 200px ${glow}08` }}
              >
                {/* Background */}
                <div className="absolute inset-0 bg-gradient-to-br from-[#070720] via-[#0a0a2e] to-[#0d0518]" />
                <div className="absolute inset-0" style={{ background: `radial-gradient(ellipse at 50% 30%, ${glow}08 0%, transparent 60%)` }} />
                <ScanLine />

                <div className="relative p-8 md:p-10">
                  {/* Star visual + name */}
                  <div className="flex flex-col items-center mb-6">
                    <motion.div
                      initial={{ scale: 0, rotate: -180 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ delay: 0.3, type: "spring", stiffness: 60 }}
                    >
                      <PulsingStar color={glow} size={100} />
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.5 }}
                      className="text-center mt-4"
                    >
                      <h2 className="font-playfair text-3xl md:text-4xl font-bold mb-2" style={{ color: glow }}>
                        {result.starName}
                      </h2>
                      {result.dedicatedTo && (
                        <p className="text-gray-300 text-lg">
                          {tr("مهداة إلى", "Dedicated to", "Dédiée à")} <span className="text-white font-semibold">{result.dedicatedTo}</span>
                        </p>
                      )}
                    </motion.div>
                  </div>

                  {/* Occasion phrase */}
                  {result.occasion && result.occasion !== "other" && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.7 }}
                      className="text-center mb-8"
                    >
                      <p className="italic text-base md:text-lg max-w-lg mx-auto leading-relaxed" style={{ color: `${glow}cc` }}>
                        &ldquo;{localOccasionPhrase(lang, result.occasion, result.dedicatedTo)}&rdquo;
                      </p>
                    </motion.div>
                  )}

                  {/* Code badge */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.6 }}
                    className="flex justify-center mb-8"
                  >
                    <button
                      onClick={copyCode}
                      className="group flex items-center gap-3 glass-panel hover:border-[var(--gold-start)]/30 rounded-xl px-5 py-2.5"
                    >
                      <span className="text-[10px] tracking-[3px] text-gray-500 uppercase">{tr("الرمز", "Code", "Code")}</span>
                      <span className="font-mono text-lg text-white tracking-wider">{result.registrationCode}</span>
                      {copied ? (
                        <Check className="w-4 h-4 text-green-400" />
                      ) : (
                        <Copy className="w-4 h-4 text-gray-500 group-hover:text-yellow-400 transition-colors" />
                      )}
                    </button>
                  </motion.div>

                  {/* ── Data Grid ── */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {/* RA */}
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.7 }}
                      className="bg-white/[0.03] backdrop-blur-sm rounded-xl p-4 border border-white/5 hover:border-cyan-400/20 transition-colors group/card"
                    >
                      <div className="text-[10px] tracking-[2px] text-cyan-400/60 uppercase mb-2 font-semibold">{tr("المطلع المستقيم", "Right Ascension", "Ascension droite")}</div>
                      <div className="font-mono text-white text-sm font-bold">{raToHMS(result.star.ra)}</div>
                      <div className="font-mono text-white/30 text-xs mt-1">{result.star.ra.toFixed(6)}h</div>
                    </motion.div>

                    {/* DEC */}
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.8 }}
                      className="bg-white/[0.03] backdrop-blur-sm rounded-xl p-4 border border-white/5 hover:border-cyan-400/20 transition-colors"
                    >
                      <div className="text-[10px] tracking-[2px] text-cyan-400/60 uppercase mb-2 font-semibold">{tr("الميل", "Declination", "Déclinaison")}</div>
                      <div className="font-mono text-white text-sm font-bold">{decToDMS(result.star.dec)}</div>
                      <div className="font-mono text-white/30 text-xs mt-1">{result.star.dec.toFixed(6)}°</div>
                    </motion.div>

                    {/* Magnitude */}
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.9 }}
                      className="bg-white/[0.03] backdrop-blur-sm rounded-xl p-4 border border-white/5 hover:border-yellow-400/20 transition-colors"
                    >
                      <div className="text-[10px] tracking-[2px] text-yellow-400/60 uppercase mb-2 font-semibold">{tr("القدر الظاهري", "Magnitude", "Magnitude")}</div>
                      <div className="font-mono text-2xl font-bold" style={{ color: glow }}>
                        <Counter value={result.star.mag} decimals={2} />
                      </div>
                    </motion.div>

                    {/* Distance */}
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 1.0 }}
                      className="bg-white/[0.03] backdrop-blur-sm rounded-xl p-4 border border-white/5 hover:border-purple-400/20 transition-colors"
                    >
                      <div className="text-[10px] tracking-[2px] text-purple-400/60 uppercase mb-2 font-semibold">{tr("المسافة", "Distance", "Distance")}</div>
                      {knownDist && lightYears ? (
                        <>
                          <div className="font-mono text-white text-sm font-bold">
                            <Counter value={lightYears} decimals={0} suffix={tr(" سنة ضوئية", " light-years", " années-lumière")} />
                          </div>
                          <div className="text-white/30 text-xs mt-1">{knownDist.toFixed(1)} pc</div>
                        </>
                      ) : (
                        <div className="text-white/30 text-sm">{tr("غير معروفة", "Unknown", "Inconnue")}</div>
                      )}
                    </motion.div>
                  </div>
                </div>
              </motion.div>

              {/* ── Details Panel ── */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.1 }}
                className="grid grid-cols-1 md:grid-cols-2 gap-4"
              >
                {/* Stellar Properties */}
                <div className="relative overflow-hidden glass-panel rounded-3xl p-6">
                  <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-400/30 to-transparent" />
                  <h3 className="text-[11px] tracking-[3px] text-cyan-400/50 uppercase font-bold mb-4">{tr("خصائص النجمة", "Star details", "Caractéristiques")}</h3>

                  <div className="space-y-3">
                    <div className="flex justify-between items-center py-2 border-b border-white/5">
                      <span className="text-gray-500 text-sm">{tr("الكوكبة", "Constellation", "Constellation")}</span>
                      <span className="text-white font-semibold">{constellation ?? "—"}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-white/5">
                      <span className="text-gray-500 text-sm">{tr("الرؤية", "Visibility", "Visibilité")}</span>
                      <span className="text-white text-sm">{visibility(result.star.mag)}</span>
                    </div>
                    {result.star.spect && (
                      <div className="flex justify-between items-center py-2 border-b border-white/5">
                        <span className="text-gray-500 text-sm">{tr("النوع الطيفي", "Spectral type", "Type spectral")}</span>
                        <span className="font-mono text-sm font-bold" style={{ color: glow }}>{result.star.spect}</span>
                      </div>
                    )}
                    {result.star.hipId && (
                      <div className="flex justify-between items-center py-2 border-b border-white/5">
                        <span className="text-gray-500 text-sm">{tr("رقم فهرس HIP", "HIP catalogue ID", "N° catalogue HIP")}</span>
                        <span className="font-mono text-white/80 text-sm">{result.star.hipId}</span>
                      </div>
                    )}
                    {result.star.isBinary && (
                      <div className="flex justify-between items-center py-2 border-b border-white/5">
                        <span className="text-gray-500 text-sm">{tr("نوع النظام", "System type", "Type de système")}</span>
                        <span className="text-purple-400 text-sm font-semibold">{tr("نظام نجمي ثنائي", "Binary star system", "Système d\u2019étoile double")} ✦</span>
                      </div>
                    )}
                    {result.star.properName && (
                      <div className="flex justify-between items-center py-2">
                        <span className="text-gray-500 text-sm">{tr("الاسم في الفهرس", "Catalogue name", "Nom au catalogue")}</span>
                        <span className="text-amber-400/80 text-sm italic">{result.star.properName}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Registration Info */}
                <div className="relative overflow-hidden glass-panel rounded-3xl p-6">
                  <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-amber-400/30 to-transparent" />
                  <h3 className="text-[11px] tracking-[3px] text-amber-400/50 uppercase font-bold mb-4">{tr("التسجيل", "Registration", "Enregistrement")}</h3>

                  <div className="space-y-3">
                    <div className="flex justify-between items-center py-2 border-b border-white/5">
                      <span className="text-gray-500 text-sm">{tr("المناسبة", "Occasion", "Occasion")}</span>
                      <span className="text-white">{tOr(`occ.${result.occasion}`, result.occasion)}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-white/5">
                      <span className="text-gray-500 text-sm">{tr("الباقة", "Package", "Forfait")}</span>
                      <span className="text-white">{tOr(`pkg.${result.packageType}.name`, result.packageType)}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-white/5">
                      <span className="text-gray-500 text-sm">{tr("تاريخ التسجيل", "Registered on", "Enregistrée le")}</span>
                      <span className="text-white font-semibold">
                        {new Date(result.registeredAt).toLocaleDateString(dateLocale, { year: "numeric", month: "long", day: "numeric" })}
                      </span>
                    </div>
                    {result.dedicationDate && (
                      <div className="flex justify-between items-center py-2 border-b border-white/5">
                        <span className="text-gray-500 text-sm">{tr("تاريخ الإهداء", "Dedication date", "Date de dédicace")}</span>
                        <span className="text-white">
                          {new Date(result.dedicationDate).toLocaleDateString(dateLocale, { year: "numeric", month: "long", day: "numeric" })}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between items-center py-2">
                      <span className="text-gray-500 text-sm">{tr("الحالة", "Status", "Statut")}</span>
                      <span className="flex items-center gap-1.5 text-green-400 text-sm font-semibold">
                        <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                        {tr("مُسجّلة", "Registered", "Enregistrée")}
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* ── App CTA ── */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.3 }}
                className="relative overflow-hidden rounded-3xl border border-[var(--gold-start)]/10 glass-panel group hover:border-[var(--gold-start)]/25"
              >
                  <div className="absolute inset-0 bg-gradient-to-r from-[var(--gold-start)]/[0.03] via-[var(--gold-start)]/[0.05] to-[var(--gold-start)]/[0.03]" />
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-yellow-400/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative flex flex-col md:flex-row items-center gap-4 p-6 md:p-8">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-yellow-400/20 to-amber-500/10 border border-yellow-400/20 flex items-center justify-center shrink-0">
                    <Telescope className="w-6 h-6 text-yellow-400" />
                  </div>
                  <div className="flex-1 text-center md:text-start">
                    <h3 className="text-white font-bold text-lg mb-1">{tr("شاهد نجمتك في السماء", "See your star in the sky", "Voyez votre étoile dans le ciel")}</h3>
                    <p className="text-gray-400 text-sm">
                      {tr(
                        "افتح السماء ثلاثية الأبعاد، ابحث عن الكوكبة واكتشف موقع نجمتك كما تُرى من تونس.",
                        "Open the 3D sky, look for the constellation and discover where your star sits, as seen from Tunisia.",
                        "Ouvrez le ciel 3D, repérez la constellation et découvrez où se trouve votre étoile, vue depuis la Tunisie."
                      )}
                    </p>
                  </div>
                  <div className="shrink-0">
                    <Link href="/sky-view" className="btn-luxury inline-block px-6 py-3 text-sm">
                      {tr("السماء ثلاثية الأبعاد", "Open the 3D sky", "Ouvrir le ciel 3D")}
                    </Link>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Empty state ── */}
        {!result && !error && !loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-center mt-16"
          >
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            >
              <Telescope className="w-16 h-16 mx-auto mb-6 text-white/10" />
            </motion.div>
            <p className="text-gray-600 text-sm">{tr("أدخل رمزك أعلاه للعثور على نجمتك", "Enter your code above to find your star", "Saisissez votre code ci-dessus pour retrouver votre étoile")}</p>
            <motion.div
              animate={{ opacity: [0.3, 0.7, 0.3] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="mt-4"
            >
              <ChevronDown className="w-5 h-5 mx-auto text-gray-700" />
            </motion.div>
          </motion.div>
        )}
      </div>
      <Footer />
    </div>
  );
}

export default function LookupPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-white">Loading...</div>}>
      <LookupInner />
    </Suspense>
  );
}
