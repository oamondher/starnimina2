"use client";

/**
 * « Votre étoile existe. Découvrez-la. »
 *
 * Pre-purchase teaser: the visitor gives a date (and optionally a name), we
 * pick a REAL, still-available catalogue star in the matching zodiac
 * constellation, fly the real sky chart to it, and show its true
 * astronomical data plus a watermarked preview of the star map they would
 * receive. Nothing is reserved or saved here; the order flow does that.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, ArrowRight, Loader2, RotateCcw } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { buildSkyChart, fmtRA, fmtDec, fmtDistance } from "@/lib/starmap-poster";
import { constellationFullName } from "@/lib/utils";
import { zodiacForDate } from "@/app/order/_magic/utils";
import { PACKAGES } from "@/lib/packages";

const PremiumStarMap = dynamic(() => import("@/components/PremiumStarMap"), { ssr: false });

type RevealStar = {
  id: string; ra: number; dec: number; mag: number; spect: string | null;
  constellation: string | null; dist: number | null; hipId: number | null;
};

const GOLD = "#e3c372";
const IDLE = { ra: 5.6, dec: 3, field: 72 };
const CLOSE_FIELD = 26;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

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
    // a little variety among the brightest available ones
    return stars[Math.floor(Math.random() * Math.min(5, stars.length))];
  } catch {
    return null;
  }
}

/* ─────────────────────────── Sky canvas ─────────────────────────── */

function SkyLens({ target, onArrived }: { target: RevealStar | null; onArrived: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const view = useRef({ ra: IDLE.ra, dec: IDLE.dec, field: IDLE.field });
  const anim = useRef<{ from: typeof IDLE; to: typeof IDLE; t0: number; dur: number; done: boolean } | null>(null);
  const arrivedAt = useRef<number | null>(null);
  const onArrivedRef = useRef(onArrived);
  useEffect(() => { onArrivedRef.current = onArrived; }, [onArrived]);

  useEffect(() => {
    if (target) {
      anim.current = { from: { ...view.current }, to: { ra: target.ra, dec: target.dec, field: CLOSE_FIELD }, t0: performance.now(), dur: 2600, done: false };
      arrivedAt.current = null;
    } else {
      anim.current = { from: { ...view.current }, to: { ...IDLE, ra: view.current.ra }, t0: performance.now(), dur: 1200, done: false };
      arrivedAt.current = null;
    }
  }, [target]);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(64, now - last); last = now;
      const css = cv.clientWidth;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (cv.width !== Math.round(css * dpr)) { cv.width = Math.round(css * dpr); cv.height = Math.round(css * dpr); }
      const W = cv.width, R = W * 0.47, cx = W / 2, cy = W / 2;

      const a = anim.current;
      if (a && !a.done) {
        const t = reduce ? 1 : Math.min(1, (now - a.t0) / a.dur);
        const k = ease(t);
        let dRa = a.to.ra - a.from.ra;
        if (dRa > 12) dRa -= 24; if (dRa < -12) dRa += 24;
        view.current = {
          ra: (a.from.ra + dRa * k + 24) % 24,
          dec: a.from.dec + (a.to.dec - a.from.dec) * k,
          field: a.from.field + (a.to.field - a.from.field) * k,
        };
        if (t >= 1) {
          a.done = true;
          if (target) { arrivedAt.current = now; onArrivedRef.current(); }
        }
      } else if (!target && !reduce) {
        // idle: the sky turns slowly (sidereal drift, sped up)
        view.current.ra = (view.current.ra + dt * 0.000045) % 24;
      }

      const v = view.current;
      const chart = buildSkyChart(v.ra, v.dec, target?.constellation ?? null, v.field);

      ctx.clearRect(0, 0, W, W);
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
      const bg = ctx.createRadialGradient(cx, cy * 0.9, 0, cx, cy, R);
      bg.addColorStop(0, "#141a3a"); bg.addColorStop(0.6, "#0a0d22"); bg.addColorStop(1, "#04050f");
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, W);

      const P = (p: { u: number; v: number }) => [cx + p.u * R, cy + p.v * R] as const;
      ctx.lineCap = "round";
      for (const l of chart.lines) {
        ctx.strokeStyle = l.own ? "rgba(240,205,120,0.85)" : "rgba(227,195,114,0.28)";
        ctx.lineWidth = (l.own ? 1.6 : 0.9) * (W / 500);
        ctx.beginPath(); ctx.moveTo(...P(l.a)); ctx.lineTo(...P(l.b)); ctx.stroke();
      }
      for (const s of chart.stars) {
        const [x, y] = P(s.p);
        const r = Math.max(0.8, s.r * W * 1.5);
        ctx.fillStyle = "rgba(255,248,230,0.95)";
        ctx.shadowColor = "rgba(255,240,200,0.8)"; ctx.shadowBlur = r * 3;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.shadowBlur = 0;
      ctx.font = `500 ${Math.round(W * 0.019)}px Cinzel, Georgia, serif`;
      ctx.fillStyle = "rgba(227,195,114,0.6)";
      ctx.textAlign = "left";
      for (const l of chart.labels) { const [x, y] = P(l.p); ctx.fillText(l.text, x + W * 0.012, y - W * 0.008); }
      if (chart.constellationLabel && target) {
        const [x, y] = P(chart.constellationLabel.p);
        ctx.textAlign = "center"; ctx.fillStyle = "rgba(240,205,120,0.9)";
        ctx.font = `600 ${Math.round(W * 0.024)}px Cinzel, Georgia, serif`;
        ctx.fillText(chart.constellationLabel.text, x, y);
      }

      // the revealed star: flare that blooms once we arrive
      if (target && arrivedAt.current !== null) {
        const t = Math.min(1, (now - arrivedAt.current) / 900);
        const pulse = 1 + 0.12 * Math.sin(now / 420);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, W * 0.11 * t * pulse);
        g.addColorStop(0, "rgba(255,250,230,1)"); g.addColorStop(0.18, "rgba(255,222,140,0.75)"); g.addColorStop(1, "rgba(255,200,90,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, W * 0.11 * t * pulse, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = `rgba(255,240,200,${0.75 * t})`; ctx.lineWidth = W / 420;
        const L = W * 0.16 * t * pulse;
        ctx.beginPath(); ctx.moveTo(cx - L, cy); ctx.lineTo(cx + L, cy); ctx.moveTo(cx, cy - L); ctx.lineTo(cx, cy + L); ctx.stroke();
        ctx.fillStyle = "#fffdf4"; ctx.beginPath(); ctx.arc(cx, cy, W * 0.008, 0, Math.PI * 2); ctx.fill();
        // aiming ring
        ctx.strokeStyle = `rgba(227,195,114,${0.55 * t})`; ctx.lineWidth = W / 600;
        ctx.setLineDash([W / 160, W / 120]);
        ctx.beginPath(); ctx.arc(cx, cy, W * 0.06, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();

      // gold double ring + cardinal ticks
      ctx.strokeStyle = GOLD; ctx.lineWidth = W / 380;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "rgba(227,195,114,0.35)"; ctx.lineWidth = W / 900;
      ctx.beginPath(); ctx.arc(cx, cy, R * 1.035, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "rgba(227,195,114,0.75)";
      ctx.font = `600 ${Math.round(W * 0.026)}px Cinzel, Georgia, serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("N", cx, cy - R * 0.93);
      ctx.textBaseline = "alphabetic";

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  return <canvas ref={ref} className="w-full aspect-square block" aria-hidden="true" />;
}

/* ─────────────────────────── Section ─────────────────────────── */

export default function StarReveal() {
  const { lang, formatPrice } = useI18n();
  const isAr = lang === "ar";
  const tr = (ar: string, en: string, fr: string) => (isAr ? ar : lang === "en" ? en : fr);

  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "flying" | "revealed" | "error">("idle");
  const [star, setStar] = useState<RevealStar | null>(null);

  const reveal = useCallback(async () => {
    setState("loading");
    const z = zodiacForDate(date || todayIso());
    const s = await pickStar(z?.constellation ?? null);
    if (!s) { setState("error"); return; }
    setStar(s);
    setState("flying");
  }, [date]);

  const reset = () => { setStar(null); setState("idle"); };

  const conName = star?.constellation ? constellationFullName(star.constellation) : "";
  const dist = fmtDistance(star?.dist);
  const visible = (star?.mag ?? 99) <= 6;

  return (
    <section id="decouvrir" className="relative z-10 py-14 md:py-20 px-4 overflow-hidden" style={{ background: "#020108" }}>
      <div className="absolute inset-0 pointer-events-none"
        style={{ background: "radial-gradient(ellipse at 30% 40%, rgba(90,80,200,0.10) 0%, transparent 55%), radial-gradient(ellipse at 75% 60%, rgba(227,195,114,0.07) 0%, transparent 55%)" }} />

      <div className="relative max-w-6xl mx-auto">
        {/* Heading */}
        <div className="text-center mb-10 md:mb-12">
          <div className="hero-eyebrow mb-4" aria-hidden="true">
            <span className="hero-eyebrow-star" />
            <span className="hero-eyebrow-row">
              <span className="hero-eyebrow-line" />
              <span className="hero-eyebrow-text">{tr("نجمتك موجودة", "Your star exists", "Votre étoile existe")}</span>
              <span className="hero-eyebrow-line hero-eyebrow-line--r" />
            </span>
          </div>
          <h2 className={`${isAr ? "font-[family-name:var(--font-arabic)] font-bold" : "hero-title"} text-3xl sm:text-4xl md:text-5xl text-[#f4ede0] leading-tight`}>
            {tr("اكتشفها قبل أن تهديها.", "Discover it before you give it.", "Découvrez-la avant de l'offrir.")}
          </h2>
          <p className="mt-4 text-[#e9e1d2]/70 text-sm md:text-base max-w-2xl mx-auto leading-relaxed">
            {tr(
              "اختر تاريخاً يهمّك: نبحث في السماء الحقيقية عن نجمة متاحة في برجه، ونريك مكانها وبياناتها الفلكية الحقيقية.",
              "Pick a date that matters: we search the real sky for an available star in its constellation and show you where it is, with its true astronomical data.",
              "Choisissez une date qui compte : nous cherchons dans le vrai ciel une étoile disponible dans sa constellation, et nous vous montrons où elle se trouve, avec ses vraies données astronomiques."
            )}
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          {/* Sky lens */}
          <div className="relative mx-auto w-full max-w-[460px]">
            <div className="absolute -inset-8 rounded-full pointer-events-none"
              style={{ background: "radial-gradient(circle, rgba(227,195,114,0.10) 0%, transparent 65%)" }} />
            <SkyLens target={star} onArrived={() => setState("revealed")} />
            {state === "idle" && (
              <p className="absolute bottom-[9%] inset-x-0 text-center text-[11px] tracking-[0.25em] uppercase text-[#e3c372]/60">
                {tr("سماء حقيقية · أبراج حقيقية", "Real sky · real constellations", "Vrai ciel · vraies constellations")}
              </p>
            )}
          </div>

          {/* Form → star card */}
          <div className="w-full max-w-lg mx-auto lg:mx-0">
            <AnimatePresence mode="wait">
              {(state === "idle" || state === "loading" || state === "error") && (
                <motion.div key="form" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
                  className="rounded-3xl border border-[#e3c372]/25 bg-[rgba(12,10,24,0.75)] backdrop-blur p-6 sm:p-8">
                  <label className="block text-[11px] tracking-[0.25em] uppercase text-[#e3c372]/80 mb-2">
                    {tr("لمن؟ (اختياري)", "For whom? (optional)", "Pour qui ? (facultatif)")}
                  </label>
                  <input value={name} onChange={(e) => setName(e.target.value.slice(0, 40))}
                    placeholder={tr("مثال: أمي", "E.g. Mum", "Ex : Maman, Yasmine…")}
                    className="w-full rounded-xl bg-white/[0.04] border border-white/10 focus:border-[#e3c372]/60 outline-none px-4 py-3 text-white placeholder:text-white/30 mb-5" />
                  <label className="block text-[11px] tracking-[0.25em] uppercase text-[#e3c372]/80 mb-2">
                    {tr("تاريخ مميّز", "A special date", "Une date spéciale")}
                  </label>
                  <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
                    className="w-full rounded-xl bg-white/[0.04] border border-white/10 focus:border-[#e3c372]/60 outline-none px-4 py-3 text-white [color-scheme:dark] mb-6" />
                  <button onClick={reveal} disabled={state === "loading"}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-full min-h-[54px] font-semibold text-[#0b0812] transition hover:scale-[1.02] disabled:opacity-70"
                    style={{ background: "linear-gradient(135deg, #f6dd8f 0%, #e3c372 45%, #b8893a 100%)" }}>
                    {state === "loading" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    {tr("اكشف عن نجمتها", "Reveal their star", "Révéler son étoile")}
                  </button>
                  {state === "error" && (
                    <p className="mt-3 text-sm text-red-300/90">{tr("تعذّر الوصول إلى السجل، حاول مجدداً.", "The registry could not be reached. Please try again.", "Le registre n'a pas pu être consulté. Réessayez.")}</p>
                  )}
                  <p className="mt-4 text-xs text-white/40 leading-relaxed">
                    {tr("بدون تسجيل وبدون دفع. لا يتم حجز أي شيء في هذه المرحلة.", "No sign-up, no payment. Nothing is reserved at this stage.", "Sans inscription, sans paiement. Rien n'est réservé à ce stade.")}
                  </p>
                </motion.div>
              )}

              {state === "flying" && (
                <motion.div key="fly" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="text-center lg:text-start py-10">
                  <p className="text-[#e3c372] tracking-[0.3em] uppercase text-xs animate-pulse">
                    {tr("نتّجه نحو نجمتها…", "Travelling to their star…", "En route vers son étoile…")}
                  </p>
                </motion.div>
              )}

              {state === "revealed" && star && (
                <motion.div key="card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
                  className="rounded-3xl border border-[#e3c372]/30 bg-[rgba(12,10,24,0.8)] backdrop-blur p-6 sm:p-8">
                  <p className="text-[11px] tracking-[0.3em] uppercase text-[#e3c372]/80">
                    {tr("نجمة حقيقية، ما زالت بلا اسم في سجلّنا", "A real star, still unnamed in our registry", "Une vraie étoile, encore sans nom dans notre registre")}
                  </p>
                  <h3 className="mt-2 text-2xl sm:text-3xl text-[#f4ede0]" style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontWeight: 600 }}>
                    {star.hipId ? `HIP ${star.hipId}` : tr("نجمة من الكتالوج", "Catalogue star", "Étoile du catalogue")}
                    {conName && <span className="text-[#e3c372]"> · {conName}</span>}
                  </h3>
                  <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
                    <div><dt className="text-[10px] tracking-[0.2em] uppercase text-white/45">{tr("المطلع المستقيم", "Right ascension", "Ascension droite")}</dt><dd className="text-white/90 font-mono">{fmtRA(star.ra)}</dd></div>
                    <div><dt className="text-[10px] tracking-[0.2em] uppercase text-white/45">{tr("الميل", "Declination", "Déclinaison")}</dt><dd className="text-white/90 font-mono">{fmtDec(star.dec)}</dd></div>
                    <div><dt className="text-[10px] tracking-[0.2em] uppercase text-white/45">{tr("القدر الظاهري", "Magnitude", "Magnitude")}</dt><dd className="text-white/90">{star.mag.toFixed(2).replace(".", ",")}{visible && <span className="text-[#e3c372]/80"> · {tr("مرئية بالعين المجردة", "naked-eye visible", "visible à l'œil nu")}</span>}</dd></div>
                    {dist && <div><dt className="text-[10px] tracking-[0.2em] uppercase text-white/45">{tr("المسافة", "Distance", "Distance")}</dt><dd className="text-white/90">{dist.replace("AL", tr("سنة ضوئية", "light-years", "années-lumière"))}</dd></div>}
                  </dl>
                  <p className="mt-5 text-xs text-white/45 leading-relaxed">
                    {tr(
                      "الاسم رمزي ويُسجَّل في سجل StarNomina. النجمة النهائية تُختار عند الطلب.",
                      "The name is symbolic and recorded in the StarNomina registry. The final star is chosen when you order.",
                      "Le nom est symbolique et inscrit au registre StarNomina. L'étoile définitive est choisie lors de la commande."
                    )}
                  </p>
                  <div className="mt-6 flex flex-col sm:flex-row gap-3">
                    <Link href="/order?package=constellation"
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-full min-h-[52px] font-semibold text-[#0b0812] transition hover:scale-[1.02]"
                      style={{ background: "linear-gradient(135deg, #f6dd8f 0%, #e3c372 45%, #b8893a 100%)" }}>
                      {tr("أعطها اسماً", "Give it a name", "Lui donner un nom")} <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                    </Link>
                    <button onClick={reset} className="inline-flex items-center justify-center gap-2 rounded-full min-h-[52px] px-5 border border-white/15 text-white/75 hover:text-white hover:border-white/30 transition">
                      <RotateCcw className="w-4 h-4" /> {tr("تاريخ آخر", "Another date", "Une autre date")}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* What you will give: the real map, generated from this star */}
        <AnimatePresence>
          {state === "revealed" && star && (
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.3 }}
              className="mt-14 md:mt-16 grid md:grid-cols-[minmax(0,340px)_1fr] gap-8 md:gap-12 items-center">
              <div className="mx-auto w-full max-w-[340px] rounded-2xl overflow-hidden shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] ring-1 ring-[#e3c372]/25">
                <PremiumStarMap
                  starName={name.trim() || tr("اسم من تحب", "Their name", "Son prénom")}
                  date={date || todayIso()}
                  highlight={{ ra: star.ra, dec: star.dec }}
                  mag={star.mag} distPc={star.dist} constellation={star.constellation} hipId={star.hipId}
                  model="celeste" size={340} isPaid={false}
                />
              </div>
              <div className="text-center md:text-start">
                <p className="text-[11px] tracking-[0.3em] uppercase text-[#e3c372]/80">{tr("هذا ما ستهديه", "This is what you will give", "Voici ce que vous allez offrir")}</p>
                <h3 className={`${isAr ? "font-[family-name:var(--font-arabic)] font-bold" : "hero-title"} mt-2 text-3xl md:text-4xl text-[#f4ede0]`}>
                  {tr("خريطة سمائها، محسوبة لهذه النجمة.", "Their sky map, computed for this very star.", "Sa carte du ciel, calculée pour cette étoile.")}
                </h3>
                <p className="mt-4 text-[#e9e1d2]/70 leading-relaxed max-w-xl md:mx-0 mx-auto">
                  {tr(
                    "هذه معاينة حقيقية أنشأها نظامنا من بيانات النجمة أعلاه: الأبراج الحقيقية حولها، وإحداثياتها، وقدرها. بعد الطلب تحصل على النسخة الكاملة بدون علامة مائية، جاهزة للطباعة والتأطير.",
                    "This is a genuine preview generated by our system from the star above: the real constellations around it, its coordinates and magnitude. After ordering you receive the full version, without watermark, ready to print and frame.",
                    "Cet aperçu est généré par notre système à partir de l'étoile ci-dessus : les vraies constellations qui l'entourent, ses coordonnées, sa magnitude. Après la commande, vous recevez la version complète, sans filigrane, prête à imprimer et à encadrer."
                  )}
                </p>
                <Link href="/order?package=constellation"
                  className="mt-6 inline-flex items-center gap-2 rounded-full min-h-[52px] px-8 font-semibold text-[#0b0812] transition hover:scale-[1.03]"
                  style={{ background: "linear-gradient(135deg, #f6dd8f 0%, #e3c372 45%, #b8893a 100%)" }}>
                  {tr("أهدِ نجمة", "Gift a star", "Offrir une étoile")} · {tr("ابتداءً من", "from", "dès")} {formatPrice(PACKAGES.constellation.price)}
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
