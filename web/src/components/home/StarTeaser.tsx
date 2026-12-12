"use client";

/**
 * « Votre étoile existe » — one compact, playful band (no big frames).
 *
 * One tap ("Découvrir une étoile") flies a small sky lens to a REAL,
 * still-unnamed catalogue star. Its true data appears
 * as a small ticket; the generated star map and the framed examples open in
 * a lightbox only on demand, so the page stays light. Nothing is reserved.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, ArrowRight, Loader2, X, RotateCcw, Map as MapIcon } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { fmtRA, fmtDec, fmtDistance } from "@/lib/starmap-poster";
import { equatorialToHorizontal, lst } from "@/lib/sky-engine/astro";
import { constellationFullName } from "@/lib/utils";
import { PACKAGES } from "@/lib/packages";

const PremiumStarMap = dynamic(() => import("@/components/PremiumStarMap"), { ssr: false });

type RevealStar = {
  id: string; ra: number; dec: number; mag: number;
  constellation: string | null; dist: number | null; hipId: number | null;
};

/** The lens shows the real sky over Tunis (the reveal only picks stars visible there). */
const LENS = { lat: 36.81, lon: 10.18 };
const LENS_SRC = `/embed/sky?mode=immersive&ui=bare&art=0&lat=${LENS.lat}&lon=${LENS.lon}&place=Tunis&tz=Africa%2FTunis`;
const MIN_ALT = 25;
const LENS_SCALE = 0.42;
const LENS_FOV = 38;

/** Constellations spread around the sky (centre RA in hours) to find one near the meridian. */
const MERIDIAN_CONS: [string, number][] = [
  ["And", 0.8], ["Ari", 2.6], ["Per", 3.4], ["Tau", 4.7], ["Ori", 5.6], ["Aur", 6], ["Gem", 7.1], ["Cnc", 8.6],
  ["Leo", 10.7], ["UMa", 11.3], ["Vir", 13.4], ["Boo", 14.7], ["Lib", 15.2], ["Her", 17.2], ["Oph", 17.3],
  ["Lyr", 18.8], ["Aql", 19.7], ["Cyg", 20.6], ["Cap", 21], ["Peg", 22.7], ["Aqr", 22.3], ["Psc", 0.5],
];

const FRAMES = [
  { thumb: "/media/showcase/poster-shelf-thumb.webp", full: "/media/showcase/poster-shelf.webp", w: 1211, h: 1299 },
  { thumb: "/media/showcase/poster-flat-thumb.webp", full: "/media/showcase/poster-flat.webp", w: 1122, h: 1402 },
  { thumb: "/media/showcase/poster-arabic-thumb.webp", full: "/media/showcase/poster-arabic.webp", w: 1213, h: 1297 },
];

/** Card positions in the mini fan: stacked, or spread on hover. */
function fanTransform(i: number, spread: boolean): string {
  const x = (i - 1) * (spread ? 62 : 34);
  const r = (i - 1) * (spread ? 16 : 11);
  const y = i === 1 ? (spread ? -12 : -4) : 0;
  const s = i === 1 && spread ? 1.06 : 1;
  return `translate(${x}px, ${y}px) rotate(${r}deg) scale(${s})`;
}

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

async function fetchStars(extra: Record<string, string>): Promise<RevealStar[]> {
  const p = new URLSearchParams({ mode: "pick", package: "constellation", minMag: "1", maxMag: "5.5", unnamed: "1", ...extra });
  const r = await fetch(`/api/stars?${p}`, { cache: "no-store" });
  if (!r.ok) throw new Error(`stars ${r.status}`);
  return ((await r.json()) as { stars?: RevealStar[] }).stars ?? [];
}

/**
 * A real, still-unnamed catalogue star that is ABOVE the horizon in the lens
 * (Tunis, at the time the engine shows: now, or tonight's preview by day).
 */
async function pickStar(): Promise<RevealStar | null> {
  try {
    const { nightPreviewTime } = await import("@/components/sky/ImmersiveUI");
    const now = new Date();
    const t = nightPreviewTime(LENS.lat, LENS.lon, now) ?? now;
    const sid = lst(t, LENS.lon);
    const hourGap = (ra: number) => { const d = Math.abs(ra - sid) % 24; return Math.min(d, 24 - d); };
    const near = [...MERIDIAN_CONS].sort((x, y) => hourGap(x[1]) - hourGap(y[1])).slice(0, 2).map(([c]) => c);

    const lists = await Promise.all([
      fetchStars({ lat: String(LENS.lat) }),
      ...near.map((c) => fetchStars({ constellation: c })),
    ]);
    const seen = new Set<string>();
    const pool = lists.flat()
      .filter((x) => !seen.has(x.id) && seen.add(x.id))
      .filter((x) => equatorialToHorizontal(x.ra, x.dec, LENS.lat, LENS.lon, t).alt > MIN_ALT)
      .sort((x, y) => x.mag - y.mag);
    if (!pool.length) return null;
    return pool[Math.floor(Math.random() * Math.min(8, pool.length))];
  } catch {
    return null;
  }
}

/* ───────────────────── Real sky lens (live engine, look-only) ───────────────────── */

/**
 * The REAL sky engine (/embed/sky, bare immersive) over Tunis, shrunk into a
 * small round window. It is look-only: no pointer, no focus, no keyboard —
 * the only thing that moves it is the reveal message sent by this band.
 */
function RealSkyLens({ target, onArrived }: { target: RevealStar | null; onArrived: () => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [mounted, setMounted] = useState(false);
  const [shown, setShown] = useState(false);
  const [listening, setListening] = useState(false);
  const isMobileRef = useRef(false);
  const [isMobile, setIsMobile] = useState(false);
  const onArrivedRef = useRef(onArrived);
  const targetRef = useRef(target);
  useEffect(() => { onArrivedRef.current = onArrived; targetRef.current = target; }, [onArrived, target]);

  // Detect mobile + set up observer in one effect to avoid race conditions
  useEffect(() => {
    const mobile = window.innerWidth < 768;
    isMobileRef.current = mobile;
    setIsMobile(mobile);
    if (mobile) return;
    const el = wrap.current;
    if (!el) return;
    let io: IntersectionObserver | null = null;
    const raf = requestAnimationFrame(() => {
      io = new IntersectionObserver(([e]) => {
        if (e.isIntersecting) { setMounted(true); io?.disconnect(); }
      }, { rootMargin: "400px 0px" });
      io.observe(el);
    });
    return () => { cancelAnimationFrame(raf); io?.disconnect(); };
  }, []);

  // On mobile, skip the heavy iframe — fire onArrived after a short delay
  useEffect(() => {
    if (!isMobile || !target) return;
    const t = setTimeout(() => onArrivedRef.current(), 800);
    return () => clearTimeout(t);
  }, [isMobile, target]);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
      const d = e.data as { source?: string; type?: string } | null;
      if (!d || d.source !== "starnomina-sky") return;
      if (d.type === "sky-ready") setShown(true);
      else if (d.type === "sky-listening") { setShown(true); setListening(true); }
      else if (d.type === "sky-revealed") {
        onArrivedRef.current();
        // the reveal lands very close; ease back so the whole constellation fits the small window
        const t = targetRef.current;
        if (t) frame.current?.contentWindow?.postMessage({ type: "navigateToStar", ra: t.ra, dec: t.dec, fov: LENS_FOV }, window.location.origin);
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  // Never leave the visitor waiting if the engine cannot start (no WebGL…)
  useEffect(() => {
    if (!target) return;
    const t = setTimeout(() => onArrivedRef.current(), 12000);
    return () => clearTimeout(t);
  }, [target]);

  useEffect(() => {
    if (!target || !listening) return;
    frame.current?.contentWindow?.postMessage({
      type: "reveal", ra: target.ra, dec: target.dec,
      name: target.hipId ? `HIP ${target.hipId}` : undefined,
      con: target.constellation ?? undefined,
    }, window.location.origin);
  }, [target, listening]);

  return (
    <div ref={wrap} className="relative w-full aspect-square rounded-full overflow-hidden select-none pointer-events-none"
      style={{ background: "radial-gradient(circle at 50% 40%, #161c40, #0a0d22 65%, #04050f)", boxShadow: "0 0 0 1.5px #e3c372, 0 0 28px -6px rgba(227,195,114,0.45)" }}
      aria-hidden="true">
      {!shown && !isMobile && <div className="absolute inset-0 rounded-full animate-pulse" style={{ background: "radial-gradient(circle at 50% 55%, rgba(227,195,114,0.10), transparent 60%)" }} />}
      {/* On mobile, show a static starfield CSS; on desktop, load the full sky engine */}
      {isMobile && (
        <div className="absolute inset-0" style={{
          background: "radial-gradient(circle at 50% 40%, #1a2050, #0a0d22 65%, #04050f)",
          backgroundImage: "radial-gradient(1px 1px at 20% 30%, rgba(255,255,255,0.8), transparent), radial-gradient(1px 1px at 60% 20%, rgba(255,255,255,0.6), transparent), radial-gradient(1px 1px at 40% 70%, rgba(255,255,255,0.7), transparent), radial-gradient(1px 1px at 80% 50%, rgba(255,255,255,0.5), transparent), radial-gradient(1px 1px at 15% 80%, rgba(255,255,255,0.6), transparent), radial-gradient(circle at 50% 40%, #1a2050, #0a0d22 65%, #04050f)",
        }} />
      )}
      {!isMobile && (mounted || target) && (
        <iframe
          ref={frame}
          src={LENS_SRC}
          title="Ciel réel"
          tabIndex={-1}
          loading="lazy"
          className="absolute top-0 left-0 border-0 transition-opacity duration-700"
          style={{
            // rendered larger then shrunk: a true miniature (labels and HUD scale down with the sky)
            width: `${100 / LENS_SCALE}%`, height: `${100 / LENS_SCALE}%`,
            transform: `scale(${LENS_SCALE})`, transformOrigin: "0 0",
            opacity: shown ? 1 : 0, pointerEvents: "none",
          }}
        />
      )}
      {/* soft inner vignette so the window reads as a lens */}
      <div className="absolute inset-0 rounded-full" style={{ boxShadow: "inset 0 0 22px 6px rgba(2,1,8,0.75)" }} />
    </div>
  );
}

/* ───────────────────────────── Band ───────────────────────────── */

export default function StarTeaser() {
  const { lang, formatPrice } = useI18n();
  const isAr = lang === "ar";
  const tr = (ar: string, en: string, fr: string) => (isAr ? ar : lang === "en" ? en : fr);

  const [state, setState] = useState<"idle" | "loading" | "flying" | "revealed" | "error">("idle");
  const [star, setStar] = useState<RevealStar | null>(null);
  const [box, setBox] = useState<null | { kind: "map" } | { kind: "frame"; i: number }>(null);
  const [spread, setSpread] = useState(false);

  // same rule as the engine: by day it shows tonight's sky, so say so
  const [skyWhen, setSkyWhen] = useState<"now" | "tonight" | null>(null);
  useEffect(() => {
    let live = true;
    import("@/components/sky/ImmersiveUI").then(({ nightPreviewTime }) => {
      if (live) setSkyWhen(nightPreviewTime(LENS.lat, LENS.lon, new Date()) ? "tonight" : "now");
    }).catch(() => {});
    return () => { live = false; };
  }, []);

  const onArrived = useCallback(() => setState((s) => (s === "flying" ? "revealed" : s)), []);

  const reveal = useCallback(async () => {
    setState("loading");
    const s = await pickStar();
    if (!s) { setState("error"); return; }
    setStar(s); setState("flying");
  }, []);

  useEffect(() => {
    if (!box) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setBox(null);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [box]);

  const conName = star?.constellation ? constellationFullName(star.constellation) : "";
  const dist = fmtDistance(star?.dist);

  return (
    <section className="relative z-10 py-10 md:py-14 px-4" style={{ background: "#020108" }}>
      <div className="relative max-w-5xl mx-auto rounded-[2rem] border border-[#e3c372]/20 bg-[linear-gradient(135deg,rgba(20,18,40,0.85),rgba(8,7,18,0.9))] px-5 py-7 sm:px-8 md:px-10 md:py-9 overflow-hidden">
        <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full pointer-events-none" style={{ background: "radial-gradient(circle, rgba(227,195,114,0.10), transparent 70%)" }} />

        <div className="relative grid md:grid-cols-[150px_1fr_auto] gap-6 md:gap-9 items-center">
          {/* lens */}
          <div className="w-[128px] md:w-[150px] mx-auto">
            <RealSkyLens target={star} onArrived={onArrived} />
            {skyWhen && (
              <p className="mt-2 text-center text-[10px] tracking-[0.14em] uppercase text-white/40">
                {skyWhen === "tonight"
                  ? tr("سماء تونس الحقيقية · الليلة", "Real sky · Tunis, tonight", "Ciel réel · Tunis, ce soir")
                  : tr("سماء تونس الحقيقية · الآن", "Real sky · Tunis, now", "Ciel réel · Tunis, maintenant")}
              </p>
            )}
          </div>

          {/* sentence → ticket */}
          <div className="min-w-0 text-center md:text-start">
            <p className="text-[10px] tracking-[0.32em] uppercase text-[#e3c372]/75 mb-2">✦ {tr("نجمتك موجودة", "Your star exists", "Votre étoile existe")}</p>

            <AnimatePresence mode="wait">
              {state !== "revealed" || !star ? (
                <motion.div key="ask" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                  <p className={`${isAr ? "font-[family-name:var(--font-arabic)]" : "hero-title"} text-[1.6rem] sm:text-[2rem] leading-tight text-[#f4ede0]`}>
                    {tr("نجمة حقيقية تنتظر اسماً.", "A real star is waiting for a name.", "Une vraie étoile attend un nom.")}
                  </p>
                  <p className="mt-1.5 text-sm text-[#e9e1d2]/60">
                    {tr("اكتشف واحدة من الكتالوج، ببياناتها الفلكية الحقيقية.", "Discover one from the catalogue, with its real astronomical data.", "Découvrez-en une du catalogue, avec ses vraies données astronomiques.")}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center md:justify-start gap-3">
                    <button onClick={reveal} disabled={state === "loading" || state === "flying"}
                      className="inline-flex items-center gap-2 rounded-full px-6 min-h-[46px] font-semibold text-[#0b0812] transition hover:scale-[1.03] disabled:opacity-75"
                      style={{ background: "linear-gradient(135deg, #f6dd8f, #e3c372 50%, #b8893a)" }}>
                      {state === "loading" || state === "flying" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                      {state === "flying" ? tr("نتّجه إليها…", "Travelling…", "En route…") : tr("اكتشف نجمة", "Discover a star", "Découvrir une étoile")}
                    </button>
                    <span className="text-xs text-white/40">{tr("مجاناً، بدون تسجيل", "Free, no sign-up", "Gratuit, sans inscription")}</span>
                  </div>
                  {state === "error" && <p className="mt-2 text-sm text-red-300/90">{tr("تعذّر الوصول إلى السجل.", "The registry could not be reached.", "Le registre n'a pas pu être consulté.")}</p>}
                </motion.div>
              ) : (
                <motion.div key="ticket" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
                  <p className={`${isAr ? "font-[family-name:var(--font-arabic)]" : "hero-title"} text-[1.45rem] sm:text-[1.8rem] leading-snug text-[#f4ede0]`}>
                    {tr("ها هي: ", "Here it is: ", "La voici : ")}
                    {" "}<span className="whitespace-nowrap">{star.hipId ? `HIP ${star.hipId}` : ""}{conName && <span className="text-[#e3c372]"> · {conName}</span>}</span>
                  </p>
                  <div className="mt-3 flex flex-wrap justify-center md:justify-start gap-2 text-[11px] sm:text-xs">
                    {[
                      [tr("م.م", "RA", "AD"), fmtRA(star.ra)],
                      [tr("ميل", "Dec", "Déc"), fmtDec(star.dec)],
                      [tr("قدر", "Mag", "Mag"), star.mag.toFixed(2).replace(".", ",")],
                      ...(dist ? [[tr("مسافة", "Dist", "Dist"), dist]] : []),
                    ].map(([k, v]) => (
                      <span key={k} className="rounded-full border border-[#e3c372]/25 bg-white/[0.03] px-3 py-1 text-white/80">
                        <span className="text-[#e3c372]/70 me-1">{k}</span><span className="font-mono">{v}</span>
                      </span>
                    ))}
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-center md:justify-start gap-2.5">
                    <button onClick={() => setBox({ kind: "map" })}
                      className="inline-flex items-center gap-2 rounded-full px-5 min-h-[44px] border border-[#e3c372]/45 text-[#f0d79a] hover:bg-[#e3c372]/10 transition">
                      <MapIcon className="w-4 h-4" /> {tr("شاهد خريطتها", "See its map", "Voir sa carte")}
                    </button>
                    <Link href="/order?package=constellation"
                      className="inline-flex items-center gap-2 rounded-full px-5 min-h-[44px] font-semibold text-[#0b0812] transition hover:scale-[1.03]"
                      style={{ background: "linear-gradient(135deg, #f6dd8f, #e3c372 50%, #b8893a)" }}>
                      {tr("أعطها اسماً", "Name it", "Lui donner un nom")} · {formatPrice(PACKAGES.constellation.price)} <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                    </Link>
                    <button onClick={() => { setStar(null); setState("idle"); }} aria-label={tr("نجمة أخرى", "Another star", "Une autre étoile")}
                      className="w-11 h-11 inline-flex items-center justify-center rounded-full text-white/50 hover:text-white transition">
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="mt-3 text-[11px] text-white/35">{tr("اسم رمزي في سجل StarNomina · النجمة النهائية تُختار عند الطلب", "Symbolic name in the StarNomina registry · the final star is chosen when ordering", "Nom symbolique au registre StarNomina · l'étoile définitive est choisie à la commande")}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* mini frame fan */}
          <div className="justify-self-center md:justify-self-end">
            <div className="frame-fan relative w-[176px] h-[124px]" onMouseEnter={() => setSpread(true)} onMouseLeave={() => setSpread(false)} onFocus={() => setSpread(true)} onBlur={() => setSpread(false)} role="group" aria-label={tr("أمثلة مؤطرة", "Framed examples", "Exemples encadrés")}>
              {FRAMES.map((f, i) => (
                <button key={f.thumb} onClick={() => setBox({ kind: "frame", i })}
                  style={{ transform: fanTransform(i, spread), zIndex: i === 1 ? 2 : 1 }}
                  className="frame-card absolute top-0 left-1/2 w-[78px] h-[98px] -ml-[39px] rounded-lg overflow-hidden ring-1 ring-[#e3c372]/40 shadow-[0_10px_30px_-8px_rgba(0,0,0,0.9)] transition-[transform,box-shadow] duration-500 ease-out hover:!z-[3] hover:shadow-[0_14px_40px_-8px_rgba(227,195,114,0.4)]"
                  aria-label={tr("تكبير المثال", "Enlarge example", "Agrandir l'exemple")}>
                  <Image src={f.thumb} alt="" fill sizes="80px" className="object-cover" loading="lazy" />
                </button>
              ))}
            </div>
            <p className="text-center text-[10px] tracking-[0.18em] uppercase text-white/35 -mt-1">{tr("أمثلة · توضيحية", "Examples · illustrative", "Exemples · illustration")}</p>
          </div>
        </div>
      </div>

      {/* lightbox in a portal (an ancestor traps fixed positioning); loads the map / full image on demand */}
      {typeof document !== "undefined" && createPortal(<AnimatePresence>
        {box && (
          <motion.div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setBox(null)}>
            <motion.div initial={{ scale: 0.94, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96 }}
              className="relative max-h-[88vh]" onClick={(e) => e.stopPropagation()}>
              <button onClick={() => setBox(null)} aria-label={tr("إغلاق", "Close", "Fermer")}
                className="absolute -top-3 -right-3 z-10 w-10 h-10 rounded-full bg-[#141226] border border-[#e3c372]/40 text-white flex items-center justify-center">
                <X className="w-4 h-4" />
              </button>
              {box.kind === "map" && star ? (
                <div className="w-[min(86vw,58vh,380px)] rounded-xl overflow-hidden ring-1 ring-[#e3c372]/30">
                  <PremiumStarMap starName={tr("اسم من تحب", "Their name", "Son prénom")} date={todayIso()}
                    highlight={{ ra: star.ra, dec: star.dec }} mag={star.mag} distPc={star.dist}
                    constellation={star.constellation} hipId={star.hipId} model="celeste" size={380} isPaid={false} />
                  <p className="bg-[#0b0a16] text-center text-[11px] text-white/50 py-2 px-3">{tr("معاينة حقيقية لهذه النجمة · بدون علامة مائية بعد الطلب", "Real preview for this star · no watermark after ordering", "Aperçu réel de cette étoile · sans filigrane après la commande")}</p>
                </div>
              ) : box.kind === "frame" ? (
                <div className="relative w-[min(88vw,72vh)] rounded-xl overflow-hidden ring-1 ring-[#e3c372]/30" style={{ aspectRatio: `${FRAMES[box.i].w} / ${FRAMES[box.i].h}` }}>
                  <Image src={FRAMES[box.i].full} alt="" fill sizes="(max-width: 768px) 88vw, 560px" className="object-cover" />
                  <p className="absolute bottom-0 inset-x-0 bg-black/60 text-center text-[11px] text-white/70 py-2">{tr("صورة توضيحية · خريطتك تُنشأ ببيانات نجمتك الحقيقية", "Illustrative visual · your map uses your star's real data", "Visuel d'illustration · votre carte utilise les vraies données de votre étoile")}</p>
                </div>
              ) : null}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>, document.body)}

    </section>
  );
}
