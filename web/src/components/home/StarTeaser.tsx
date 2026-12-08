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
import { buildSkyChart, fmtRA, fmtDec, fmtDistance } from "@/lib/starmap-poster";
import { constellationFullName } from "@/lib/utils";
import { PACKAGES } from "@/lib/packages";

const PremiumStarMap = dynamic(() => import("@/components/PremiumStarMap"), { ssr: false });

type RevealStar = {
  id: string; ra: number; dec: number; mag: number;
  constellation: string | null; dist: number | null; hipId: number | null;
};

const IDLE = { ra: 5.6, dec: 3, field: 70 };
const CLOSE_FIELD = 30;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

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

async function pickStar(constellation: string | null): Promise<RevealStar | null> {
  const p = new URLSearchParams({ mode: "pick", package: "constellation", minMag: "1", maxMag: "5.5", unnamed: "1" });
  if (constellation) p.set("constellation", constellation);
  try {
    const r = await fetch(`/api/stars?${p}`, { cache: "no-store" });
    if (!r.ok) return null;
    const { stars } = (await r.json()) as { stars?: RevealStar[] };
    if (!stars?.length) return constellation ? pickStar(null) : null;
    // keep stars that climb well above the horizon from Tunisia (≈ 36° N)
    const seen = stars.filter((x) => x.dec > -25);
    const pool = seen.length ? seen : stars;
    return pool[Math.floor(Math.random() * Math.min(6, pool.length))];
  } catch {
    return null;
  }
}

/* ───────────────────── Sky lens (small, paused off-screen) ───────────────────── */

function SkyLens({ target, onArrived }: { target: RevealStar | null; onArrived: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const view = useRef({ ...IDLE });
  const anim = useRef<{ from: typeof IDLE; to: typeof IDLE; t0: number; dur: number; done: boolean } | null>(null);
  const arrivedAt = useRef<number | null>(null);
  const onArrivedRef = useRef(onArrived);
  useEffect(() => { onArrivedRef.current = onArrived; }, [onArrived]);

  useEffect(() => {
    anim.current = target
      ? { from: { ...view.current }, to: { ra: target.ra, dec: target.dec, field: CLOSE_FIELD }, t0: performance.now(), dur: 2200, done: false }
      : { from: { ...view.current }, to: { ...IDLE, ra: view.current.ra }, t0: performance.now(), dur: 900, done: false };
    arrivedAt.current = null;
  }, [target]);

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, visible = false, last = performance.now();

    const draw = (now: number) => {
      raf = 0;
      if (!visible) return;
      const dt = Math.min(64, now - last); last = now;
      const css = cv.clientWidth;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (cv.width !== Math.round(css * dpr)) { cv.width = Math.round(css * dpr); cv.height = cv.width; }
      const W = cv.width, R = W * 0.47, c = W / 2;

      const a = anim.current;
      if (a && !a.done) {
        const t = reduce ? 1 : Math.min(1, (now - a.t0) / a.dur);
        const k = ease(t);
        let dRa = a.to.ra - a.from.ra;
        if (dRa > 12) dRa -= 24;
        if (dRa < -12) dRa += 24;
        view.current = { ra: (a.from.ra + dRa * k + 24) % 24, dec: a.from.dec + (a.to.dec - a.from.dec) * k, field: a.from.field + (a.to.field - a.from.field) * k };
        if (t >= 1) { a.done = true; if (target) { arrivedAt.current = now; onArrivedRef.current(); } }
      } else if (!target && !reduce) {
        view.current.ra = (view.current.ra + dt * 0.00005) % 24;
      }

      const v = view.current;
      const chart = buildSkyChart(v.ra, v.dec, target?.constellation ?? null, v.field);
      ctx.clearRect(0, 0, W, W);
      ctx.save();
      ctx.beginPath(); ctx.arc(c, c, R, 0, Math.PI * 2); ctx.clip();
      const bg = ctx.createRadialGradient(c, c * 0.85, 0, c, c, R);
      bg.addColorStop(0, "#161c40"); bg.addColorStop(0.65, "#0a0d22"); bg.addColorStop(1, "#04050f");
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, W);
      const P = (p: { u: number; v: number }) => [c + p.u * R, c + p.v * R] as const;
      for (const l of chart.lines) {
        ctx.strokeStyle = l.own ? "rgba(240,205,120,0.9)" : "rgba(227,195,114,0.3)";
        ctx.lineWidth = (l.own ? 1.5 : 0.8) * (W / 300);
        ctx.beginPath(); ctx.moveTo(...P(l.a)); ctx.lineTo(...P(l.b)); ctx.stroke();
      }
      ctx.fillStyle = "rgba(255,248,230,0.95)";
      for (const s of chart.stars) {
        const [x, y] = P(s.p);
        ctx.beginPath(); ctx.arc(x, y, Math.max(0.9, s.r * W * 1.7), 0, Math.PI * 2); ctx.fill();
      }
      if (target && arrivedAt.current !== null) {
        const t = Math.min(1, (now - arrivedAt.current) / 800);
        const pulse = 1 + 0.12 * Math.sin(now / 420);
        const rr = W * 0.16 * t * pulse;
        const g = ctx.createRadialGradient(c, c, 0, c, c, rr);
        g.addColorStop(0, "rgba(255,250,230,1)"); g.addColorStop(0.2, "rgba(255,222,140,0.7)"); g.addColorStop(1, "rgba(255,200,90,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c, c, rr, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = `rgba(255,240,200,${0.8 * t})`; ctx.lineWidth = W / 260;
        const L = W * 0.2 * t * pulse;
        ctx.beginPath(); ctx.moveTo(c - L, c); ctx.lineTo(c + L, c); ctx.moveTo(c, c - L); ctx.lineTo(c, c + L); ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = "#e3c372"; ctx.lineWidth = W / 220;
      ctx.beginPath(); ctx.arc(c, c, R, 0, Math.PI * 2); ctx.stroke();
      raf = requestAnimationFrame(draw);
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(draw); }
    });
    io.observe(cv);
    return () => { io.disconnect(); if (raf) cancelAnimationFrame(raf); };
  }, [target]);

  return <canvas ref={ref} className="w-full aspect-square block" aria-hidden="true" />;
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

  const reveal = useCallback(async () => {
    setState("loading");
    const s = await pickStar(null);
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
            <SkyLens target={star} onArrived={() => setState("revealed")} />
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
