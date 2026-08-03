"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import { NAMED_STARS } from "@/lib/sky-engine/catalog";
import { CONSTELLATIONS } from "@/lib/sky-engine/constellations";

/**
 * PremiumStarMap — a museum-grade celestial poster.
 *
 * The artwork (circular NASA-inspired sky chart, Milky Way, astronomical grid,
 * constellations, gold filet frame and the golden central star) is a single
 * high-resolution image, identical for every order. We only *engrave* the
 * personal text into the calm dark space beneath the chart: the star name, its
 * celestial coordinates, the observation place, date & time and an optional
 * custom caption — all derived from what the buyer entered — set in premium
 * serif faces (Playfair Display + Cinzel) with a discreet gold ornament that
 * echoes the frame.
 */

export const STARMAP_TEMPLATE = "/media/starmap-poster.png";

/* Native artwork is 1024×1536 → aspect ratio 1.5 (portrait 2:3 poster). */
const POSTER_RATIO = 1536 / 1024;

/* Silver-white, softly luminous text — with gold ornaments echoing the frame. */
const SILVER = "#eef2fb";   // silver-white
const SILVER2 = "#ffffff";  // bright core
const SILVER_SOFT = "rgba(214,223,240,0.90)";
const SILVER_MUTE = "rgba(198,208,228,0.80)";
const GLOW = "rgba(200,216,248,0.55)";
const GOLD = "#d9b25a";     // frame gold
const GOLD_SOFT = "rgba(217,178,90,0.85)";
const GOLD_LINE = "rgba(210,172,92,0.55)";

/* ── Circular sky-chart geometry (fraction of the poster artwork) ──
 * Measured from the 1024×1536 template: the golden central star and the
 * concentric grid are centred here, and the outer gold ring has this radius. */
const CIRCLE_CX = 0.5005;   // × width
const CIRCLE_CY = 0.3548;   // × height
const CIRCLE_R = 0.4414;    // × width  (outer gold ring)
const FIELD_DEG = 82;       // angular radius of sky shown inside the ring

const D2R = Math.PI / 180;

/** Azimuthal-equidistant projection of a sky point around a centre (ra0,dec0).
 *  Returns unit-plane offsets (x east, y north) and angular distance c (rad). */
function projectSky(raH: number, decDeg: number, ra0H: number, dec0Deg: number) {
  const a = raH * 15 * D2R, d = decDeg * D2R;
  const a0 = ra0H * 15 * D2R, d0 = dec0Deg * D2R;
  const cosc = Math.sin(d0) * Math.sin(d) + Math.cos(d0) * Math.cos(d) * Math.cos(a - a0);
  const c = Math.acos(Math.max(-1, Math.min(1, cosc)));
  const k = c < 1e-6 ? 1 : c / Math.sin(c);
  const x = k * Math.cos(d) * Math.sin(a - a0);
  const y = k * (Math.cos(d0) * Math.sin(d) - Math.sin(d0) * Math.cos(d) * Math.cos(a - a0));
  return { x, y, c };
}


/** RA (decimal hours) → "05h 55m 10s". */
function fmtRA(raH: number): string {
  let h = Math.floor(raH);
  const mF = (raH - h) * 60;
  let m = Math.floor(mF);
  let s = Math.round((mF - m) * 60);
  if (s === 60) { s = 0; m += 1; }
  if (m === 60) { m = 0; h += 1; }
  return `${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
}
/** Dec (decimal degrees) → "+07° 24′ 30″". */
function fmtDec(dec: number): string {
  const sign = dec < 0 ? "−" : "+";
  const a = Math.abs(dec);
  let d = Math.floor(a);
  const mF = (a - d) * 60;
  let m = Math.floor(mF);
  let s = Math.round((mF - m) * 60);
  if (s === 60) { s = 0; m += 1; }
  if (m === 60) { m = 0; d += 1; }
  return `${sign}${String(d).padStart(2, "0")}° ${String(m).padStart(2, "0")}′ ${String(s).padStart(2, "0")}″`;
}
/** Observer lat/lng → "36.80° N · 10.20° E". */
function fmtLatLng(lat: number, lng: number): string {
  const la = `${Math.abs(lat).toFixed(2)}° ${lat >= 0 ? "N" : "S"}`;
  const lo = `${Math.abs(lng).toFixed(2)}° ${lng >= 0 ? "E" : "O"}`;
  return `${la}  ·  ${lo}`;
}
/** ISO yyyy-mm-dd → "14 JUILLET 2026" (uppercase, FR). */
function fmtDateFr(iso: string): string {
  const months = [
    "JANVIER", "FÉVRIER", "MARS", "AVRIL", "MAI", "JUIN",
    "JUILLET", "AOÛT", "SEPTEMBRE", "OCTOBRE", "NOVEMBRE", "DÉCEMBRE",
  ];
  const d = new Date(`${iso}T00:00:00`);
  if (isNaN(d.getTime())) return "";
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

export interface PremiumStarMapProps {
  lat: number;
  lng: number;
  date: string;            // ISO yyyy-mm-dd
  time?: string;           // HH:MM (default 21:00)
  starName?: string;
  personalMessage?: string;
  locationLabel?: string;  // e.g. "TUNIS · TUNISIE"
  /** The dedicated star — its coordinates are engraved on the poster. */
  highlight?: { ra: number; dec: number } | null;
  /** CSS max width in px (canvas renders at higher internal resolution). */
  size?: number;
  isPaid?: boolean;
}

export default function PremiumStarMap({
  lat, lng, date, time = "21:00",
  starName, personalMessage, locationLabel,
  highlight = null, size = 440, isPaid = false,
}: PremiumStarMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [bgImg, setBgImg] = useState<HTMLImageElement | null>(null);
  const [fontsReady, setFontsReady] = useState(false);

  /* Load the poster artwork. */
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => setBgImg(img);
    img.src = STARMAP_TEMPLATE;
  }, []);

  /* Ensure the premium serif faces are ready before engraving. */
  useEffect(() => {
    let cancelled = false;
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    if (!fonts) { setFontsReady(true); return; }
    Promise.all([
      fonts.load('600 60px "Playfair Display"'),
      fonts.load('italic 500 40px "Playfair Display"'),
      fonts.load('600 30px "Cinzel"'),
      fonts.load('500 30px "Cinzel"'),
    ])
      .then(() => fonts.ready)
      .then(() => { if (!cancelled) setFontsReady(true); })
      .catch(() => { if (!cancelled) setFontsReady(true); });
    return () => { cancelled = true; };
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 1280, H = Math.round(W * POSTER_RATIO);
    if (canvas.width !== W) { canvas.width = W; canvas.height = H; }

    ctx.clearRect(0, 0, W, H);
    if (bgImg) ctx.drawImage(bgImg, 0, 0, W, H);
    else { ctx.fillStyle = "#05060b"; ctx.fillRect(0, 0, W, H); }

    const cx = W / 2;
    const effDate = date || new Date().toISOString().slice(0, 10);

    /* Premium serif faces (fall back to Georgia until webfonts resolve). */
    const SERIF = fontsReady ? '"Playfair Display", Georgia, serif' : "Georgia, serif";
    const CAPS = fontsReady ? '"Cinzel", Georgia, serif' : "Georgia, serif";

    const setSh = (c: string, b: number, y = 0) => {
      ctx.shadowColor = c; ctx.shadowBlur = b; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = y;
    };
    const clrSh = () => { ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; };

    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";

    /* ══════════════════════════════════════════════════════════════
     * REAL SKY CHART — projected around the client's star, drawn inside
     * the circle: constellation stick-figures, catalogued stars, a few
     * elegant labels and the golden dedicated star at the centre.
     * ════════════════════════════════════════════════════════════ */
    {
      const ccx = W * CIRCLE_CX;
      const ccy = H * CIRCLE_CY;
      const Rring = W * CIRCLE_R;
      const Rmap = Rring * 0.955;        // draw a hair inside the gold ring
      const RHO = FIELD_DEG * D2R;
      const ra0 = highlight ? highlight.ra : 5.6;
      const dec0 = highlight ? highlight.dec : 12;

      /** sky → screen; null if outside the field of view */
      const toXY = (raH: number, decDeg: number) => {
        const p = projectSky(raH, decDeg, ra0, dec0);
        if (p.c > RHO) return null;
        return {
          sx: ccx - (p.x / RHO) * Rmap,   // east to the left
          sy: ccy - (p.y / RHO) * Rmap,   // north up
          c: p.c,
        };
      };

      ctx.save();
      ctx.beginPath();
      ctx.arc(ccx, ccy, Rring * 0.965, 0, Math.PI * 2);
      ctx.clip();

      /* subtle vignette so the chart reads above the Milky Way texture */
      const vg = ctx.createRadialGradient(ccx, ccy, Rmap * 0.12, ccx, ccy, Rmap);
      vg.addColorStop(0, "rgba(3,5,14,0)");
      vg.addColorStop(0.68, "rgba(3,5,14,0.18)");
      vg.addColorStop(1, "rgba(3,5,14,0.5)");
      ctx.fillStyle = vg;
      ctx.beginPath(); ctx.arc(ccx, ccy, Rring * 0.965, 0, Math.PI * 2); ctx.fill();

      /* 1 · constellation stick-figures + their vertices */
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      const vertices = new Map<string, { sx: number; sy: number }>();
      for (const con of CONSTELLATIONS) {
        for (const [ra1, d1, ra2, d2] of con.lines) {
          const a = toXY(ra1, d1), b = toXY(ra2, d2);
          if (!a || !b) continue;
          ctx.shadowColor = "rgba(217,178,90,0.35)";
          ctx.shadowBlur = 6;
          ctx.strokeStyle = "rgba(224,192,116,0.42)";
          ctx.lineWidth = 1.25;
          ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
          vertices.set(`${ra1},${d1}`, a);
          vertices.set(`${ra2},${d2}`, b);
        }
      }
      ctx.shadowBlur = 0; ctx.shadowColor = "transparent";

      /* vertex stars (so the figures always join visible points) */
      for (const v of vertices.values()) {
        ctx.fillStyle = "rgba(236,242,252,0.82)";
        ctx.beginPath(); ctx.arc(v.sx, v.sy, 1.9, 0, Math.PI * 2); ctx.fill();
      }

      /* 2 · catalogued bright stars, sized by magnitude */
      for (const s of NAMED_STARS) {
        const p = toXY(s.ra, s.dec);
        if (!p) continue;
        const r = Math.max(1.2, 4.7 - (s.mag + 1.5) * 0.72);
        if (s.mag < 1.6) { ctx.shadowColor = "rgba(200,220,255,0.9)"; ctx.shadowBlur = 9; }
        ctx.fillStyle = s.mag < 0.5 ? "#ffffff" : "rgba(233,240,252,0.95)";
        ctx.beginPath(); ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0; ctx.shadowColor = "transparent";
      }

      /* 3 · a handful of elegant star labels (brightest, not too central) */
      ctx.font = `500 ${W * 0.0105}px ${CAPS}`;
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(210,220,240,0.72)";
      ctx.letterSpacing = `${W * 0.0016}px`;
      let labelled = 0;
      for (const s of NAMED_STARS) {
        if (labelled >= 9) break;
        if (s.mag > 1.7) continue;
        const p = toXY(s.ra, s.dec);
        if (!p || p.c < RHO * 0.16 || p.c > RHO * 0.9) continue;
        const r = Math.max(1.2, 4.7 - (s.mag + 1.5) * 0.72);
        ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = 4;
        ctx.fillText(s.name.toUpperCase(), p.sx + r + W * 0.006, p.sy + W * 0.004);
        ctx.shadowBlur = 0; ctx.shadowColor = "transparent";
        labelled++;
      }
      ctx.letterSpacing = "0px";
      ctx.textAlign = "center";

      /* 4 · the dedicated star — golden marker at the centre */
      const halo = ctx.createRadialGradient(ccx, ccy, 0, ccx, ccy, W * 0.055);
      halo.addColorStop(0, "rgba(255,228,150,0.85)");
      halo.addColorStop(0.28, "rgba(240,198,104,0.32)");
      halo.addColorStop(1, "rgba(240,198,104,0)");
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(ccx, ccy, W * 0.055, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = "rgba(232,196,110,0.55)";
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.arc(ccx, ccy, W * 0.026, 0, Math.PI * 2); ctx.stroke();

      ctx.shadowColor = "rgba(255,214,130,0.9)"; ctx.shadowBlur = 14;
      ctx.fillStyle = "#fff4d6";
      ctx.beginPath(); ctx.arc(ccx, ccy, W * 0.0055, 0, Math.PI * 2); ctx.fill();
      /* four-point flare */
      ctx.strokeStyle = "rgba(255,226,150,0.85)";
      ctx.lineWidth = 1.4;
      const fl = W * 0.020;
      ctx.beginPath();
      ctx.moveTo(ccx - fl, ccy); ctx.lineTo(ccx + fl, ccy);
      ctx.moveTo(ccx, ccy - fl); ctx.lineTo(ccx, ccy + fl);
      ctx.stroke();
      ctx.shadowBlur = 0; ctx.shadowColor = "transparent";

      ctx.restore();
    }

    /* ── Overline label ── */
    ctx.font = `600 ${W * 0.0135}px ${CAPS}`;
    ctx.fillStyle = GOLD_SOFT;
    ctx.letterSpacing = `${W * 0.010}px`;
    setSh("rgba(0,0,0,0.55)", 4);
    ctx.fillText("VOTRE ÉTOILE", cx + W * 0.005, H * 0.688);
    clrSh();
    ctx.letterSpacing = "0px";

    /* ── 1 · Star name (hero, auto-scaled, gold) ── */
    const name = (starName || "Étoile Dédiée").toUpperCase();
    const maxNameW = W * 0.78;
    let nf = W * 0.070;
    ctx.letterSpacing = `${W * 0.006}px`;
    for (; nf > W * 0.036; nf -= 1) {
      ctx.font = `600 ${nf}px ${SERIF}`;
      if (ctx.measureText(name).width <= maxNameW) break;
    }
    const nameY = H * 0.724;
    const goldGrad = ctx.createLinearGradient(0, nameY - nf, 0, nameY + nf * 0.25);
    goldGrad.addColorStop(0, "#f5e6a8");
    goldGrad.addColorStop(0.5, "#e3c164");
    goldGrad.addColorStop(1, "#c99a3f");
    setSh("rgba(217,178,90,0.45)", 30);
    ctx.fillStyle = goldGrad;
    ctx.fillText(name, cx, nameY);
    clrSh();
    ctx.letterSpacing = "0px";

    /* ── 2 · Gold ornament divider (line · diamond · line) ── */
    const dY = H * 0.748;
    const half = W * 0.155;
    const gap = W * 0.020;
    const grad = ctx.createLinearGradient(cx - half, 0, cx + half, 0);
    grad.addColorStop(0, "rgba(210,172,92,0)");
    grad.addColorStop(0.5, GOLD_LINE);
    grad.addColorStop(1, "rgba(210,172,92,0)");
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx - half, dY); ctx.lineTo(cx - gap, dY);
    ctx.moveTo(cx + gap, dY); ctx.lineTo(cx + half, dY);
    ctx.stroke();
    ctx.save();
    ctx.translate(cx, dY);
    ctx.rotate(Math.PI / 4);
    const ds = W * 0.0072;
    setSh("rgba(217,178,90,0.6)", 10);
    ctx.fillStyle = GOLD;
    ctx.fillRect(-ds, -ds, ds * 2, ds * 2);
    ctx.fillStyle = "rgba(255,244,214,0.9)";
    ctx.fillRect(-ds * 0.34, -ds * 0.34, ds * 0.68, ds * 0.68);
    clrSh();
    ctx.restore();

    /* ── 3 · Celestial coordinates of the star ── */
    if (highlight) {
      ctx.font = `600 ${W * 0.0195}px ${CAPS}`;
      ctx.fillStyle = SILVER;
      ctx.letterSpacing = `${W * 0.004}px`;
      setSh("rgba(0,0,0,0.55)", 6);
      ctx.fillText(
        `AR  ${fmtRA(highlight.ra)}      DÉC  ${fmtDec(highlight.dec)}`,
        cx, H * 0.780
      );
      clrSh();
      ctx.letterSpacing = "0px";
    }

    /* ── 4 · Place · coordinates ── */
    const place = (locationLabel || "").toUpperCase();
    const coords = fmtLatLng(lat, lng);
    ctx.font = `500 ${W * 0.0155}px ${CAPS}`;
    ctx.fillStyle = SILVER_SOFT;
    ctx.letterSpacing = `${W * 0.0035}px`;
    setSh("rgba(0,0,0,0.55)", 5);
    const line4 = [place, coords].filter(Boolean).join("     ·     ");
    if (line4) ctx.fillText(line4, cx, H * 0.806);

    /* ── 5 · Date · time ── */
    const dateStr = fmtDateFr(effDate);
    const dl = [dateStr, time].filter(Boolean).join("     ·     ");
    ctx.fillStyle = SILVER_MUTE;
    if (dl) ctx.fillText(dl, cx, H * 0.828);
    clrSh();
    ctx.letterSpacing = "0px";

    /* ── 6 · Optional personal caption (Playfair italic) ── */
    const note = (personalMessage || "").trim();
    if (note) {
      ctx.font = `italic 500 ${W * 0.020}px ${SERIF}`;
      ctx.fillStyle = "rgba(236,241,252,0.94)";
      setSh("rgba(0,0,0,0.6)", 7);
      const words = note.split(/\s+/);
      const maxW = W * 0.66;
      const lines: string[] = [];
      let cur = "";
      for (const w of words) {
        const t = cur ? `${cur} ${w}` : w;
        if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; }
        else cur = t;
      }
      if (cur) lines.push(cur);
      const shown = lines.slice(0, 2);
      let ly = H * 0.872;
      shown.forEach((ln, i) => {
        const text = shown.length === 1 ? `« ${ln} »` : (i === 0 ? `« ${ln}` : `${ln} »`);
        ctx.fillText(text, cx, ly);
        ly += W * 0.026;
      });
      clrSh();
    }

    /* ── PREVIEW watermark (unpaid) ── */
    if (!isPaid) {
      ctx.save();
      ctx.translate(cx, H * 0.40);
      ctx.rotate(-0.32);
      ctx.font = `700 ${W * 0.052}px ${CAPS}`;
      ctx.fillStyle = "rgba(230,238,252,0.10)";
      ctx.letterSpacing = `${W * 0.012}px`;
      ctx.textAlign = "center";
      ctx.fillText("APERÇU", 0, 0);
      ctx.restore();
      ctx.letterSpacing = "0px";
    }
  }, [bgImg, fontsReady, lat, lng, date, time, starName, personalMessage, locationLabel, highlight, isPaid]);

  useEffect(() => { draw(); }, [draw]);

  return (
    <div className="relative mx-auto" style={{ maxWidth: size, width: "100%" }}>
      <canvas
        ref={canvasRef}
        className="w-full h-auto rounded-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)] ring-1 ring-[#d9b25a]/15"
        style={{ aspectRatio: "1024 / 1536" }}
      />
    </div>
  );
}
