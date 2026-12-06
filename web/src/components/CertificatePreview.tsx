"use client";
import { useEffect, useRef, useCallback, useState } from "react";
import { raToHMS, decToDMS, constellationFullName } from "@/lib/utils";

import { type CertFrame, type CertBg, getCertBgSrc, occasionPhrase, ROYAL_INTRO_LINES } from "@/lib/packages";

export type CertDesign = "classic" | "supernova" | "zodiac" | "cosmic" | "romantic" | "modern";
export type CertOrientation = "portrait" | "landscape";

interface StarInfo {
  ra: number; dec: number; mag: number; constellation: string | null;
  properName?: string | null; spect?: string | null; dist?: number | null; isBinary?: boolean;
}

interface Props {
  design: CertDesign;
  frame?: CertFrame;
  certBg?: CertBg;
  orientation?: CertOrientation;
  starName: string;
  secondStarName?: string;
  dedicatedTo?: string;
  occasion?: string;
  dedicationDate?: string;
  personalMessage?: string;
  star?: StarInfo | null;
  secondStar?: StarInfo | null;
  registrationCode?: string;
  packageType?: string;
  scale?: number;
  isPaid?: boolean;
}

/* ── Design color palettes ── */
const DESIGN_COLORS: Record<CertDesign, { accent: string; accent2: string; text: string; sub: string; dim: string; label: string }> = {
  classic:   { accent: "#dbb961", accent2: "#fff0c0", text: "#ffffff", sub: "#c8b888", dim: "#887850", label: "Classic Gold" },
  supernova: { accent: "#ffa830", accent2: "#ffd070", text: "#fff0e0", sub: "#d8a040", dim: "#906020", label: "Supernova" },
  zodiac:    { accent: "#a0a0ff", accent2: "#d0d0ff", text: "#e0e0ff", sub: "#8888cc", dim: "#5050a0", label: "Zodiac" },
  cosmic:    { accent: "#60bbff", accent2: "#a0ddff", text: "#e0f0ff", sub: "#6090cc", dim: "#305080", label: "Cosmic Blue" },
  romantic:  { accent: "#ff80a8", accent2: "#ffb0cc", text: "#ffe8f0", sub: "#cc6088", dim: "#904060", label: "Romantic Rose" },
  modern:    { accent: "#e0e0e0", accent2: "#ffffff", text: "#f0f0f0", sub: "#a0a0a0", dim: "#666666", label: "Modern Dark" },
};

/* ── Helpers ── */
function hex2rgba(hex: string, a: number): string {
  hex = hex.replace("#", "");
  if (hex.length === 3) hex = hex[0]+hex[0]+hex[1]+hex[1]+hex[2]+hex[2];
  return `rgba(${parseInt(hex.slice(0,2),16)},${parseInt(hex.slice(2,4),16)},${parseInt(hex.slice(4,6),16)},${a})`;
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const lines: string[] = [];
  const words = text.split(" ");
  let cur = "";
  for (const w of words) {
    const test = cur + (cur ? " " : "") + w;
    if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; }
    else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

const LOGO_IMAGE = "/media/logonew.png";

/* ── Elegant thin divider line ── */
function drawDivider(ctx: CanvasRenderingContext2D, cx: number, y: number, width: number, accent: string, withDiamond = true) {
  ctx.save();
  const grad = ctx.createLinearGradient(cx - width / 2, 0, cx + width / 2, 0);
  grad.addColorStop(0, "transparent");
  grad.addColorStop(0.15, hex2rgba(accent, 0.35));
  grad.addColorStop(0.5, hex2rgba(accent, 0.6));
  grad.addColorStop(0.85, hex2rgba(accent, 0.35));
  grad.addColorStop(1, "transparent");
  ctx.strokeStyle = grad;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx - width / 2, y);
  ctx.lineTo(cx + width / 2, y);
  ctx.stroke();

  if (withDiamond) {
    ctx.fillStyle = hex2rgba(accent, 0.5);
    ctx.beginPath();
    ctx.moveTo(cx, y - 3.5); ctx.lineTo(cx + 3.5, y);
    ctx.lineTo(cx, y + 3.5); ctx.lineTo(cx - 3.5, y);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

/* ══ Frame drawing helper ══ */
function drawFrame(ctx: CanvasRenderingContext2D, W: number, H: number, frame: CertFrame, accent: string) {
  if (frame === "none") return;
  ctx.save();
  const M = Math.min(W, H) * 0.025;

  if (frame === "elegance") {
    const outer = M, inner = M + 12;
    ctx.strokeStyle = hex2rgba(accent, 0.7);
    ctx.lineWidth = 3;
    ctx.strokeRect(outer, outer, W - outer * 2, H - outer * 2);
    ctx.strokeStyle = hex2rgba(accent, 0.4);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(inner, inner, W - inner * 2, H - inner * 2);
    const cSize = 40;
    const corners = [[outer, outer], [W - outer, outer], [outer, H - outer], [W - outer, H - outer]];
    ctx.fillStyle = hex2rgba(accent, 0.6);
    ctx.font = `${cSize}px 'Segoe UI Symbol', serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    corners.forEach(([cx, cy]) => ctx.fillText("\u2756", cx, cy));
    ctx.font = `${cSize * 0.6}px 'Segoe UI Symbol', serif`;
    ctx.fillStyle = hex2rgba(accent, 0.35);
    ctx.fillText("\u25C7", W / 2, outer);
    ctx.fillText("\u25C7", W / 2, H - outer);
    ctx.fillText("\u25C7", outer, H / 2);
    ctx.fillText("\u25C7", W - outer, H / 2);
  }

  if (frame === "celestial") {
    const o1 = M, o2 = M + 18;
    ctx.strokeStyle = hex2rgba(accent, 0.55);
    ctx.lineWidth = 2.5;
    ctx.strokeRect(o1, o1, W - o1 * 2, H - o1 * 2);
    ctx.setLineDash([12, 6]);
    ctx.strokeStyle = hex2rgba(accent, 0.3);
    ctx.lineWidth = 1;
    ctx.strokeRect(o2, o2, W - o2 * 2, H - o2 * 2);
    ctx.setLineDash([]);
    ctx.fillStyle = hex2rgba(accent, 0.45);
    ctx.font = `18px sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const spacing = 90;
    for (let x = o1 + spacing; x < W - o1 - spacing / 2; x += spacing) {
      ctx.fillText("\u2727", x, o1);
      ctx.fillText("\u2727", x, H - o1);
    }
    for (let yy = o1 + spacing; yy < H - o1 - spacing / 2; yy += spacing) {
      ctx.fillText("\u2727", o1, yy);
      ctx.fillText("\u2727", W - o1, yy);
    }
  }

  if (frame === "nebula") {
    const thickness = 20;
    const tG = ctx.createLinearGradient(0, 0, 0, thickness + M);
    tG.addColorStop(0, hex2rgba(accent, 0.6)); tG.addColorStop(1, "transparent");
    ctx.fillStyle = tG; ctx.fillRect(0, 0, W, thickness + M);
    const bG = ctx.createLinearGradient(0, H, 0, H - thickness - M);
    bG.addColorStop(0, hex2rgba(accent, 0.6)); bG.addColorStop(1, "transparent");
    ctx.fillStyle = bG; ctx.fillRect(0, H - thickness - M, W, thickness + M);
    const lG = ctx.createLinearGradient(0, 0, thickness + M, 0);
    lG.addColorStop(0, hex2rgba(accent, 0.5)); lG.addColorStop(1, "transparent");
    ctx.fillStyle = lG; ctx.fillRect(0, 0, thickness + M, H);
    const rG = ctx.createLinearGradient(W, 0, W - thickness - M, 0);
    rG.addColorStop(0, hex2rgba(accent, 0.5)); rG.addColorStop(1, "transparent");
    ctx.fillStyle = rG; ctx.fillRect(W - thickness - M, 0, thickness + M, H);
    ctx.strokeStyle = hex2rgba(accent, 0.35);
    ctx.lineWidth = 1;
    ctx.strokeRect(M + thickness, M + thickness, W - (M + thickness) * 2, H - (M + thickness) * 2);
  }

  if (frame === "aurora") {
    const thickness = 14;
    const colors = [accent, "#60ffbb", "#60bbff", "#a080ff", accent];
    const aGrad = ctx.createLinearGradient(0, 0, W, 0);
    colors.forEach((col, i) => aGrad.addColorStop(i / (colors.length - 1), hex2rgba(col, 0.5)));
    ctx.fillStyle = aGrad;
    ctx.fillRect(0, M, W, thickness);
    ctx.fillRect(0, H - M - thickness, W, thickness);
    const aGradV = ctx.createLinearGradient(0, 0, 0, H);
    colors.forEach((col, i) => aGradV.addColorStop(i / (colors.length - 1), hex2rgba(col, 0.4)));
    ctx.fillStyle = aGradV;
    ctx.fillRect(M, 0, thickness, H);
    ctx.fillRect(W - M - thickness, 0, thickness, H);
    ctx.shadowColor = hex2rgba(accent, 0.3); ctx.shadowBlur = 20;
    ctx.strokeStyle = hex2rgba(accent, 0.2); ctx.lineWidth = 1;
    ctx.strokeRect(M + thickness + 4, M + thickness + 4, W - (M + thickness + 4) * 2, H - (M + thickness + 4) * 2);
  }

  if (frame === "stardust") {
    const border = M + 8;
    ctx.strokeStyle = hex2rgba(accent, 0.3); ctx.lineWidth = 1;
    ctx.strokeRect(border, border, W - border * 2, H - border * 2);
    const particleCount = 100;
    for (let i = 0; i < particleCount; i++) {
      const t = i / particleCount;
      const perimeter = 2 * (W + H);
      const pos = t * perimeter;
      let px: number, py: number;
      if (pos < W) { px = pos; py = border; }
      else if (pos < W + H) { px = W - border; py = pos - W; }
      else if (pos < 2 * W + H) { px = W - (pos - W - H); py = H - border; }
      else { px = border; py = H - (pos - 2 * W - H); }
      const jitter = (Math.sin(i * 137.5) * 0.5 + 0.5) * 12 - 6;
      px += Math.sin(i * 73) * jitter;
      py += Math.cos(i * 73) * jitter;
      const size = 1 + (Math.sin(i * 31) * 0.5 + 0.5) * 3;
      const alpha = 0.2 + (Math.sin(i * 47) * 0.5 + 0.5) * 0.5;
      ctx.beginPath(); ctx.arc(px, py, size, 0, Math.PI * 2);
      ctx.fillStyle = hex2rgba(accent, alpha); ctx.fill();
    }
    const cornerPts = [[border + 10, border + 10], [W - border - 10, border + 10],
      [border + 10, H - border - 10], [W - border - 10, H - border - 10]];
    ctx.fillStyle = hex2rgba(accent, 0.6);
    ctx.font = `24px sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    cornerPts.forEach(([cx, cy]) => ctx.fillText("\u2726", cx, cy));
  }

  ctx.restore();
}

/* ════════════════════ MAIN COMPONENT ════════════════════ */
export default function CertificatePreview({
  design = "modern", frame = "none", certBg = "default", orientation = "portrait",
  starName, secondStarName, dedicatedTo, occasion, dedicationDate,
  personalMessage, star, secondStar, registrationCode, packageType = "standard",
  scale = 1, isPaid = false,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [bgImg, setBgImg] = useState<HTMLImageElement | null>(null);
  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);
  const [cinzelLoaded, setCinzelLoaded] = useState(false);

  const isPremiumBg = certBg.startsWith("premium");
  const isNewPremium = isPremiumBg && certBg !== "premium";

  /* Resolve the actual bg image path */
  const bgSrc = getCertBgSrc(certBg);

  /* Load Cinzel font for premium certificate */
  useEffect(() => {
    if (!isPremiumBg) return;
    const font = new FontFace("Cinzel", "url(/fonts/Cinzel-Variable.ttf)");
    font.load().then((loaded) => {
      document.fonts.add(loaded);
      setCinzelLoaded(true);
    }).catch(() => {
      setCinzelLoaded(true); // fallback to serif
    });
  }, [isPremiumBg]);

  /* Load background & logo images — reload when bgSrc changes */
  useEffect(() => {
    setBgImg(null); // reset while loading
    const bg = new Image();
    bg.crossOrigin = "anonymous";
    bg.onload = () => setBgImg(bg);
    bg.src = bgSrc;

    const logo = new Image();
    logo.crossOrigin = "anonymous";
    logo.onload = () => setLogoImg(logo);
    logo.src = LOGO_IMAGE;
  }, [bgSrc]);

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !bgImg) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    /* ══════════════════════════════════════════════════════════
     *  ROYAL TEMPLATE — pre-designed certificate artwork.
     *  The background image already contains ALL fixed elements:
     *  header, intro text, ornaments, "STELLAR COORDINATES" title,
     *  coordinate labels, seal, signature, QR code, code box frame.
     *  We ONLY overlay dynamic values: name, date, message,
     *  coordinate VALUES, and the registration code.
     * ══════════════════════════════════════════════════════════ */
    if (certBg === "royal") {
      const W = 2048, H = 3072;
      canvas.width = W; canvas.height = H;
      const CX = W / 2;
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(bgImg, 0, 0, W, H);

      const GOLD = "#dbc782", GOLD2 = "#f5e6a8";
      const setSh = (b = 14, col = "rgba(0,0,0,0.85)") => { ctx.shadowColor = col; ctx.shadowBlur = b; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 2; };
      const clrSh = () => { ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; };
      ctx.textAlign = "center"; ctx.textBaseline = "middle";

      /* ── 0. INTRO SENTENCE — drawn in code (no third-party registry name) ── */
      ctx.font = `italic ${W * 0.0205}px 'Cormorant Garamond', 'Playfair Display', Georgia, serif`;
      ctx.fillStyle = "rgba(219,199,130,0.88)";
      ctx.fillText(ROYAL_INTRO_LINES[0], CX, H * 0.285);
      ctx.fillText(ROYAL_INTRO_LINES[1], CX, H * 0.310);

      /* ══════════════════════════════════════════════════════════
       * MEASURED FROM TEMPLATE (cert-template-royal.png):
       *   Intro text ends: Y=31%
       *   Ornamental ✦ line: Y=42%
       *   GOLD BOX: Y=54% → 65% (center 59.5%)
       *   Seal/signature: Y=73-87%
       * INJECT: NAME(36%) DATE(40%) MESSAGE(48%) COORDS-in-box(57%/61%) CODE(90%)
       * ══════════════════════════════════════════════════════════ */

      /* ── 1. STAR NAME — in gap between intro & ✦ line, Y=36% ── */
      const rawName = starName?.trim() || "Your Star";
      const name = rawName.toUpperCase();
      let nf = W * 0.048;
      if (name.length > 8) nf = W * 0.044;
      if (name.length > 12) nf = W * 0.038;
      if (name.length > 18) nf = W * 0.032;
      if (name.length > 24) nf = W * 0.026;
      if (name.length > 32) nf = W * 0.021;
      ctx.font = `bold ${nf}px Cinzel, 'Playfair Display', Georgia, serif`;
      ctx.letterSpacing = `${nf * 0.08}px`;
      setSh(nf * 0.25, "rgba(219,199,130,0.4)");
      ctx.fillStyle = GOLD2;
      ctx.fillText(name, CX, H * 0.360);
      ctx.letterSpacing = "0px";
      clrSh();

      /* ── 2. DATE — Cinzel gold engraved, below name, Y=40% ── */
      if (dedicationDate) {
        const d = new Date(dedicationDate);
        if (!isNaN(d.getTime())) {
          const dateStr = d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }).toUpperCase();
          const dateFontSize = W * 0.016;
          // Ornamental diamond above date
          ctx.save();
          ctx.fillStyle = GOLD;
          ctx.globalAlpha = 0.6;
          ctx.beginPath();
          ctx.moveTo(CX, H * 0.382 - 3);
          ctx.lineTo(CX + 3, H * 0.382);
          ctx.lineTo(CX, H * 0.382 + 3);
          ctx.lineTo(CX - 3, H * 0.382);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
          // Date in Cinzel with triple gold-leaf glow
          const dateGlow = [[0, -0.8, 0.08], [0, 0.8, 0.08], [0, 0, 0.14]] as [number, number, number][];
          for (const [, dy, alpha] of dateGlow) {
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.font = `${dateFontSize}px Cinzel, 'Playfair Display', Georgia, serif`;
            ctx.letterSpacing = `${dateFontSize * 0.25}px`;
            ctx.fillStyle = GOLD2;
            ctx.fillText(dateStr, CX, H * 0.400 + dy);
            ctx.letterSpacing = "0px";
            ctx.restore();
          }
          setSh(dateFontSize * 0.25, "rgba(219,199,130,0.4)");
          ctx.font = `${dateFontSize}px Cinzel, 'Playfair Display', Georgia, serif`;
          ctx.letterSpacing = `${dateFontSize * 0.25}px`;
          ctx.fillStyle = GOLD;
          ctx.fillText(dateStr, CX, H * 0.400);
          ctx.letterSpacing = "0px";
          clrSh();
        }
      }

      /* ── 3. PERSONAL MESSAGE — max 2 lines, between ✦ line & box, Y=48% ── */
      const msg = personalMessage?.trim();
      if (msg) {
        const quoted = `\u201C ${msg} \u201D`;
        let mf = W * 0.019;
        ctx.font = `italic ${mf}px Georgia, 'Palatino Linotype', serif`;
        let lines = wrapText(ctx, quoted, W * 0.56);
        while (lines.length > 2 && mf > W * 0.012) {
          mf *= 0.90;
          ctx.font = `italic ${mf}px Georgia, 'Palatino Linotype', serif`;
          lines = wrapText(ctx, quoted, W * 0.56);
        }
        if (lines.length > 2) lines = lines.slice(0, 2);
        const mlh = H * 0.019;
        // Center the block vertically around Y=48%
        let my = H * 0.478 - ((lines.length - 1) * mlh) / 2;
        setSh(4);
        ctx.font = `italic ${mf}px Georgia, 'Palatino Linotype', serif`;
        ctx.fillStyle = GOLD;
        for (const ln of lines) { ctx.fillText(ln, CX, my); my += mlh; }
        clrSh();
      }

      /* ── 4. COORDINATES — Cinzel gold engraved, INSIDE the gold box ── */
      const coordCinzel = `Cinzel, 'Playfair Display', Georgia, serif`;
      if (star) {
        // RA + DEC in large Cinzel champagne gold
        const coordFontSize = W * 0.018;
        const raDecStr = `${raToHMS(star.ra)}  ✦  ${decToDMS(star.dec)}`;
        setSh(coordFontSize * 0.3, "rgba(219,199,130,0.35)");
        ctx.font = `${coordFontSize}px ${coordCinzel}`;
        ctx.letterSpacing = `${coordFontSize * 0.05}px`;
        ctx.fillStyle = "#F5E6A8";
        ctx.fillText(raDecStr, CX, H * 0.573);
        ctx.letterSpacing = "0px";
        clrSh();

        // Label row: small Cinzel, muted gold
        const labelFontSize = W * 0.0095;
        ctx.font = `${labelFontSize}px ${coordCinzel}`;
        ctx.letterSpacing = `${labelFontSize * 0.3}px`;
        ctx.fillStyle = "rgba(219,199,130,0.55)";
        const parts: string[] = [];
        parts.push(`MAG  ${star.mag.toFixed(2)}`);
        if (star.constellation) parts.push(constellationFullName(star.constellation).toUpperCase());
        if (star.dist) parts.push(`${(star.dist * 3.26).toFixed(0)} LY`);
        ctx.fillText(parts.join("   ·   "), CX, H * 0.612);
        ctx.letterSpacing = "0px";
      } else {
        // Placeholder in same Cinzel style
        const coordFontSize = W * 0.018;
        ctx.font = `${coordFontSize}px ${coordCinzel}`;
        ctx.fillStyle = "rgba(245,230,168,0.4)";
        ctx.fillText("— h — m — s  ✦  —° —′ —″", CX, H * 0.573);
        ctx.font = `${W * 0.0095}px ${coordCinzel}`;
        ctx.letterSpacing = `${W * 0.003}px`;
        ctx.fillStyle = "rgba(219,199,130,0.35)";
        ctx.fillText("MAG  —   ·   —   ·   — LY", CX, H * 0.612);
        ctx.letterSpacing = "0px";
      }

      /* ── 5. REGISTRATION CODE — classy thin gold frame, Y=90% ── */
      {
        const code = registrationCode ?? "SR-" + new Date().getFullYear() + "-XXXXXX";
        const codeY = H * 0.900;
        const codeFontSize = W * 0.014;
        ctx.font = `bold ${codeFontSize}px 'Courier New', monospace`;
        ctx.letterSpacing = `${W * 0.003}px`;
        const codeTextW = ctx.measureText(code).width + code.length * (W * 0.003);
        ctx.letterSpacing = "0px";

        // Thin classy frame
        const frameW = codeTextW + W * 0.06;
        const frameH = H * 0.028;
        const fx = CX - frameW / 2;
        const fy = codeY - frameH / 2;
        const rad = frameH * 0.2;

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(fx, fy, frameW, frameH, rad);
        ctx.strokeStyle = GOLD;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        // Inner hairline
        ctx.beginPath();
        ctx.roundRect(fx + 3, fy + 3, frameW - 6, frameH - 6, rad * 0.6);
        ctx.strokeStyle = "rgba(219,199,130,0.4)";
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.restore();

        // Code text — Cinzel gold-leaf engraved
        setSh(codeFontSize * 0.3, "rgba(219,199,130,0.4)");
        ctx.font = `${codeFontSize}px Cinzel, 'Playfair Display', Georgia, serif`;
        ctx.letterSpacing = `${W * 0.004}px`;
        ctx.fillStyle = GOLD2;
        ctx.fillText(code, CX, codeY);
        // Highlight pass — top half lighter
        ctx.save();
        ctx.beginPath();
        ctx.rect(CX - frameW, codeY - codeFontSize, frameW * 2, codeFontSize * 0.45);
        ctx.clip();
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText(code, CX, codeY);
        ctx.restore();
        ctx.letterSpacing = "0px";
        clrSh();
      }

      /* ── PREVIEW watermark (unpaid) ── */
      if (!isPaid) {
        ctx.save();
        ctx.globalAlpha = 0.10;
        ctx.font = `bold ${W * 0.12}px 'Helvetica Neue', sans-serif`;
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.translate(W / 2, H / 2); ctx.rotate(-0.45);
        ctx.fillText("PREVIEW", 0, 0);
        ctx.restore();
        ctx.save();
        ctx.globalAlpha = 0.5;
        ctx.font = `bold ${W * 0.016}px 'Helvetica Neue', sans-serif`;
        ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
        ctx.fillText("PREVIEW \u2014 Purchase to receive your certificate", CX, H * 0.968);
        ctx.restore();
      }
      return;
    }

    const c = DESIGN_COLORS[design];

    /* ═══ A4 FIXED DIMENSIONS ═══ */
    const A4_SHORT = 2100; // ~210mm at 10px/mm
    const A4_LONG  = 2970; // ~297mm at 10px/mm
    const W = orientation === "landscape" ? A4_LONG : A4_SHORT;
    const H = orientation === "landscape" ? A4_SHORT : A4_LONG;
    canvas.width = W;
    canvas.height = H;

    /* ═══ 1. BACKGROUND IMAGE (cover-fit) ═══ */
    const imgAR = bgImg.naturalWidth / bgImg.naturalHeight;
    const canvasAR = W / H;
    let sx = 0, sy = 0, sw = bgImg.naturalWidth, sh = bgImg.naturalHeight;
    if (imgAR > canvasAR) {
      sw = bgImg.naturalHeight * canvasAR;
      sx = (bgImg.naturalWidth - sw) / 2;
    } else {
      sh = bgImg.naturalWidth / canvasAR;
      sy = (bgImg.naturalHeight - sh) / 2;
    }
    ctx.drawImage(bgImg, sx, sy, sw, sh, 0, 0, W, H);

    /* ═══ 2. DARK OVERLAY ═══ */
    ctx.save();
    const darkG = ctx.createRadialGradient(W / 2, H * 0.35, W * 0.15, W / 2, H * 0.5, W * 0.8);
    darkG.addColorStop(0, "rgba(0,0,0,0.30)");
    darkG.addColorStop(0.5, "rgba(0,0,0,0.42)");
    darkG.addColorStop(1, "rgba(0,0,0,0.55)");
    ctx.fillStyle = darkG;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    /* ═══ 3. DESIGN TINT ═══ */
    if (design !== "classic") {
      ctx.save();
      ctx.globalCompositeOperation = "overlay";
      ctx.globalAlpha = design === "modern" ? 0.06 : 0.1;
      ctx.fillStyle = c.accent;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      ctx.restore();
    }

    /* ═══ 4. VIGNETTE ═══ */
    ctx.save();
    const vigG = ctx.createRadialGradient(W / 2, H / 2, W * 0.25, W / 2, H / 2, W * 0.75);
    vigG.addColorStop(0, "transparent");
    vigG.addColorStop(1, "rgba(0,0,0,0.3)");
    ctx.fillStyle = vigG;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    /* ═══ 5. FRAME ═══ */
    drawFrame(ctx, W, H, frame, c.accent);

    /* ═══ TEXT HELPERS ═══ */
    const setShadow = (blur = 10, color = "rgba(0,0,0,0.8)") => {
      ctx.shadowColor = color; ctx.shadowBlur = blur; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 2;
    };
    const clearShadow = () => {
      ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
    };

    const CX = W / 2;

    /* ══════════════════════════════════════════════════════════
     *  LUXURY LAYOUT — Visual Hierarchy:
     *   ⭐ STAR NAME (hero, center focus, largest element)
     *   🏆 Certificate Title (above, elegant small caps)
     *   📜 Emotional Description (gentle italic)
     *   🔬 Star Data (small, subtle, refined)
     *  Principle: Luxury = space + balance
     * ══════════════════════════════════════════════════════════ */

    /* ────── CERTIFICATE TITLE (top, elegant & restrained) ────── */
    /* For premium bg: skip the certificate title entirely */
    let y = H * 0.065;

    if (!isPremiumBg) {
    setShadow(10);
    ctx.textAlign = "center";
    ctx.font = `${W * 0.015}px Cinzel, 'Playfair Display', Georgia, serif`;
    ctx.fillStyle = hex2rgba(c.accent, 0.65);
    ctx.letterSpacing = "14px";
    ctx.fillText("C E R T I F I C A T E", CX, y);
    ctx.letterSpacing = "0px";

    y += H * 0.022;
    ctx.font = `${W * 0.0095}px Cinzel, 'Playfair Display', Georgia, serif`;
    ctx.fillStyle = hex2rgba(c.accent2, 0.4);
    ctx.letterSpacing = "6px";
    ctx.fillText("OF STAR REGISTRATION", CX, y);
    ctx.letterSpacing = "0px";
    clearShadow();

    /* ── thin divider ── */
    y += H * 0.022;
    drawDivider(ctx, CX, y, W * 0.35, c.accent);

    /* ────── BRAND (subtle) ────── */
    y += H * 0.038;
    setShadow(12);
    ctx.font = `bold ${W * 0.024}px Georgia, 'Playfair Display', serif`;
    ctx.fillStyle = hex2rgba(c.accent, 0.85);
    ctx.fillText("★  StarNomina  ★", CX, y);

    y += H * 0.015;
    ctx.font = `${W * 0.008}px Cinzel, 'Playfair Display', Georgia, serif`;
    ctx.fillStyle = hex2rgba(c.sub, 0.45);
    ctx.letterSpacing = "4px";
    ctx.fillText("STARNOMINA REGISTRY", CX, y);
    ctx.letterSpacing = "0px";
    clearShadow();
    } else {
      // Premium: skip certificate title, start lower to align with the bg design
      // premium3 & premium4 have a decorative line — push name further down
      if (certBg === "premium3" || certBg === "premium4") {
        y = H * 0.28;
      } else if (certBg === "premium5" || certBg === "premium6" || certBg === "premium7") {
        y = H * 0.26;
      } else {
        y = H * 0.22;
      }
    }

    /* ── breathing space + divider ── */
    y += H * 0.03;
    drawDivider(ctx, CX, y, W * 0.25, c.accent, false);

    /* ══════════════════════════════════════════════════════════
     *   ⭐ STAR NAME — THE HERO ELEMENT
     *   Takes up the most visual space. Eye lands here instantly.
     *   For PREMIUM: Cinzel font, uppercase, gold metallic gradient,
     *   wide letter-spacing, outer glow (feuille d'or effect).
     * ══════════════════════════════════════════════════════════ */
    y += H * 0.055;

    /**
     * drawGoldLeafText — Premium Cinzel gold-leaf text with outer glow.
     * Simulates metallic gold leaf printing on dark galactic background.
     */
    const drawGoldLeafText = (text: string, cx: number, ty: number, fontSize: number, charSpacing?: number) => {
      const upper = text.toUpperCase();
      const spacing = charSpacing ?? fontSize * 0.35;
      const cinzelFont = `bold ${fontSize}px Cinzel, 'Playfair Display', Georgia, serif`;

      // Outer glow layers (subtle golden luminosity)
      const glowLayers = [
        { offset: 6, alpha: 0.08, color: "#CFAE5D" },
        { offset: 4, alpha: 0.12, color: "#E2C97E" },
        { offset: 2, alpha: 0.15, color: "#F5E6A8" },
      ];

      ctx.textAlign = "center";
      for (const layer of glowLayers) {
        ctx.save();
        ctx.font = cinzelFont;
        ctx.fillStyle = hex2rgba(layer.color, layer.alpha);
        ctx.letterSpacing = `${spacing}px`;
        ctx.shadowColor = hex2rgba(layer.color, layer.alpha * 2);
        ctx.shadowBlur = layer.offset * 4;
        ctx.fillText(upper, cx, ty);
        ctx.restore();
      }

      // Main text: deep gold base
      ctx.save();
      ctx.font = cinzelFont;
      ctx.fillStyle = "#CFAE5D";
      ctx.letterSpacing = `${spacing}px`;
      ctx.shadowColor = "rgba(207,174,93,0.4)";
      ctx.shadowBlur = 8;
      ctx.fillText(upper, cx, ty);
      ctx.restore();

      // Light gold highlight: clip top half for gradient simulation
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, ty - fontSize, W, fontSize * 0.55);
      ctx.clip();
      ctx.font = cinzelFont;
      ctx.fillStyle = hex2rgba("#F5E6A8", 0.6);
      ctx.letterSpacing = `${spacing}px`;
      ctx.textAlign = "center";
      ctx.fillText(upper, cx, ty);
      ctx.restore();
    };

    /**
     * drawWhiteRoyalText — Premium platinum engraved text.
     * Soft platinum-white with bluish tint, embossed/engraved look,
     * polished metal glow, micro highlights, frosted glass shimmer.
     */
    const drawWhiteRoyalText = (text: string, cx: number, ty: number, fontSize: number, charSpacing?: number) => {
      const upper = text.toUpperCase();
      const spacing = charSpacing ?? fontSize * 0.35;
      const cinzelFont = `bold ${fontSize}px Cinzel, 'Playfair Display', Georgia, serif`;

      // Layer 1: Deep shadow underneath for engraved/carved depth
      ctx.save();
      ctx.font = cinzelFont;
      ctx.fillStyle = "rgba(10,12,20,0.6)";
      ctx.letterSpacing = `${spacing}px`;
      ctx.textAlign = "center";
      ctx.fillText(upper, cx, ty + fontSize * 0.04);
      ctx.restore();

      // Layer 2: Outer platinum glow — polished metal luminosity
      const glowLayers = [
        { offset: 10, alpha: 0.06, color: "#A0B0C8" },   // cool blue outer haze
        { offset: 7,  alpha: 0.09, color: "#B8C8E0" },   // platinum blue mid
        { offset: 4,  alpha: 0.14, color: "#D0DCF0" },   // light platinum
        { offset: 2,  alpha: 0.20, color: "#E4ECF8" },   // near-white frost
      ];

      ctx.textAlign = "center";
      for (const layer of glowLayers) {
        ctx.save();
        ctx.font = cinzelFont;
        ctx.fillStyle = hex2rgba(layer.color, layer.alpha);
        ctx.letterSpacing = `${spacing}px`;
        ctx.shadowColor = hex2rgba(layer.color, layer.alpha * 2.5);
        ctx.shadowBlur = layer.offset * 3.5;
        ctx.fillText(upper, cx, ty);
        ctx.restore();
      }

      // Layer 3: Main text — platinum white with cool blue tint
      ctx.save();
      ctx.font = cinzelFont;
      ctx.letterSpacing = `${spacing}px`;
      ctx.textAlign = "center";
      // Create vertical gradient: bright platinum top → softer blue-grey bottom (emboss)
      const mainGrad = ctx.createLinearGradient(0, ty - fontSize, 0, ty + fontSize * 0.15);
      mainGrad.addColorStop(0, "#F4F6FC");     // bright platinum top
      mainGrad.addColorStop(0.35, "#E8EDF8");  // soft platinum
      mainGrad.addColorStop(0.6, "#D4DCF0");   // cooler midtone
      mainGrad.addColorStop(1, "#B8C4DA");     // blue-grey shadow at bottom
      ctx.fillStyle = mainGrad;
      ctx.shadowColor = "rgba(200,215,240,0.45)";
      ctx.shadowBlur = 12;
      ctx.fillText(upper, cx, ty);
      ctx.restore();

      // Layer 4: Top highlight — bright reflective stripe (polished metal catch light)
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, ty - fontSize, W, fontSize * 0.38);
      ctx.clip();
      ctx.font = cinzelFont;
      ctx.letterSpacing = `${spacing}px`;
      ctx.textAlign = "center";
      ctx.fillStyle = hex2rgba("#FFFFFF", 0.55);
      ctx.shadowColor = "rgba(230,240,255,0.5)";
      ctx.shadowBlur = 6;
      ctx.fillText(upper, cx, ty);
      ctx.restore();

      // Layer 5: Micro highlight edge — thin bright line at very top (glass refraction)
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, ty - fontSize, W, fontSize * 0.15);
      ctx.clip();
      ctx.font = cinzelFont;
      ctx.letterSpacing = `${spacing}px`;
      ctx.textAlign = "center";
      ctx.fillStyle = hex2rgba("#FFFFFF", 0.3);
      ctx.fillText(upper, cx, ty);
      ctx.restore();

      // Layer 6: Bottom edge light — subtle reflected glow from below (engraved bevel)
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, ty - fontSize * 0.05, W, fontSize * 0.18);
      ctx.clip();
      ctx.font = cinzelFont;
      ctx.letterSpacing = `${spacing}px`;
      ctx.textAlign = "center";
      ctx.fillStyle = hex2rgba("#C8D4E8", 0.2);
      ctx.fillText(upper, cx, ty);
      ctx.restore();
    };

    const isBinaryPreview = packageType === "binary" && secondStarName;

    const drawPremiumText = isNewPremium ? drawWhiteRoyalText : drawGoldLeafText;

    if (isBinaryPreview) {
      const name1 = starName?.trim() || "Star One";
      const name2 = secondStarName?.trim() || "Star Two";
      const combinedLen = name1.length + name2.length;
      let fontSize = isPremiumBg ? W * 0.045 : W * 0.042;
      if (combinedLen > 20) fontSize = isPremiumBg ? W * 0.038 : W * 0.036;
      if (combinedLen > 30) fontSize = isPremiumBg ? W * 0.030 : W * 0.030;

      drawPremiumText(name1, CX, y, fontSize);
      y += fontSize * 1.2;
      ctx.font = `italic ${W * 0.022}px Georgia, serif`;
      ctx.fillStyle = isNewPremium ? hex2rgba("#ffffff", 0.5) : hex2rgba("#d4a84c", 0.5);
      ctx.textAlign = "center";
      ctx.fillText("&", CX, y);
      y += W * 0.032;
      drawPremiumText(name2, CX, y, fontSize);
      y += fontSize * 0.5;

      if (!isPremiumBg) {
      clearShadow();
      ctx.font = `bold ${fontSize}px Cinzel, 'Playfair Display', Georgia, serif`;
      const maxNameW = Math.max(ctx.measureText(name1.toUpperCase()).width, ctx.measureText(name2.toUpperCase()).width);
      const uW = Math.min(maxNameW * 1.2, W * 0.65);
      ctx.strokeStyle = hex2rgba(c.accent, 0.5); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(CX - uW / 2, y); ctx.lineTo(CX + uW / 2, y); ctx.stroke();
      ctx.strokeStyle = hex2rgba(c.accent, 0.2); ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(CX - uW / 2, y + 5); ctx.lineTo(CX + uW / 2, y + 5); ctx.stroke();

      y += H * 0.018;
      ctx.font = `bold ${W * 0.009}px 'Helvetica Neue', sans-serif`;
      ctx.fillStyle = hex2rgba(c.accent, 0.45);
      ctx.letterSpacing = "4px";
      ctx.fillText("BINARY STAR SYSTEM", CX, y);
      ctx.letterSpacing = "0px";
      }
    } else {
      const name = starName?.trim() || "Your Star Name";
      let fontSize = isPremiumBg ? W * 0.055 : W * 0.052;
      if (name.length > 10) fontSize = isPremiumBg ? W * 0.048 : W * 0.045;
      if (name.length > 16) fontSize = isPremiumBg ? W * 0.040 : W * 0.038;
      if (name.length > 24) fontSize = isPremiumBg ? W * 0.032 : W * 0.030;

      drawPremiumText(name, CX, y, fontSize);
      y += fontSize * 0.4;

      if (!isPremiumBg) {
      clearShadow();
      ctx.font = `bold ${fontSize}px Cinzel, 'Playfair Display', Georgia, serif`;
      const nameW = Math.min(ctx.measureText(name.toUpperCase()).width * 1.1, W * 0.65);
      ctx.strokeStyle = hex2rgba(c.accent, 0.5); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(CX - nameW / 2, y); ctx.lineTo(CX + nameW / 2, y); ctx.stroke();
      ctx.strokeStyle = hex2rgba(c.accent, 0.2); ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(CX - nameW / 2, y + 5); ctx.lineTo(CX + nameW / 2, y + 5); ctx.stroke();
      }
    }

    /* ────── DEDICATION DATE — right after star name ────── */
    if (dedicationDate && !isPremiumBg) {
      y += H * 0.025;
      const d = new Date(dedicationDate);
      if (!isNaN(d.getTime())) {
        const dateStr = d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
        const dateFontSize = W * 0.016;
        ctx.font = `bold ${dateFontSize}px 'Helvetica Neue', sans-serif`;
        const dateTextW = ctx.measureText(dateStr).width;
        const dateBoxW = dateTextW + W * 0.06;
        const dateBoxH = H * 0.032;
        const dateBoxX = CX - dateBoxW / 2;
        const dateBoxY = y - dateBoxH * 0.6;

        clearShadow();
        /* Date box background */
        ctx.save();
        ctx.fillStyle = hex2rgba(c.accent, 0.06);
        ctx.strokeStyle = hex2rgba(c.accent, 0.35);
        ctx.lineWidth = 1.2;
        const dr = 8;
        ctx.beginPath();
        ctx.moveTo(dateBoxX + dr, dateBoxY);
        ctx.lineTo(dateBoxX + dateBoxW - dr, dateBoxY);
        ctx.arcTo(dateBoxX + dateBoxW, dateBoxY, dateBoxX + dateBoxW, dateBoxY + dr, dr);
        ctx.lineTo(dateBoxX + dateBoxW, dateBoxY + dateBoxH - dr);
        ctx.arcTo(dateBoxX + dateBoxW, dateBoxY + dateBoxH, dateBoxX + dateBoxW - dr, dateBoxY + dateBoxH, dr);
        ctx.lineTo(dateBoxX + dr, dateBoxY + dateBoxH);
        ctx.arcTo(dateBoxX, dateBoxY + dateBoxH, dateBoxX, dateBoxY + dateBoxH - dr, dr);
        ctx.lineTo(dateBoxX, dateBoxY + dr);
        ctx.arcTo(dateBoxX, dateBoxY, dateBoxX + dr, dateBoxY, dr);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        /* Date label */
        ctx.font = `bold ${W * 0.006}px 'Helvetica Neue', sans-serif`;
        ctx.fillStyle = hex2rgba(c.dim, 0.5);
        ctx.textAlign = "center";
        ctx.letterSpacing = "2px";
        ctx.fillText("DEDICATION DATE", CX, dateBoxY + dateBoxH * 0.28);
        ctx.letterSpacing = "0px";

        /* Date value — Cinzel gold-leaf */
        setShadow(6, hex2rgba(c.accent, 0.3));
        ctx.font = `bold ${dateFontSize}px Cinzel, 'Playfair Display', Georgia, serif`;
        ctx.fillStyle = hex2rgba(c.accent2, 0.95);
        ctx.letterSpacing = `${dateFontSize * 0.15}px`;
        ctx.fillText(dateStr.toUpperCase(), CX, dateBoxY + dateBoxH * 0.75);
        ctx.letterSpacing = "0px";
        clearShadow();

        y = dateBoxY + dateBoxH + H * 0.010;
      }
    }

    /* ────── DEDICATED TO ────── */
    if (dedicatedTo) {
      y += H * 0.025;
      setShadow(8);
      ctx.font = `italic ${W * 0.020}px Georgia, serif`;
      ctx.fillStyle = hex2rgba(c.text, 0.8);
      ctx.fillText(`Dedicated to ${dedicatedTo}`, CX, y);
      clearShadow();
    }

    /* ────── EMOTIONAL DESCRIPTION + OCCASION ────── */
    y += H * 0.045;
    setShadow(6);
    ctx.font = `italic ${W * 0.015}px Georgia, 'Palatino Linotype', serif`;
    ctx.fillStyle = hex2rgba(c.text, 0.55);
    ctx.textAlign = "center";

    if (occasion) {
      const phrase = occasionPhrase(occasion, dedicatedTo);
      const certText = `This is to certify that the star named above has been recorded in the StarNomina Registry — ${phrase}.`;
      const certLines = wrapText(ctx, certText, W * 0.62);
      for (const line of certLines) {
        ctx.fillText(line, CX, y);
        y += H * 0.020;
      }
    } else {
      ctx.fillText("This is to certify that the star named above has been", CX, y);
      y += H * 0.020;
      ctx.fillText("recorded in the StarNomina Registry.", CX, y);
    }
    clearShadow();

    /* ── divider before data ── */
    y += H * 0.020;
    drawDivider(ctx, CX, y, W * 0.40, c.accent);

    /* ══════════════════════════════════════════════════════════
     *   🔬 STAR DATA — small, subtle, refined
     *   Should NOT compete with the name for attention.
     * ══════════════════════════════════════════════════════════ */
    y += H * 0.018;

    interface CoordRow { icon: string; label: string; value: string }
    const coordRows: CoordRow[] = star ? [
      { icon: "⊕", label: "RIGHT ASCENSION", value: raToHMS(star.ra) },
      { icon: "◎", label: "DECLINATION", value: decToDMS(star.dec) },
      { icon: "✦", label: "MAGNITUDE", value: star.mag.toFixed(2) },
      ...(star.dist ? [{ icon: "⬡", label: "DISTANCE", value: `${(star.dist * 3.26).toFixed(1)} ly` }] : []),
      ...(star.constellation ? [{ icon: "⟡", label: "CONSTELLATION", value: constellationFullName(star.constellation) }] : []),
      ...(star.isBinary ? [{ icon: "◇", label: "SYSTEM", value: "Binary Star" }] : []),
    ] : [
      { icon: "⊕", label: "RIGHT ASCENSION", value: "— h  — m  — s" },
      { icon: "◎", label: "DECLINATION", value: "— °  — ′  — ″" },
      { icon: "✦", label: "MAGNITUDE", value: "—" },
    ];

    /* Subtle data panel — minimal glass card (compact) */
    const panelW = W * 0.52;
    const rowH = H * 0.022;
    const panelPadTop = H * 0.028;
    const panelPadBot = H * 0.012;
    const panelH = panelPadTop + coordRows.length * rowH + panelPadBot;
    const panelX = CX - panelW / 2;
    const panelY = y;

    clearShadow();

    // Glass panel background
    ctx.save();
    ctx.shadowColor = hex2rgba(c.accent, 0.15); ctx.shadowBlur = 20;
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    const borderR = 14;
    ctx.beginPath();
    ctx.moveTo(panelX + borderR, panelY);
    ctx.lineTo(panelX + panelW - borderR, panelY);
    ctx.quadraticCurveTo(panelX + panelW, panelY, panelX + panelW, panelY + borderR);
    ctx.lineTo(panelX + panelW, panelY + panelH - borderR);
    ctx.quadraticCurveTo(panelX + panelW, panelY + panelH, panelX + panelW - borderR, panelY + panelH);
    ctx.lineTo(panelX + borderR, panelY + panelH);
    ctx.quadraticCurveTo(panelX, panelY + panelH, panelX, panelY + panelH - borderR);
    ctx.lineTo(panelX, panelY + borderR);
    ctx.quadraticCurveTo(panelX, panelY, panelX + borderR, panelY);
    ctx.closePath(); ctx.fill();
    ctx.restore();

    // Accent side bars
    ctx.save();
    const barGrad = ctx.createLinearGradient(panelX, panelY, panelX, panelY + panelH);
    barGrad.addColorStop(0, hex2rgba(c.accent, 0));
    barGrad.addColorStop(0.2, hex2rgba(c.accent, 0.5));
    barGrad.addColorStop(0.8, hex2rgba(c.accent, 0.5));
    barGrad.addColorStop(1, hex2rgba(c.accent, 0));
    ctx.fillStyle = barGrad;
    ctx.fillRect(panelX, panelY + 6, 2, panelH - 12);
    ctx.fillRect(panelX + panelW - 2, panelY + 6, 2, panelH - 12);
    ctx.restore();

    // Panel title — Cinzel
    let coordY = panelY + panelPadTop * 0.65;
    setShadow(10, hex2rgba(c.accent, 0.4));
    ctx.textAlign = "center";
    ctx.font = `${W * 0.009}px Cinzel, 'Playfair Display', Georgia, serif`;
    ctx.fillStyle = hex2rgba(c.accent, 0.8);
    ctx.letterSpacing = "4px";
    ctx.fillText("✦  STELLAR  COORDINATES  ✦", CX, coordY);
    ctx.letterSpacing = "0px";
    clearShadow();

    // Thin separator
    coordY += H * 0.008;
    const sepW = panelW * 0.7;
    const sepG = ctx.createLinearGradient(CX - sepW / 2, 0, CX + sepW / 2, 0);
    sepG.addColorStop(0, "transparent");
    sepG.addColorStop(0.2, hex2rgba(c.accent, 0.35));
    sepG.addColorStop(0.5, hex2rgba(c.accent, 0.6));
    sepG.addColorStop(0.8, hex2rgba(c.accent, 0.35));
    sepG.addColorStop(1, "transparent");
    ctx.strokeStyle = sepG; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(CX - sepW / 2, coordY); ctx.lineTo(CX + sepW / 2, coordY); ctx.stroke();

    coordY += H * 0.010;

    /* Draw each coordinate row — small & compact */
    const iconX = panelX + W * 0.04;
    const cLabelX = panelX + W * 0.070;
    const cValueX = panelX + panelW - W * 0.04;

    for (const row of coordRows) {
      ctx.save();
      ctx.shadowColor = hex2rgba(c.accent, 0.4); ctx.shadowBlur = 8;
      ctx.textAlign = "center";
      ctx.font = `${W * 0.012}px 'Segoe UI Symbol', sans-serif`;
      ctx.fillStyle = hex2rgba(c.accent, 0.7);
      ctx.fillText(row.icon, iconX, coordY + 1);
      ctx.restore();

      setShadow(3);
      ctx.textAlign = "left";
      ctx.font = `${W * 0.007}px Cinzel, 'Playfair Display', Georgia, serif`;
      ctx.fillStyle = hex2rgba(c.accent, 0.5);
      ctx.letterSpacing = "2px";
      ctx.fillText(row.label, cLabelX, coordY);
      ctx.letterSpacing = "0px";

      ctx.textAlign = "right";
      ctx.font = `${W * 0.012}px Cinzel, 'Playfair Display', Georgia, serif`;
      ctx.fillStyle = hex2rgba(c.accent2, 0.95);
      ctx.shadowColor = hex2rgba(c.accent, 0.3); ctx.shadowBlur = 6;
      ctx.letterSpacing = "1px";
      ctx.fillText(row.value, cValueX, coordY);
      ctx.letterSpacing = "0px";
      clearShadow();

      coordY += rowH;
    }

    y = panelY + panelH + H * 0.015;

    /* ── divider after data ── */
    drawDivider(ctx, CX, y, W * 0.35, c.accent, false);

    /* ────── PERSONAL MESSAGE — prominent monospace like registration code ────── */
    y += H * 0.020;

    const msg = personalMessage?.trim();
    if (msg) {
      /* Message panel background */
      const msgPanelW = W * 0.68;
      const msgPanelPadX = W * 0.03;
      const msgInnerW = msgPanelW - msgPanelPadX * 2;
      const msgPanelPadY = H * 0.020;
      const maxMsgLines = 8;

      // Auto-scale font: start large, shrink until it fits within maxMsgLines
      let msgFontSize = W * 0.018;
      let msgLineH = H * 0.024;
      let msgLines: string[];
      const quotedMsg = `\u201C ${msg} \u201D`;
      do {
        ctx.font = `bold ${msgFontSize}px 'Courier New', monospace`;
        msgLines = wrapText(ctx, quotedMsg, msgInnerW);
        if (msgLines.length <= maxMsgLines) break;
        msgFontSize *= 0.9;
        msgLineH *= 0.9;
      } while (msgFontSize > W * 0.008);

      const msgPanelH = msgPanelPadY * 2 + msgLines.length * msgLineH;
      const msgPanelX = CX - msgPanelW / 2;
      const msgPanelY = y - msgPanelPadY;

      clearShadow();
      ctx.save();
      ctx.fillStyle = hex2rgba(c.accent, 0.06);
      ctx.strokeStyle = hex2rgba(c.accent, 0.25);
      ctx.lineWidth = 1.2;
      const msgR = 10;
      ctx.beginPath();
      ctx.moveTo(msgPanelX + msgR, msgPanelY);
      ctx.lineTo(msgPanelX + msgPanelW - msgR, msgPanelY);
      ctx.arcTo(msgPanelX + msgPanelW, msgPanelY, msgPanelX + msgPanelW, msgPanelY + msgR, msgR);
      ctx.lineTo(msgPanelX + msgPanelW, msgPanelY + msgPanelH - msgR);
      ctx.arcTo(msgPanelX + msgPanelW, msgPanelY + msgPanelH, msgPanelX + msgPanelW - msgR, msgPanelY + msgPanelH, msgR);
      ctx.lineTo(msgPanelX + msgR, msgPanelY + msgPanelH);
      ctx.arcTo(msgPanelX, msgPanelY + msgPanelH, msgPanelX, msgPanelY + msgPanelH - msgR, msgR);
      ctx.lineTo(msgPanelX, msgPanelY + msgR);
      ctx.arcTo(msgPanelX, msgPanelY, msgPanelX + msgR, msgPanelY, msgR);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      /* Message label */
      ctx.font = `bold ${W * 0.007}px 'Helvetica Neue', sans-serif`;
      ctx.fillStyle = hex2rgba(c.dim, 0.5);
      ctx.textAlign = "center";
      ctx.letterSpacing = "3px";
      ctx.fillText("PERSONAL MESSAGE", CX, y - H * 0.004);
      ctx.letterSpacing = "0px";
      y += H * 0.010;

      /* Message text — italic Cinzel gold */
      setShadow(10, hex2rgba(c.accent, 0.3));
      ctx.font = `italic ${msgFontSize}px 'Cormorant Garamond', Georgia, serif`;
      ctx.fillStyle = hex2rgba(c.accent2, 0.92);
      ctx.textAlign = "center";
      for (let i = 0; i < msgLines.length; i++) {
        ctx.fillText(msgLines[i], CX, y);
        y += msgLineH;
      }
      clearShadow();

      y += msgPanelPadY * 0.5;
    } else {
      ctx.font = `italic ${W * 0.013}px 'Cormorant Garamond', Georgia, serif`;
      ctx.fillStyle = hex2rgba(c.dim, 0.3);
      ctx.textAlign = "center";
      ctx.fillText("\u2014 Your personal message \u2014", CX, y);
      y += H * 0.023;
    }

    /* ══════════════════════════════════════════════════════════
     *   BOTTOM SECTION — Logo, Signature, then Footer (date + code)
     * ══════════════════════════════════════════════════════════ */

    /* ────── LOGO SEAL (skip for premium — logo is baked into the bg) ────── */
    if (logoImg && !isPremiumBg) {
      ctx.save();
      ctx.globalAlpha = 0.85;
      const sealH = H * 0.060;
      const sealAR = logoImg.naturalWidth / logoImg.naturalHeight;
      const sealW = sealH * sealAR;
      ctx.drawImage(logoImg, CX - sealW / 2, H * 0.845, sealW, sealH);
      ctx.restore();
    }

    /* Signature line + auth text — above the footer */
    clearShadow();
    const sigLineY = H * 0.895;
    const sigW = W * 0.22;
    ctx.strokeStyle = hex2rgba(c.accent, 0.25);
    ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.moveTo(CX - sigW / 2, sigLineY); ctx.lineTo(CX + sigW / 2, sigLineY); ctx.stroke();
    ctx.font = `italic ${W * 0.008}px Georgia, serif`;
    ctx.fillStyle = hex2rgba(c.dim, 0.4);
    ctx.textAlign = "center";
    ctx.fillText("Authorized by the StarNomina Registry", CX, sigLineY + H * 0.010);

    /* ── FOOTER: date + code at the very bottom ── */
    let botY = H * 0.925;

    /* Package type label */
    setShadow(5);
    const pkgName = packageType === "binary" ? "Binary Star Certificate" :
      packageType === "constellation" ? "Constellation Star Certificate" : "Standard Star Certificate";
    ctx.font = `${W * 0.007}px Cinzel, 'Playfair Display', Georgia, serif`;
    ctx.letterSpacing = "3px";
    ctx.fillStyle = hex2rgba(c.sub, 0.4);
    ctx.textAlign = "center";
    ctx.fillText(pkgName.toUpperCase(), CX, botY);
    ctx.letterSpacing = "0px";
    clearShadow();

    /* Registration Code Box */
    botY += H * 0.012;

    /* ── Premium: Draw date just above registration code with Cinzel ── */
    if (isPremiumBg && dedicationDate) {
      const d = new Date(dedicationDate);
      if (!isNaN(d.getTime())) {
        const dateStr = d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
        const premDateFontSize = W * 0.016;
        drawPremiumText(dateStr, CX, botY - H * 0.006, premDateFontSize, premDateFontSize * 0.2);
        botY += H * 0.018;
      }
    }
    const code = registrationCode ?? "SR-" + new Date().getFullYear() + "-XXXXXX";
    const codeBoxW = W * 0.36;
    const codeBoxH = H * 0.032;
    const codeBoxX = CX - codeBoxW / 2;
    ctx.save();
    ctx.fillStyle = hex2rgba(c.accent, 0.04);
    ctx.strokeStyle = hex2rgba(c.accent, 0.2);
    ctx.lineWidth = 0.8;
    const rr = 6;
    ctx.beginPath();
    ctx.moveTo(codeBoxX + rr, botY); ctx.lineTo(codeBoxX + codeBoxW - rr, botY);
    ctx.arcTo(codeBoxX + codeBoxW, botY, codeBoxX + codeBoxW, botY + rr, rr);
    ctx.lineTo(codeBoxX + codeBoxW, botY + codeBoxH - rr);
    ctx.arcTo(codeBoxX + codeBoxW, botY + codeBoxH, codeBoxX + codeBoxW - rr, botY + codeBoxH, rr);
    ctx.lineTo(codeBoxX + rr, botY + codeBoxH);
    ctx.arcTo(codeBoxX, botY + codeBoxH, codeBoxX, botY + codeBoxH - rr, rr);
    ctx.lineTo(codeBoxX, botY + rr);
    ctx.arcTo(codeBoxX, botY, codeBoxX + rr, botY, rr);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();

    ctx.font = `${W * 0.005}px Cinzel, 'Playfair Display', Georgia, serif`;
    ctx.letterSpacing = "3px";
    ctx.fillStyle = hex2rgba(c.dim, 0.4);
    ctx.textAlign = "center";
    ctx.fillText("REGISTRATION CODE", CX, botY + codeBoxH * 0.30);
    ctx.letterSpacing = "0px";

    // Registration code — Cinzel gold-leaf engraved
    setShadow(8, hex2rgba(c.accent, 0.4));
    ctx.font = `${W * 0.018}px Cinzel, 'Playfair Display', Georgia, serif`;
    ctx.letterSpacing = `${W * 0.003}px`;
    ctx.fillStyle = hex2rgba(c.accent, 0.95);
    ctx.fillText(code, CX, botY + codeBoxH * 0.75);
    // highlight pass
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, botY, W, codeBoxH * 0.3);
    ctx.clip();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(code, CX, botY + codeBoxH * 0.75);
    ctx.restore();
    ctx.letterSpacing = "0px";
    clearShadow();
    botY += codeBoxH + H * 0.008;

    // Registration date — Cinzel small gold
    const regDate = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
    ctx.font = `${W * 0.008}px Cinzel, 'Playfair Display', Georgia, serif`;
    ctx.letterSpacing = "1px";
    ctx.fillStyle = hex2rgba(c.sub, 0.45);
    ctx.fillText(`REGISTERED  ${regDate.toUpperCase()}`, CX, botY);
    ctx.letterSpacing = "0px";

    /* FOOTER */
    const footY = H * 0.985;
    ctx.font = `${W * 0.006}px Cinzel, 'Playfair Display', Georgia, serif`;
    ctx.fillStyle = hex2rgba(c.dim, 0.3);
    ctx.fillText("starnomina.com  \u00B7  All rights reserved  \u00B7  \u00A9 " + new Date().getFullYear(), CX, footY);
    clearShadow();

    /* ═══ PREVIEW WATERMARK (unpaid only) ═══ */
    if (!isPaid) {
      ctx.save();
      ctx.globalAlpha = 0.10;
      ctx.font = `bold ${W * 0.12}px 'Helvetica Neue', sans-serif`;
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.translate(W / 2, H / 2);
      ctx.rotate(-0.45);
      ctx.fillText("PREVIEW", 0, 0);
      ctx.globalAlpha = 0.06;
      ctx.font = `bold ${W * 0.06}px 'Helvetica Neue', sans-serif`;
      ctx.fillText("PREVIEW", -W * 0.25, -H * 0.2);
      ctx.fillText("PREVIEW", W * 0.25, H * 0.2);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, H * 0.93, W, H * 0.04);
      ctx.globalAlpha = 0.45;
      ctx.font = `bold ${W * 0.016}px 'Helvetica Neue', sans-serif`;
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.fillText("PREVIEW \u2014 Purchase to receive your certificate", CX, H * 0.955);
      ctx.restore();
    }

  }, [design, frame, orientation, starName, secondStarName, dedicatedTo, occasion, dedicationDate, personalMessage,
      star, secondStar, registrationCode, packageType, bgImg, logoImg, isPaid, isPremiumBg, isNewPremium, cinzelLoaded, certBg]);

  useEffect(() => { render(); }, [render]);

  const c = DESIGN_COLORS[design];

  return (
    <div
      className="w-full relative group"
      style={{
        userSelect: "none",
        WebkitUserSelect: "none",
        pointerEvents: isPaid ? "auto" : "none",
      }}
      onContextMenu={(e) => { if (!isPaid) e.preventDefault(); }}
    >
      {/* Design label badge */}
      <div
        className="absolute top-3 left-3 z-10 px-3 py-1 rounded text-[10px] font-bold tracking-widest opacity-60"
        style={{ background: certBg === "royal" ? "#dbc782" : c.accent, color: "#000", pointerEvents: "auto" }}
      >
        {certBg === "royal" ? "Registre Royal" : c.label}
      </div>

      {!isPaid && (
        <div className="absolute top-3 right-3 z-10 px-3 py-1 rounded bg-red-600 text-white text-[10px] font-bold tracking-widest opacity-80" style={{ pointerEvents: "auto" }}>
          PREVIEW
        </div>
      )}

      <canvas
        ref={canvasRef}
        style={{
          width: "100%",
          height: "auto",
          transform: `scale(${scale})`,
          transformOrigin: "top center",
          borderRadius: "8px",
          display: "block",
          boxShadow: "0 8px 40px rgba(0,0,0,0.5)",
          WebkitUserDrag: "none",
        } as React.CSSProperties}
      />
    </div>
  );
}
