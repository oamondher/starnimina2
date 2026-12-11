"use client";

/* ═══════════════════════════════════════════════════════════════
   /mobile — Star Finder entry: code form + live preview of the demo
   star (real catalogue data, drawn by the real chart engine).
   ═══════════════════════════════════════════════════════════════ */

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence, useAnimationControls } from "framer-motion";
import {
  Star, Loader2, AlertCircle, Info, Rocket, ArrowRight, Orbit, Award, Share2,
  Infinity as InfinityIcon, Spline, Sparkles, Ruler, MapPin, ShieldCheck, QrCode, X,
} from "lucide-react";
import { constellationFullName } from "@/lib/utils";

import Logo from "@/components/Logo";
import RealSkyWindow from "./RealSkyWindow";

type Lang = "fr" | "en" | "ar";
type DemoStar = { ra: number; dec: number; mag: number; dist: number | null; constellation: string | null; spect: string | null };

const TUNIS_LAT = 36.81;

const COPY = {
  fr: {
    eyebrow: "Star Finder", t1: "Votre étoile", t2: "vous attend.",
    sub: "Entrez votre code de certificat et partez à la découverte de votre étoile dans l'univers.",
    label: "Entrez votre code", cta: "Explorer mon étoile", searching: "Recherche dans le ciel…",
    noCode: "Vous n'avez pas encore de code ?", order: "Nommer une étoile", demo: "Voir un exemple avec le code",
    example: "Exemple · votre étoile", con: "Constellation", mag: "Magnitude", dist: "Distance", ly: "années-lumière",
    visible: "Visible depuis", tunis: "Tunis, TN", south: "l'hémisphère sud", inCon: "Dans la constellation",
    scan: "Scanner le QR code de votre carte du ciel", scanHint: "Visez le QR code imprimé sur votre carte du ciel ou votre certificat.", camErr: "Caméra indisponible. Saisissez le code à la main.", close: "Fermer",
    tapDemo: "Ouvrir l'exemple", realData: "Données réelles du catalogue Hipparcos",
    f: [["Explorez votre étoile", "Une carte céleste personnalisée"], ["Téléchargez votre certificat", "Un souvenir éternel"], ["Partagez votre étoile", "Avec ceux que vous aimez"], ["Revivez l'expérience", "À tout moment"]],
  },
  en: {
    eyebrow: "Star Finder", t1: "Your star", t2: "is waiting.",
    sub: "Enter your certificate code and set off to discover your star in the universe.",
    label: "Enter your code", cta: "Explore my star", searching: "Searching the sky…",
    noCode: "Don't have a code yet?", order: "Name a star", demo: "See an example with the code",
    example: "Example · your star", con: "Constellation", mag: "Magnitude", dist: "Distance", ly: "light-years",
    visible: "Visible from", tunis: "Tunis, TN", south: "the southern hemisphere", inCon: "In the constellation",
    scan: "Scan the QR code on your star map", scanHint: "Point at the QR code printed on your star map or certificate.", camErr: "Camera unavailable. Please type the code.", close: "Close",
    tapDemo: "Open the example", realData: "Real data from the Hipparcos catalogue",
    f: [["Explore your star", "A personalised sky map"], ["Download your certificate", "A keepsake forever"], ["Share your star", "With the people you love"], ["Relive the experience", "Anytime"]],
  },
  ar: {
    eyebrow: "ابحث عن نجمتك", t1: "نجمتك", t2: "في انتظارك.",
    sub: "أدخل رمز شهادتك وانطلق لاكتشاف نجمتك في الكون.",
    label: "أدخل رمزك", cta: "استكشف نجمتي", searching: "نبحث في السماء…",
    noCode: "ليس لديك رمز بعد؟", order: "سمِّ نجمة", demo: "شاهد مثالاً بالرمز",
    example: "مثال · نجمتك", con: "الكوكبة", mag: "القدر", dist: "المسافة", ly: "سنة ضوئية",
    visible: "مرئية من", tunis: "تونس", south: "نصف الكرة الجنوبي", inCon: "في كوكبة",
    scan: "امسح رمز QR على خريطتك السماوية", scanHint: "وجّه الكاميرا نحو رمز QR المطبوع على خريطتك السماوية أو شهادتك.", camErr: "الكاميرا غير متاحة. اكتب الرمز يدوياً.", close: "إغلاق",
    tapDemo: "افتح المثال", realData: "بيانات حقيقية من فهرس هيباركوس",
    f: [["استكشف نجمتك", "خريطة سماوية شخصية"], ["حمّل شهادتك", "ذكرى أبدية"], ["شارك نجمتك", "مع من تحب"], ["عِش التجربة من جديد", "في أي وقت"]],
  },
} as const;

const noSubscribe = () => () => {};
const gold = "linear-gradient(135deg,#f6dd8f 0%,#d9ad55 45%,#f3d27f 100%)";

export default function FinderEntry({
  lang, dir, code, setCode, loading, error, submit, onDemo, help, placeholder, secure,
}: {
  lang: Lang; dir: "ltr" | "rtl"; code: string; setCode: (v: string) => void;
  loading: boolean; error: string | null; submit: (override?: string) => void; onDemo: () => void;
  help: string; placeholder: string; secure: string;
}) {
  const T = COPY[lang];
  const isAr = lang === "ar";
  const display = isAr ? { fontFamily: "var(--font-arabic)" } : { fontFamily: '"Cormorant Garamond", Georgia, serif' };

  // the preview shows the public demo star (a real, unnamed catalogue star)
  const [demo, setDemo] = useState<{ name: string; star: DemoStar } | null>(null);
  useEffect(() => {
    let live = true;
    fetch("/api/lookup?code=DEMO-2026")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (live && j?.star) setDemo({ name: j.starName, star: j.star }); })
      .catch(() => {});
    return () => { live = false; };
  }, []);

  const s = demo?.star;
  const con = s?.constellation ? constellationFullName(s.constellation) : null;
  const ly = s?.dist ? Math.round(s.dist * 3.2616) : null;
  const risesInTunis = s ? 90 - Math.abs(TUNIS_LAT - s.dec) > 0 : true;
  const nf = (n: number, d = 0) => n.toLocaleString(isAr ? "ar-TN" : lang === "en" ? "en-GB" : "fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });

  const fIcons = [Orbit, Award, Share2, InfinityIcon];

  // form: zooms in and glows brighter while in use; nudges when sent empty
  const input = useRef<HTMLInputElement>(null);
  const [active, setActive] = useState(false);
  const shake = useAnimationControls();
  const send = () => {
    if (!code.trim()) {
      input.current?.focus();
      shake.start({ x: [0, -9, 9, -6, 6, -2, 0], transition: { duration: 0.5 } });
      return;
    }
    submit();
  };
  // QR scan only where the browser can read QR codes (false on the server)
  const canScan = useSyncExternalStore(noSubscribe, () => "BarcodeDetector" in window && !!navigator.mediaDevices?.getUserMedia, () => false);
  const [scanning, setScanning] = useState(false);

  return (
    <motion.section
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}
      className="relative z-10 w-full overflow-hidden" dir={dir}
    >
      {/* ── backdrop ── */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <motion.div className="absolute inset-0" animate={{ scale: loading ? 1.14 : 1 }} transition={{ duration: loading ? 2.4 : 0.8, ease: [0.22, 1, 0.36, 1] }}>
          <Image src="/media/observatory/finder-bg.webp" alt="" fill priority sizes="100vw" className="object-cover object-[30%_center]" />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-r from-[#03040a]/90 via-[#03040a]/35 to-[#03040a]/20 rtl:bg-gradient-to-l" />
        <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[#040712] to-transparent" />
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#040712]/80 to-transparent" />
      </div>

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 pt-28 sm:pt-32 pb-10">
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_1fr] lg:gap-6">
          {/* ── left: title + form ── */}
          <motion.div initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.8 }} className="max-w-[540px]">
            <p className="flex items-center gap-4 text-[11px] font-semibold uppercase tracking-[0.5em] text-[#e3c372]/85">
              {T.eyebrow}<span className="h-px w-16 bg-gradient-to-r from-[#e3c372]/70 to-transparent rtl:bg-gradient-to-l" />
            </p>
            <h1 className="mt-5 leading-[0.95]" style={display}>
              <span className="block text-[3.3rem] sm:text-[4.6rem] lg:text-[5.2rem] font-medium text-[#f6f1e6]">{T.t1}</span>
              <span className={`block text-[3.3rem] sm:text-[4.6rem] lg:text-[5.2rem] font-semibold bg-clip-text text-transparent ${isAr ? "" : "italic"}`}
                style={{ backgroundImage: gold, paddingBottom: "0.12em" }}>{T.t2}</span>
            </h1>
            {/* gold arc with a glint */}
            <svg viewBox="0 0 520 40" className="-mt-2 h-8 w-full max-w-[460px] rtl:-scale-x-100" aria-hidden="true">
              <defs>
                <linearGradient id="fe-arc" x1="0" x2="1"><stop offset="0" stopColor="#e3c372" stopOpacity="0" /><stop offset=".55" stopColor="#f3d27f" /><stop offset="1" stopColor="#e3c372" stopOpacity="0" /></linearGradient>
                <radialGradient id="fe-glint"><stop offset="0" stopColor="#fff8e0" /><stop offset=".35" stopColor="#f3d27f" stopOpacity=".7" /><stop offset="1" stopColor="#f3d27f" stopOpacity="0" /></radialGradient>
              </defs>
              <path d="M4 34 Q 260 2 516 22" fill="none" stroke="url(#fe-arc)" strokeWidth="1.4" />
              <circle cx="402" cy="13" r="13" fill="url(#fe-glint)" className="animate-pulse" />
              <path d="M402 1v24M390 13h24" stroke="#fff4cf" strokeWidth=".8" />
            </svg>
            <p className="mt-3 max-w-[460px] text-[1.05rem] leading-relaxed text-white/75">{T.sub}</p>

            {/* code card */}
            <motion.div animate={shake} className="mt-8 max-w-[500px]">
              <motion.div
                onFocusCapture={() => setActive(true)}
                onBlurCapture={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setActive(false); }}
                onPointerDown={() => setActive(true)}
                animate={{ scale: active || loading ? 1.035 : 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 22 }}
                className="relative origin-left rtl:origin-right"
              >
                {/* outer halo */}
                <div className={`pointer-events-none absolute -inset-6 rounded-[2.4rem] transition-opacity duration-700 ${active || loading ? "opacity-100" : "opacity-55"}`}
                  style={{ background: "radial-gradient(ellipse at 50% 55%, rgba(227,195,114,0.28), rgba(227,195,114,0.06) 55%, transparent 72%)", filter: "blur(14px)" }} />
                {/* luminous border: a slow gold light running round the card */}
                <div className="relative overflow-hidden rounded-[1.6rem] p-[1.5px] shadow-[0_40px_100px_-30px_rgba(0,0,0,0.9),0_0_44px_-10px_rgba(227,195,114,0.55)]">
                  <div className="absolute inset-[-60%] motion-safe:animate-[spin_7s_linear_infinite]"
                    style={{ background: "conic-gradient(from 0deg, rgba(227,195,114,0.25), rgba(227,195,114,0.25) 55%, #fff2c2 68%, #e3c372 74%, rgba(227,195,114,0.25) 86%)" }} />
                  <div className="relative rounded-[1.5rem] bg-[linear-gradient(165deg,rgba(24,19,12,0.92),rgba(7,6,14,0.94)_45%)] backdrop-blur-xl p-5 sm:p-6">
                    <label htmlFor="finder-code" className="flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.3em] text-[#e3c372]">
                      <Star className="h-4 w-4 fill-[#e3c372] drop-shadow-[0_0_6px_rgba(243,210,127,0.9)]" /> {T.label}
                    </label>
                    <div className={`relative mt-3.5 rounded-2xl transition-shadow duration-500 ${active ? "shadow-[0_0_0_1px_rgba(227,195,114,0.55),0_0_28px_-4px_rgba(227,195,114,0.45)]" : "shadow-[0_0_0_1px_rgba(255,255,255,0.10)]"}`} dir="ltr">
                      <Star className="pointer-events-none absolute top-1/2 -translate-y-1/2 left-4 h-5 w-5 fill-[#f3d27f] text-[#f3d27f] drop-shadow-[0_0_8px_rgba(243,210,127,0.95)]" />
                      <input
                        ref={input}
                        id="finder-code" type="text" value={code}
                        onChange={(e) => setCode(e.target.value.toUpperCase())}
                        onKeyDown={(e) => e.key === "Enter" && send()}
                        placeholder={placeholder} autoComplete="off" spellCheck={false} dir="ltr"
                        className={`w-full rounded-2xl bg-black/55 pl-[3.25rem] ${canScan ? "pr-14" : "pr-4"} py-[1.05rem] font-mono text-lg tracking-[0.16em] text-white placeholder:text-white/25 focus:outline-none`}
                      />
                      {canScan && (
                        <button type="button" onClick={() => setScanning(true)} aria-label={T.scan} title={T.scan}
                          className="absolute right-2 top-1/2 -translate-y-1/2 grid h-10 w-10 place-items-center rounded-xl text-[#e3c372] transition hover:bg-[#e3c372]/10 hover:text-[#f6dd8f]">
                          <QrCode className="h-6 w-6" strokeWidth={1.5} />
                        </button>
                      )}
                    </div>
                    <p className="mt-2.5 flex items-start gap-2 text-[12.5px] leading-snug text-white/60">
                      <Info className="mt-px h-4 w-4 flex-shrink-0 text-[#e3c372]/80" /> {help}
                    </p>
                    <motion.button
                      type="button" onClick={send} disabled={loading}
                      whileHover={{ scale: 1.015 }} whileTap={{ scale: 0.97 }}
                      className="relative mt-5 inline-flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-2xl py-4 text-[15.5px] font-semibold text-[#120d05] shadow-[0_14px_44px_-10px_rgba(243,210,127,0.75),inset_0_1px_0_rgba(255,255,255,0.55)] disabled:cursor-wait"
                      style={{ background: "linear-gradient(180deg,#f8e2a0 0%,#e9c46e 45%,#c99a45 100%)" }}
                    >
                      <motion.span aria-hidden="true" className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/55 to-transparent"
                        initial={{ left: "-35%" }} animate={{ left: "110%" }} transition={{ duration: 1.3, repeat: Infinity, repeatDelay: 3.2, ease: "easeInOut" }} />
                      {loading
                        ? <><Loader2 className="relative h-4 w-4 animate-spin" /> <span className="relative">{T.searching}</span></>
                        : <><Rocket className="relative h-[18px] w-[18px] rtl:-scale-x-100" /> <span className="relative">{T.cta}</span> <ArrowRight className="relative h-4 w-4 rtl:rotate-180" /></>}
                    </motion.button>
                    {/* status line: reassurance, or the lookup error */}
                    <div role={error ? "alert" : undefined}
                      className={`mt-4 flex items-start gap-3 rounded-xl border px-3.5 py-3 text-[13px] transition-colors duration-500 ${error ? "border-rose-300/35 bg-rose-500/[0.08] text-rose-50" : "border-[#e3c372]/20 bg-black/35 text-white/65"}`}>
                      {error
                        ? <AlertCircle className="mt-px h-[18px] w-[18px] flex-shrink-0 text-rose-300" />
                        : <ShieldCheck className="mt-px h-[18px] w-[18px] flex-shrink-0 fill-[#e3c372]/20 text-[#e3c372]" />}
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span key={error ?? "ok"} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.25 }}>
                          {error ?? secure}
                        </motion.span>
                      </AnimatePresence>
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>

            <div className="mt-6 flex flex-col gap-2 ps-1 text-[13px] text-white/60">
              <button type="button" onClick={onDemo} disabled={loading} className="w-fit text-start transition hover:text-white disabled:opacity-50">
                ✦ {T.demo} <span className="font-mono text-[#e3c372]" dir="ltr">DEMO-2026</span>
              </button>
              <p>
                {T.noCode}{" "}
                <Link href="/order?package=constellation" className="font-semibold text-[#e3c372] transition hover:text-[#f6dd8f]">{T.order} <span className="inline-block rtl:rotate-180">→</span></Link>
              </p>
            </div>
            {scanning && (
              <QrScanner labels={{ title: T.scan, hint: T.scanHint, err: T.camErr, close: T.close }}
                onClose={() => setScanning(false)}
                onCode={(c) => { setScanning(false); setCode(c); submit(c); }} />
            )}
          </motion.div>

          {/* ── right: star card + phone with the real chart ── */}
          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.35, duration: 1 }}
            className="relative mx-auto w-full max-w-[560px] lg:me-0">
            {/* orbits */}
            <svg viewBox="0 0 600 600" className="pointer-events-none absolute -inset-[8%] h-[116%] w-[116%] opacity-80" aria-hidden="true">
              <defs>
                <linearGradient id="fe-orb" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#f3d27f" stopOpacity=".1" /><stop offset=".5" stopColor="#f3d27f" stopOpacity=".75" /><stop offset="1" stopColor="#f3d27f" stopOpacity=".1" /></linearGradient>
              </defs>
              <g className="origin-center motion-safe:animate-[spin_90s_linear_infinite]" style={{ transformOrigin: "300px 300px" }}>
                <ellipse cx="300" cy="300" rx="285" ry="120" transform="rotate(-18 300 300)" fill="none" stroke="url(#fe-orb)" strokeWidth="1.2" />
                <circle cx="560" cy="210" r="3" fill="#fff1c4" />
              </g>
              <ellipse cx="300" cy="300" rx="250" ry="95" transform="rotate(14 300 300)" fill="none" stroke="url(#fe-orb)" strokeWidth=".8" />
            </svg>

            <div className="relative flex flex-col items-center py-6 sm:flex-row sm:justify-end">
              {/* star card */}
              <div className="relative order-2 z-20 -mt-24 w-[82%] max-w-[270px] rounded-[1.4rem] sm:order-none sm:absolute sm:start-0 sm:top-1/2 sm:mt-0 sm:w-[58%] sm:max-w-[250px] sm:-translate-y-1/2 p-px bg-gradient-to-b from-[#e3c372]/70 via-[#e3c372]/15 to-[#e3c372]/45 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9),0_0_60px_-20px_rgba(227,195,114,0.45)]">
                <div className="rounded-[1.35rem] bg-[#09080f]/88 px-5 py-5 backdrop-blur-xl">
                  <p className="text-center text-[10px] font-semibold uppercase tracking-[0.3em] text-[#e3c372]">{T.example}</p>
                  <p className="mt-1.5 text-center text-[1.6rem] leading-tight text-[#f6f1e6]" style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}>
                    {demo?.name ?? "…"}
                  </p>
                  <ul className="mt-3 space-y-3 text-[13px]">
                    <Row icon={Spline} k={T.con} v={con ?? "—"} />
                    <li className="flex justify-center text-[#e3c372]/60" aria-hidden="true">
                      <span className="h-px w-full self-center bg-gradient-to-r from-transparent via-[#e3c372]/40 to-transparent" /><Star className="mx-2 h-3 w-3 flex-shrink-0 fill-[#e3c372]" /><span className="h-px w-full self-center bg-gradient-to-r from-transparent via-[#e3c372]/40 to-transparent" />
                    </li>
                    <Row icon={Sparkles} k={T.mag} v={s ? nf(s.mag, 2) : "—"} />
                    <Row icon={Ruler} k={T.dist} v={ly ? `${nf(ly)} ${T.ly}` : "—"} />
                    <Row icon={MapPin} k={T.visible} v={risesInTunis ? T.tunis : T.south} />
                  </ul>
                  <p className="mt-3.5 text-center text-[10px] text-white/40">{T.realData}</p>
                </div>
              </div>

              {/* phone */}
              <button type="button" onClick={onDemo} disabled={loading} aria-label={T.tapDemo}
                className="group relative z-10 w-[64%] max-w-[300px] rotate-[6deg] rtl:-rotate-[6deg] rounded-[2.6rem] p-[3px] text-start transition duration-500 hover:rotate-[3deg] rtl:hover:-rotate-[3deg] hover:scale-[1.02] disabled:cursor-wait"
                style={{ background: "linear-gradient(150deg,#f6dd8f,#7a5a22 35%,#2a2114 60%,#d9ad55)" }}>
                <div className="rounded-[2.45rem] bg-black p-[7px] shadow-[0_50px_120px_-25px_rgba(0,0,0,0.95)]">
                  <div className="relative overflow-hidden rounded-[2.05rem] bg-[#05060d] aspect-[9/19]">
                    <Image src="/media/observatory/phone-bg.webp" alt="" fill sizes="300px" className="object-cover opacity-70" />
                    <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/70" />
                    <div className="relative">
                    <div className="absolute left-1/2 top-2 h-5 w-20 -translate-x-1/2 rounded-full bg-black z-10" />
                    <div className="flex justify-center pt-9"><Logo size={15} showText tagline="" /></div>
                    <div className="mx-auto mt-4 w-[88%]">
                      {s && <RealSkyWindow ra={s.ra} dec={s.dec} con={s.constellation} scale={0.36} fov={42} />}
                    </div>
                    </div>
                    <div className="absolute inset-x-3 bottom-4 z-10 rounded-2xl border border-white/10 bg-white/[0.06] px-3.5 py-2.5 backdrop-blur-md">
                      <p className="flex items-center gap-2 text-[14px] text-[#f6f1e6]" style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}>
                        <Star className="h-3.5 w-3.5 fill-[#e3c372] text-[#e3c372]" /> {demo?.name ?? "…"}
                      </p>
                      <p className="mt-0.5 text-[10.5px] italic text-white/55">{con ? `${T.inCon} : ${con}` : " "}</p>
                      <p className="mt-1.5 flex items-center gap-1 text-[10.5px] font-semibold text-[#e3c372] opacity-80 transition group-hover:opacity-100">
                        {T.tapDemo} <ArrowRight className="h-3 w-3 rtl:rotate-180" />
                      </p>
                    </div>
                  </div>
                </div>
              </button>
            </div>
          </motion.div>
        </div>

        {/* ── what's inside ── */}
        <motion.ul initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.8 }}
          className="mt-14 grid grid-cols-2 gap-px overflow-hidden rounded-[1.4rem] border border-[#e3c372]/25 bg-[#e3c372]/15 lg:grid-cols-4 shadow-[0_0_60px_-30px_rgba(227,195,114,0.6)]">
          {T.f.map(([t, d], i) => {
            const Icon = fIcons[i];
            return (
              <li key={t} className="flex items-center gap-3.5 bg-[#07060e]/90 px-4 py-5 sm:px-6 backdrop-blur">
                <Icon className="h-8 w-8 flex-shrink-0 text-[#e3c372]" strokeWidth={1.2} />
                <div>
                  <p className="text-[13.5px] font-semibold text-[#f6f1e6]">{t}</p>
                  <p className="text-[12px] text-white/50">{d}</p>
                </div>
              </li>
            );
          })}
        </motion.ul>
      </div>
    </motion.section>
  );
}

function Row({ icon: Icon, k, v }: { icon: typeof Star; k: string; v: string }) {
  return (
    <li className="flex items-center gap-3">
      <Icon className="h-5 w-5 flex-shrink-0 text-[#e3c372]" strokeWidth={1.4} />
      <div className="min-w-0">
        <p className="text-[11px] text-white/50">{k}</p>
        <p className="truncate text-[14px] text-[#f6f1e6]">{v}</p>
      </div>
    </li>
  );
}

/* ── QR scanner (browsers with BarcodeDetector): reads the code from the
      QR printed on the star map / certificate (…/lookup?code=XXXX) ── */
type Detector = { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> };

function codeFromQr(raw: string): string | null {
  try {
    const c = new URL(raw).searchParams.get("code");
    if (c) return c.trim().toUpperCase();
  } catch { /* not a URL */ }
  const t = raw.trim().toUpperCase();
  return /^[A-Z0-9][A-Z0-9-]{3,31}$/.test(t) ? t : null;
}

function QrScanner({ labels, onClose, onCode }: {
  labels: { title: string; hint: string; err: string; close: string };
  onClose: () => void; onCode: (code: string) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [err, setErr] = useState(false);
  const done = useRef(false);
  const cb = useRef({ onClose, onCode });
  useEffect(() => { cb.current = { onClose, onCode }; }, [onClose, onCode]);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setInterval> | undefined;
    let live = true;
    const Ctor = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => Detector }).BarcodeDetector;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") cb.current.onClose(); };
    window.addEventListener("keydown", onKey);
    if (!Ctor) { queueMicrotask(() => live && setErr(true)); }
    else {
      const detector = new Ctor({ formats: ["qr_code"] });
      navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false })
        .then((s) => {
          if (!live) { s.getTracks().forEach((t) => t.stop()); return; }
          stream = s;
          const v = video.current;
          if (!v) return;
          v.srcObject = s;
          v.play().catch(() => {});
          timer = setInterval(async () => {
            if (done.current || !v.videoWidth) return;
            try {
              for (const r of await detector.detect(v)) {
                const c = codeFromQr(r.rawValue);
                if (c) { done.current = true; cb.current.onCode(c); return; }
              }
            } catch { /* frame not ready */ }
          }, 300);
        })
        .catch(() => { if (live) setErr(true); });
    }
    return () => {
      live = false;
      if (timer) clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return createPortal(
    <div className="fixed inset-0 z-[200] grid place-items-center bg-black/80 p-5 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={labels.title} onClick={onClose}>
      <div className="relative w-full max-w-sm rounded-[1.6rem] border border-[#e3c372]/35 bg-[#0a0910] p-5 shadow-[0_0_60px_-15px_rgba(227,195,114,0.5)]" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={onClose} aria-label={labels.close} className="absolute end-3 top-3 grid h-9 w-9 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"><X className="h-5 w-5" /></button>
        <p className="pe-10 text-[15px] font-semibold text-[#f6f1e6]">{labels.title}</p>
        <div className="relative mt-4 aspect-square overflow-hidden rounded-2xl bg-black">
          {err
            ? <p className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-white/70">{labels.err}</p>
            : <>
                <video ref={video} playsInline muted className="h-full w-full object-cover" />
                <div className="pointer-events-none absolute inset-[18%] rounded-2xl border-2 border-[#f3d27f] shadow-[0_0_0_999px_rgba(0,0,0,0.35),0_0_24px_rgba(243,210,127,0.6)]" />
              </>}
        </div>
        <p className="mt-3 text-center text-[12.5px] text-white/55">{labels.hint}</p>
      </div>
    </div>,
    document.body,
  );
}
