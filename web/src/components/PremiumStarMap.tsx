"use client";
import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import {
  resolveStarMapModel,
  GOLD, GOLD_LIGHT, GOLD_DEEP, GOLD_SOFT, GOLD_LINE, IVORY, IVORY_SOFT,
  SEAL_TOP, SEAL_BOTTOM,
  buildSkyChart, panelRows, cornerLines, lookupUrl, qrMatrix, wrapLines,
  type PosterData,
} from "@/lib/starmap-poster";

/**
 * PremiumStarMap — live preview of the star map poster.
 *
 * Draws the personal content on top of the fixed celestial artwork, with the
 * same layout as the delivered PDF (lib/starmap-poster.ts + lib/pdf.ts):
 * star name, real sky chart around the star, stellar coordinates, seal,
 * QR code to the public lookup page and the dedication date.
 */

export interface PremiumStarMapProps {
  starName?: string;
  personalMessage?: string;
  /** dedication date, yyyy-mm-dd */
  date: string;
  /** the dedicated star (catalogue data) */
  highlight?: { ra: number; dec: number } | null;
  mag?: number | null;
  distPc?: number | null;
  constellation?: string | null;
  hipId?: number | null;
  /** registration code, once the order exists */
  code?: string | null;
  /** star map model ("celeste" | "lac"), see lib/starmap-poster.ts */
  model?: string;
  /** CSS max width in px (the canvas renders at a higher internal resolution) */
  size?: number;
  isPaid?: boolean;
}

const CAPS_FALLBACK = "Georgia, serif";
const ITALIC = '"Times New Roman", Times, Georgia, serif';

export default function PremiumStarMap({
  starName, personalMessage, date,
  highlight = null, mag = null, distPc = null, constellation = null, hipId = null, code = null,
  model, size = 440, isPaid = false,
}: PremiumStarMapProps) {
  const L = resolveStarMapModel(model);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [bg, setBg] = useState<{ src: string; img: HTMLImageElement } | null>(null);
  const bgImg = bg && bg.src === L.bgPublic ? bg.img : null;
  const [fontsReady, setFontsReady] = useState(false);

  useEffect(() => {
    const img = new Image();
    const src = L.bgPublic;
    img.onload = () => setBg({ src, img });
    img.src = src;
  }, [L.bgPublic]);

  useEffect(() => {
    let cancelled = false;
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    if (!fonts) { setFontsReady(true); return; }
    Promise.all([fonts.load('600 40px "Cinzel"'), fonts.load('500 20px "Cinzel"')])
      .then(() => fonts.ready)
      .then(() => { if (!cancelled) setFontsReady(true); })
      .catch(() => { if (!cancelled) setFontsReady(true); });
    return () => { cancelled = true; };
  }, []);

  const data: PosterData = useMemo(() => ({
    starName: (starName || "Votre étoile").trim(),
    ra: highlight?.ra ?? null,
    dec: highlight?.dec ?? null,
    mag, distPc, constellation, hipId,
    dateIso: date || null,
    code,
    message: (personalMessage || "").trim(),
    isPaid,
  }), [starName, highlight, mag, distPc, constellation, hipId, date, code, personalMessage, isPaid]);

  const chart = useMemo(
    () => (data.ra != null && data.dec != null ? buildSkyChart(data.ra, data.dec, data.constellation) : null),
    [data.ra, data.dec, data.constellation],
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const W = 1280, H = Math.round(W * L.ratio);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const CAPS = fontsReady ? `"Cinzel", ${CAPS_FALLBACK}` : CAPS_FALLBACK;

    ctx.clearRect(0, 0, W, H);
    if (bgImg) ctx.drawImage(bgImg, 0, 0, W, H);
    else { ctx.fillStyle = "#05060b"; ctx.fillRect(0, 0, W, H); }

    const shadow = (c: string, b: number) => { ctx.shadowColor = c; ctx.shadowBlur = b; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0; };
    const noShadow = () => { ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; };
    /** draw text with letter spacing, centred/left/right on x */
    const text = (s: string, x: number, y: number, font: string, color: string | CanvasGradient, align: CanvasTextAlign = "center", spacing = 0) => {
      ctx.font = font;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.letterSpacing = `${spacing}px`;
      // trailing spacing makes centred text drift left: compensate
      const dx = align === "center" ? spacing / 2 : align === "right" ? spacing : 0;
      ctx.fillText(s, x + dx, y);
      ctx.letterSpacing = "0px";
    };
    ctx.textBaseline = "alphabetic";

    /* ── Corner captions ── */
    {
      const c = cornerLines(data);
      const f = `500 ${W * L.corner.size}px ${CAPS}`;
      const sp = W * L.corner.spacing;
      shadow("rgba(0,0,0,0.7)", 6);
      text(c.left[0], W * L.corner.xl, H * L.corner.y1, f, GOLD_SOFT, "left", sp);
      text(c.left[1], W * L.corner.xl, H * L.corner.y2, f, "rgba(227,195,114,0.62)", "left", sp);
      text(c.right[0], W * L.corner.xr, H * L.corner.y1, f, GOLD_SOFT, "right", sp);
      text(c.right[1], W * L.corner.xr, H * L.corner.y2, f, "rgba(227,195,114,0.62)", "right", sp);
      noShadow();
    }

    /* ── Star name ── */
    {
      const name = data.starName.toUpperCase();
      let fs = W * L.name.maxSize;
      for (; fs > W * L.name.minSize; fs -= 1) {
        ctx.font = `600 ${fs}px ${CAPS}`;
        ctx.letterSpacing = `${fs * L.name.spacing}px`;
        if (ctx.measureText(name).width <= W * L.name.maxW) break;
      }
      ctx.letterSpacing = "0px";
      const y = H * L.name.y;
      const g = ctx.createLinearGradient(0, y - fs, 0, y + fs * 0.2);
      g.addColorStop(0, GOLD_LIGHT); g.addColorStop(0.55, GOLD); g.addColorStop(1, GOLD_DEEP);
      shadow("rgba(227,195,114,0.45)", 26);
      text(name, W / 2, y, `600 ${fs}px ${CAPS}`, g, "center", fs * L.name.spacing);
      noShadow();
    }

    /* ── Sky chart inside the ring ── */
    const ccx = W * L.circle.cx, ccy = H * L.circle.cy, R = W * L.circle.r;
    const Rmap = R * 0.965;
    const P = (p: { u: number; v: number }) => ({ x: ccx + p.u * Rmap, y: ccy + p.v * Rmap });
    ctx.save();
    ctx.beginPath(); ctx.arc(ccx, ccy, R * 0.985, 0, Math.PI * 2); ctx.clip();
    {
      const vg = ctx.createRadialGradient(ccx, ccy, R * 0.1, ccx, ccy, R);
      vg.addColorStop(0, "rgba(2,3,10,0.05)"); vg.addColorStop(0.7, "rgba(2,3,10,0.22)"); vg.addColorStop(1, "rgba(2,3,10,0.5)");
      ctx.fillStyle = vg; ctx.fillRect(ccx - R, ccy - R, R * 2, R * 2);
    }
    if (chart) {
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      for (const pass of [false, true]) {
        for (const l of chart.lines) {
          if (l.own !== pass) continue;
          const a = P(l.a), b = P(l.b);
          if (l.own) { shadow("rgba(240,205,120,0.7)", 10); ctx.strokeStyle = "rgba(244,214,140,0.92)"; ctx.lineWidth = W * 0.0016; }
          else { shadow("rgba(217,178,90,0.3)", 5); ctx.strokeStyle = "rgba(226,194,120,0.40)"; ctx.lineWidth = W * 0.0009; }
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      noShadow();
      ctx.fillStyle = "rgba(240,236,224,0.85)";
      for (const v of chart.vertices) { const p = P(v); ctx.beginPath(); ctx.arc(p.x, p.y, W * 0.0013, 0, Math.PI * 2); ctx.fill(); }
      for (const s of chart.stars) {
        const p = P(s.p);
        if (s.mag < 1.6) shadow("rgba(210,225,255,0.9)", 10);
        ctx.fillStyle = s.mag < 0.5 ? "#ffffff" : "rgba(238,242,252,0.95)";
        ctx.beginPath(); ctx.arc(p.x, p.y, W * s.r, 0, Math.PI * 2); ctx.fill();
        noShadow();
      }
      shadow("rgba(0,0,0,0.75)", 4);
      for (const lb of chart.labels) {
        const p = P(lb.p);
        text(lb.text, p.x + W * (lb.r + 0.005), p.y + W * 0.0035, `500 ${W * 0.0092}px ${CAPS}`, "rgba(222,228,242,0.72)", "left", W * 0.0014);
      }
      if (chart.constellationLabel) {
        const p = P(chart.constellationLabel.p);
        text(chart.constellationLabel.text, p.x, p.y, `600 ${W * 0.0112}px ${CAPS}`, GOLD_SOFT, "center", W * 0.004);
      }
      noShadow();
    }
    /* cardinal points (north up, east left — the sky seen from below) */
    {
      const f = `600 ${W * 0.0118}px ${CAPS}`;
      const d = R * 0.9;
      shadow("rgba(0,0,0,0.7)", 4);
      text("N", ccx, ccy - d + W * 0.004, f, GOLD_SOFT);
      text("S", ccx, ccy + d + W * 0.004, f, GOLD_SOFT);
      text("E", ccx - d, ccy + W * 0.004, f, GOLD_SOFT);
      text("O", ccx + d, ccy + W * 0.004, f, GOLD_SOFT);
      noShadow();
    }
    /* the dedicated star */
    {
      const halo = ctx.createRadialGradient(ccx, ccy, 0, ccx, ccy, W * 0.06);
      halo.addColorStop(0, "rgba(255,232,160,0.9)"); halo.addColorStop(0.25, "rgba(244,204,110,0.35)"); halo.addColorStop(1, "rgba(244,204,110,0)");
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(ccx, ccy, W * 0.06, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(236,200,116,0.6)"; ctx.lineWidth = W * 0.0009;
      ctx.beginPath(); ctx.arc(ccx, ccy, W * 0.024, 0, Math.PI * 2); ctx.stroke();
      shadow("rgba(255,216,130,0.95)", 16);
      ctx.fillStyle = "#fff6dc";
      const fl = W * 0.03, fw = W * 0.0042;
      ctx.beginPath();
      ctx.moveTo(ccx, ccy - fl); ctx.lineTo(ccx + fw, ccy - fw); ctx.lineTo(ccx + fl, ccy); ctx.lineTo(ccx + fw, ccy + fw);
      ctx.lineTo(ccx, ccy + fl); ctx.lineTo(ccx - fw, ccy + fw); ctx.lineTo(ccx - fl, ccy); ctx.lineTo(ccx - fw, ccy - fw);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(ccx, ccy, W * 0.0055, 0, Math.PI * 2); ctx.fill();
      noShadow();
      shadow("rgba(0,0,0,0.8)", 6);
      text(data.starName, ccx + W * 0.034, ccy - W * 0.022, `italic 400 ${W * 0.024}px ${ITALIC}`, GOLD_LIGHT, "left");
      noShadow();
    }
    ctx.restore();

    /* ── Personal message ── */
    if (data.message) {
      const f = `italic 400 ${W * L.message.size}px ${ITALIC}`;
      ctx.font = f;
      const lines = wrapLines(data.message, W * L.message.maxW, s => ctx.measureText(s).width, 2);
      shadow("rgba(0,0,0,0.85)", 8);
      lines.forEach((ln, i) => {
        const s = lines.length === 1 ? `« ${ln} »` : i === 0 ? `« ${ln}` : `${ln} »`;
        text(s, W / 2, H * (L.message.y + i * L.message.lineH), f, IVORY_SOFT);
      });
      noShadow();
    }

    /* ── Coordinates / registration panels ── */
    const rows = panelRows(data);
    const rw = L.rows;
    for (const pl of L.panels) {
      const x0 = W * pl.x0, x1 = W * pl.x1, y0 = H * pl.y0, y1 = H * pl.y1, rad = W * 0.012;
      const cx = (x0 + x1) / 2;
      ctx.font = `600 ${W * rw.titleSize}px ${CAPS}`;
      ctx.letterSpacing = `${W * 0.0034}px`;
      const gap = ctx.measureText(pl.title).width / 2 + W * 0.03;
      ctx.letterSpacing = "0px";
      // translucent plate
      ctx.fillStyle = "rgba(3,4,10,0.62)";
      ctx.beginPath(); ctx.roundRect(x0, y0, x1 - x0, y1 - y0, rad); ctx.fill();
      // border with a gap for the title
      ctx.strokeStyle = GOLD_LINE; ctx.lineWidth = W * 0.0011;
      ctx.beginPath();
      ctx.moveTo(cx + gap, y0); ctx.lineTo(x1 - rad, y0); ctx.quadraticCurveTo(x1, y0, x1, y0 + rad);
      ctx.lineTo(x1, y1 - rad); ctx.quadraticCurveTo(x1, y1, x1 - rad, y1);
      ctx.lineTo(x0 + rad, y1); ctx.quadraticCurveTo(x0, y1, x0, y1 - rad);
      ctx.lineTo(x0, y0 + rad); ctx.quadraticCurveTo(x0, y0, x0 + rad, y0);
      ctx.lineTo(cx - gap, y0);
      ctx.stroke();
      // title with small diamonds
      text(pl.title, cx, y0 + W * rw.titleSize * 0.36, `600 ${W * rw.titleSize}px ${CAPS}`, GOLD, "center", W * 0.0034);
      for (const sx of [-1, 1]) {
        const dx = cx + sx * (gap - W * 0.012), d = W * 0.0035;
        ctx.fillStyle = GOLD; ctx.beginPath();
        ctx.moveTo(dx, y0 - d); ctx.lineTo(dx + d, y0); ctx.lineTo(dx, y0 + d); ctx.lineTo(dx - d, y0); ctx.closePath(); ctx.fill();
      }
      for (const c of pl.cols) {
        const list = c.rows === "coords" ? rows.left : rows.right;
        list.forEach((r, i) => {
          const y = H * (pl.rowTop + i * rw.h);
          text(r.label, W * c.x, y, `500 ${W * rw.labelSize}px ${CAPS}`, GOLD_SOFT, "left", W * 0.0016);
          // shrink a value that would not fit its column
          let vs = W * rw.valueSize;
          for (; vs > W * rw.valueSize * 0.7; vs -= 0.5) {
            ctx.font = `500 ${vs}px ${CAPS}`; ctx.letterSpacing = `${W * 0.0012}px`;
            if (ctx.measureText(r.value).width <= W * c.w) break;
          }
          ctx.letterSpacing = "0px";
          text(r.value, W * c.x, y + H * rw.valueDy, `500 ${vs}px ${CAPS}`, IVORY, "left", W * 0.0012);
        });
      }
      if (pl.medallion) drawMedallion(ctx, cx, (y0 + y1) / 2, W * pl.medallion, W);
    }

    /* ── Seal (models whose artwork has no emblem) ── */
    if (L.seal) drawSeal(ctx, W * L.seal.cx, H * L.seal.cy, W * L.seal.r, W, CAPS);

    /* ── QR code → public lookup page ── */
    {
      const q = qrMatrix(lookupUrl(data.code));
      const s = W * L.qr.size, x = W * L.qr.cx - s / 2, y = H * L.qr.cy - s / 2;
      const pad = s * 0.08;
      ctx.fillStyle = "#f4ead0";
      ctx.beginPath(); ctx.roundRect(x - pad, y - pad, s + pad * 2, s + pad * 2, W * 0.004); ctx.fill();
      const m = s / q.size;
      ctx.fillStyle = "#0b0b12";
      for (let yy = 0; yy < q.size; yy++) for (let xx = 0; xx < q.size; xx++) {
        if (q.dark(xx, yy)) ctx.fillRect(x + xx * m, y + yy * m, m + 0.4, m + 0.4);
      }
      shadow("rgba(0,0,0,0.7)", 4);
      text("VÉRIFIER L'ÉTOILE", W * L.qr.cx, y + s + pad + H * 0.0115, `500 ${W * 0.0078}px ${CAPS}`, GOLD_SOFT, "center", W * 0.0016);
      noShadow();
    }

    /* ── Date pill ── */
    if (L.date) {
      const ds = (data.dateIso && rows.right[0].value) || "";
      if (ds && ds !== "—") {
        const f = `600 ${W * L.date.size}px ${CAPS}`;
        ctx.font = f; ctx.letterSpacing = `${W * L.date.spacing}px`;
        const tw = ctx.measureText(ds).width; ctx.letterSpacing = "0px";
        const pw = tw + W * 0.07, ph = H * 0.027, px = W / 2 - pw / 2, py = H * L.date.y - ph / 2;
        ctx.fillStyle = "rgba(3,4,10,0.7)";
        ctx.beginPath(); ctx.roundRect(px, py, pw, ph, W * 0.006); ctx.fill();
        ctx.strokeStyle = GOLD_LINE; ctx.lineWidth = W * 0.0011; ctx.stroke();
        ctx.strokeStyle = "rgba(214,178,98,0.28)"; ctx.lineWidth = W * 0.0006;
        ctx.beginPath(); ctx.roundRect(px + W * 0.003, py + W * 0.003, pw - W * 0.006, ph - W * 0.006, W * 0.004); ctx.stroke();
        text(ds, W / 2, H * L.date.y + W * L.date.size * 0.36, f, GOLD, "center", W * L.date.spacing);
      }
    }

    /* ── Preview watermark (before payment) ── */
    if (!data.isPaid) {
      ctx.save();
      ctx.translate(W / 2, H * L.watermarkY);
      ctx.rotate(-0.32);
      text("APERÇU", 0, 0, `700 ${W * 0.06}px ${CAPS}`, "rgba(240,236,224,0.11)", "center", W * 0.014);
      ctx.restore();
    }
  }, [bgImg, fontsReady, data, chart, L]);

  useEffect(() => { draw(); }, [draw]);

  return (
    <div className="relative mx-auto" style={{ maxWidth: size, width: "100%" }}>
      <canvas
        ref={canvasRef}
        className="w-full h-auto rounded-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)] ring-1 ring-[#d9b25a]/15"
        style={{ aspectRatio: `1 / ${L.ratio}` }}
        role="img"
        aria-label={`Carte du ciel de l'étoile ${data.starName}`}
      />
    </div>
  );
}

/** Eight-point compass star path centred on (cx, cy). */
function compassPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 8;
    const rr = i % 4 === 0 ? r : i % 2 === 0 ? r * 0.55 : r * 0.17;
    const x = cx + Math.cos(ang) * rr, y = cy + Math.sin(ang) * rr;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function goldFill(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  g.addColorStop(0, GOLD_LIGHT); g.addColorStop(0.5, GOLD); g.addColorStop(1, GOLD_DEEP);
  return g;
}

function drawMedallion(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, W: number) {
  ctx.save();
  ctx.fillStyle = "rgba(10,9,6,0.85)";
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = GOLD_LINE; ctx.lineWidth = W * 0.0012;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = W * 0.0006;
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.86, 0, Math.PI * 2); ctx.stroke();
  // tick marks
  ctx.strokeStyle = "rgba(214,178,98,0.45)";
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2, r1 = r * 0.86, r2 = r * (i % 4 === 0 ? 0.78 : 0.82);
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); ctx.stroke();
  }
  ctx.shadowColor = "rgba(240,205,120,0.6)"; ctx.shadowBlur = 8;
  ctx.fillStyle = goldFill(ctx, cx, cy, r * 0.62);
  compassPath(ctx, cx, cy, r * 0.62); ctx.fill();
  ctx.restore();
}

function drawSeal(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, W: number, CAPS: string) {
  ctx.save();
  const bg = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
  bg.addColorStop(0, "rgba(58,44,18,0.95)"); bg.addColorStop(1, "rgba(18,14,6,0.95)");
  ctx.fillStyle = bg;
  ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowColor = "transparent";
  ctx.strokeStyle = goldFill(ctx, cx, cy, r); ctx.lineWidth = W * 0.0022;
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.97, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = W * 0.0009;
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.79, 0, Math.PI * 2); ctx.stroke();
  // circular wording
  const fs = r * 0.165;
  ctx.font = `600 ${fs}px ${CAPS}`;
  ctx.fillStyle = GOLD;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const tr = r * 0.88;
  const arcText = (s: string, centre: number, top: boolean) => {
    const chars = [...s];
    const widths = chars.map(c => ctx.measureText(c).width + fs * 0.12);
    const total = widths.reduce((a, b) => a + b, 0);
    let ang = centre + (top ? -1 : 1) * (total / tr) / 2;
    chars.forEach((c, i) => {
      const step = widths[i] / tr;
      const a = ang + (top ? 1 : -1) * step / 2;
      ctx.save();
      ctx.translate(cx + Math.cos(a) * tr, cy + Math.sin(a) * tr);
      ctx.rotate(top ? a + Math.PI / 2 : a - Math.PI / 2);
      ctx.fillText(c, 0, 0);
      ctx.restore();
      ang += (top ? 1 : -1) * step;
    });
  };
  arcText(SEAL_TOP, -Math.PI / 2, true);
  arcText(SEAL_BOTTOM, Math.PI / 2, false);
  for (const a of [Math.PI, 0]) {
    const x = cx + Math.cos(a) * tr, y = cy + Math.sin(a) * tr, d = r * 0.045;
    ctx.beginPath(); ctx.moveTo(x, y - d); ctx.lineTo(x + d, y); ctx.lineTo(x, y + d); ctx.lineTo(x - d, y); ctx.closePath(); ctx.fill();
  }
  ctx.textBaseline = "alphabetic";
  ctx.shadowColor = "rgba(240,205,120,0.5)"; ctx.shadowBlur = 8;
  ctx.fillStyle = goldFill(ctx, cx, cy, r * 0.6);
  compassPath(ctx, cx, cy, r * 0.6); ctx.fill();
  ctx.restore();
}
