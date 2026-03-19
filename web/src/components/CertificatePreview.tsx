"use client";
import { useEffect, useRef, useCallback, useState } from "react";
import { raToHMS, decToDMS, constellationFullName } from "@/lib/utils";

import { type CertFrame, occasionPhrase } from "@/lib/packages";

export type CertDesign = "classic" | "supernova" | "zodiac" | "cosmic" | "romantic" | "modern";

interface StarInfo {
  ra: number; dec: number; mag: number; constellation: string | null;
  properName?: string | null; spect?: string | null; dist?: number | null; isBinary?: boolean;
}

interface Props {
  design: CertDesign;
  frame?: CertFrame;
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
  /** When true the certificate is the real paid version (no watermark, has QR) */
  isPaid?: boolean;
}

/* ── Design color accents ── */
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

const BG_IMAGE = "/media/certificate-bg.png";
const LOGO_IMAGE = "/media/logonew.png";

/* ── Frame drawing helper ── */
function drawFrame(ctx: CanvasRenderingContext2D, W: number, H: number, frame: CertFrame, accent: string) {
  if (frame === "none") return;
  ctx.save();

  const M = Math.min(W, H) * 0.025; // margin from edge

  if (frame === "elegance") {
    // Classic ornamental double border with corner flourishes
    const outer = M;
    const inner = M + 12;
    // Outer border
    ctx.strokeStyle = hex2rgba(accent, 0.7);
    ctx.lineWidth = 3;
    ctx.strokeRect(outer, outer, W - outer * 2, H - outer * 2);
    // Inner border
    ctx.strokeStyle = hex2rgba(accent, 0.4);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(inner, inner, W - inner * 2, H - inner * 2);
    // Corner ornaments
    const cSize = 40;
    const corners = [
      [outer, outer], [W - outer, outer],
      [outer, H - outer], [W - outer, H - outer],
    ];
    ctx.fillStyle = hex2rgba(accent, 0.6);
    ctx.font = `${cSize}px 'Segoe UI Symbol', serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    corners.forEach(([cx, cy]) => {
      ctx.fillText("\u2756", cx, cy); // ❖
    });
    // Mid-edge diamonds
    ctx.font = `${cSize * 0.6}px 'Segoe UI Symbol', serif`;
    ctx.fillStyle = hex2rgba(accent, 0.35);
    ctx.fillText("\u25C7", W / 2, outer);       // top
    ctx.fillText("\u25C7", W / 2, H - outer);   // bottom
    ctx.fillText("\u25C7", outer, H / 2);        // left
    ctx.fillText("\u25C7", W - outer, H / 2);   // right
  }

  if (frame === "celestial") {
    // Double-line with star decorations
    const o1 = M;
    const o2 = M + 18;
    ctx.strokeStyle = hex2rgba(accent, 0.55);
    ctx.lineWidth = 2.5;
    ctx.strokeRect(o1, o1, W - o1 * 2, H - o1 * 2);
    ctx.setLineDash([12, 6]);
    ctx.strokeStyle = hex2rgba(accent, 0.3);
    ctx.lineWidth = 1;
    ctx.strokeRect(o2, o2, W - o2 * 2, H - o2 * 2);
    ctx.setLineDash([]);
    // Stars along the border
    ctx.fillStyle = hex2rgba(accent, 0.45);
    ctx.font = `18px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const spacing = 90;
    for (let x = o1 + spacing; x < W - o1 - spacing / 2; x += spacing) {
      ctx.fillText("\u2727", x, o1);         // top ✧
      ctx.fillText("\u2727", x, H - o1);     // bottom
    }
    for (let yy = o1 + spacing; yy < H - o1 - spacing / 2; yy += spacing) {
      ctx.fillText("\u2727", o1, yy);         // left
      ctx.fillText("\u2727", W - o1, yy);     // right
    }
  }

  if (frame === "nebula") {
    // Glowing gradient edges
    const thickness = 20;
    // Top edge
    const tG = ctx.createLinearGradient(0, 0, 0, thickness + M);
    tG.addColorStop(0, hex2rgba(accent, 0.6));
    tG.addColorStop(1, "transparent");
    ctx.fillStyle = tG;
    ctx.fillRect(0, 0, W, thickness + M);
    // Bottom edge
    const bG = ctx.createLinearGradient(0, H, 0, H - thickness - M);
    bG.addColorStop(0, hex2rgba(accent, 0.6));
    bG.addColorStop(1, "transparent");
    ctx.fillStyle = bG;
    ctx.fillRect(0, H - thickness - M, W, thickness + M);
    // Left edge
    const lG = ctx.createLinearGradient(0, 0, thickness + M, 0);
    lG.addColorStop(0, hex2rgba(accent, 0.5));
    lG.addColorStop(1, "transparent");
    ctx.fillStyle = lG;
    ctx.fillRect(0, 0, thickness + M, H);
    // Right edge
    const rG = ctx.createLinearGradient(W, 0, W - thickness - M, 0);
    rG.addColorStop(0, hex2rgba(accent, 0.5));
    rG.addColorStop(1, "transparent");
    ctx.fillStyle = rG;
    ctx.fillRect(W - thickness - M, 0, thickness + M, H);
    // Inner thin line
    ctx.strokeStyle = hex2rgba(accent, 0.35);
    ctx.lineWidth = 1;
    ctx.strokeRect(M + thickness, M + thickness, W - (M + thickness) * 2, H - (M + thickness) * 2);
  }

  if (frame === "aurora") {
    // Gradient rainbow-ish aurora along edges
    const thickness = 14;
    const colors = [accent, "#60ffbb", "#60bbff", "#a080ff", accent];
    // Top bar
    const aGrad = ctx.createLinearGradient(0, 0, W, 0);
    colors.forEach((col, i) => aGrad.addColorStop(i / (colors.length - 1), hex2rgba(col, 0.5)));
    ctx.fillStyle = aGrad;
    ctx.fillRect(0, M, W, thickness);
    // Bottom bar
    ctx.fillRect(0, H - M - thickness, W, thickness);
    // Left bar
    const aGradV = ctx.createLinearGradient(0, 0, 0, H);
    colors.forEach((col, i) => aGradV.addColorStop(i / (colors.length - 1), hex2rgba(col, 0.4)));
    ctx.fillStyle = aGradV;
    ctx.fillRect(M, 0, thickness, H);
    // Right bar
    ctx.fillRect(W - M - thickness, 0, thickness, H);
    // Glow effect
    ctx.shadowColor = hex2rgba(accent, 0.3);
    ctx.shadowBlur = 20;
    ctx.strokeStyle = hex2rgba(accent, 0.2);
    ctx.lineWidth = 1;
    ctx.strokeRect(M + thickness + 4, M + thickness + 4, W - (M + thickness + 4) * 2, H - (M + thickness + 4) * 2);
  }

  if (frame === "stardust") {
    // Sparkling dots/particles around the border
    const border = M + 8;
    ctx.strokeStyle = hex2rgba(accent, 0.3);
    ctx.lineWidth = 1;
    ctx.strokeRect(border, border, W - border * 2, H - border * 2);
    // Particles along edges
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
      // Random offset
      const jitter = (Math.sin(i * 137.5) * 0.5 + 0.5) * 12 - 6;
      px += Math.sin(i * 73) * jitter;
      py += Math.cos(i * 73) * jitter;
      const size = 1 + (Math.sin(i * 31) * 0.5 + 0.5) * 3;
      const alpha = 0.2 + (Math.sin(i * 47) * 0.5 + 0.5) * 0.5;
      ctx.beginPath();
      ctx.arc(px, py, size, 0, Math.PI * 2);
      ctx.fillStyle = hex2rgba(accent, alpha);
      ctx.fill();
    }
    // Larger accent particles at corners
    const cornerPts = [
      [border + 10, border + 10], [W - border - 10, border + 10],
      [border + 10, H - border - 10], [W - border - 10, H - border - 10],
    ];
    ctx.fillStyle = hex2rgba(accent, 0.6);
    ctx.font = `24px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    cornerPts.forEach(([cx, cy]) => ctx.fillText("\u2726", cx, cy)); // ✦
  }

  ctx.restore();
}

/* ════════════════════ MAIN COMPONENT ════════════════════ */
export default function CertificatePreview({
  design = "classic", frame = "none", starName, secondStarName, dedicatedTo, occasion, dedicationDate,
  personalMessage, star, secondStar, registrationCode, packageType = "standard",
  scale = 1, isPaid = false,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [bgImg, setBgImg] = useState<HTMLImageElement | null>(null);
  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);

  /* Load background & logo images once */
  useEffect(() => {
    const bg = new Image();
    bg.crossOrigin = "anonymous";
    bg.onload = () => setBgImg(bg);
    bg.src = BG_IMAGE;

    const logo = new Image();
    logo.crossOrigin = "anonymous";
    logo.onload = () => setLogoImg(logo);
    logo.src = LOGO_IMAGE;
  }, []);

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !bgImg) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const c = DESIGN_COLORS[design];

    const CSCALE = 3;
    const W = bgImg.naturalWidth * CSCALE;
    const H = bgImg.naturalHeight * CSCALE;
    canvas.width = W;
    canvas.height = H;

    /* ═══ Draw background image ═══ */
    ctx.drawImage(bgImg, 0, 0, W, H);

    /* ═══ Dark overlay to reduce contrast & improve text readability ═══ */
    ctx.save();
    // Gradient: darker at edges, slightly less dark in center
    const darkG = ctx.createRadialGradient(W / 2, H * 0.35, W * 0.15, W / 2, H * 0.5, W * 0.8);
    darkG.addColorStop(0, "rgba(0,0,0,0.35)");
    darkG.addColorStop(0.5, "rgba(0,0,0,0.45)");
    darkG.addColorStop(1, "rgba(0,0,0,0.55)");
    ctx.fillStyle = darkG;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    /* ═══ Optional design-tinted overlay ═══ */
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

    /* ═══ Subtle vignette for extra depth ═══ */
    ctx.save();
    const vigG = ctx.createRadialGradient(W / 2, H / 2, W * 0.25, W / 2, H / 2, W * 0.75);
    vigG.addColorStop(0, "transparent");
    vigG.addColorStop(1, "rgba(0,0,0,0.3)");
    ctx.fillStyle = vigG;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    /* ═══ FRAME (drawn on top of overlays, before text) ═══ */
    drawFrame(ctx, W, H, frame, c.accent);

    /* ═══════════ TEXT HELPERS ═══════════ */
    const setShadow = (blur = 10, color = "rgba(0,0,0,0.8)") => {
      ctx.shadowColor = color;
      ctx.shadowBlur = blur;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 2;
    };
    const clearShadow = () => {
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
    };

    const headerX = W / 2;

    /* ═══════════ HEADER ═══════════ */
    let y = H * 0.06;

    setShadow(12);
    ctx.textAlign = "center";
    ctx.font = `bold ${W * 0.028}px 'Helvetica Neue', sans-serif`;
    ctx.fillStyle = hex2rgba(c.accent, 0.9);
    ctx.letterSpacing = "12px";
    ctx.fillText("C E R T I F I C A T E", headerX, y);
    ctx.letterSpacing = "0px";

    y += H * 0.028;
    ctx.font = `${W * 0.016}px 'Helvetica Neue', sans-serif`;
    ctx.fillStyle = hex2rgba(c.accent2, 0.6);
    ctx.letterSpacing = "5px";
    ctx.fillText("OF STAR REGISTRATION", headerX, y);
    ctx.letterSpacing = "0px";

    // Ornamental line
    y += H * 0.018;
    clearShadow();
    const lineW = W * 0.45;
    const lineG = ctx.createLinearGradient(headerX - lineW / 2, 0, headerX + lineW / 2, 0);
    lineG.addColorStop(0, "transparent");
    lineG.addColorStop(0.2, hex2rgba(c.accent, 0.5));
    lineG.addColorStop(0.5, hex2rgba(c.accent, 0.7));
    lineG.addColorStop(0.8, hex2rgba(c.accent, 0.5));
    lineG.addColorStop(1, "transparent");
    ctx.strokeStyle = lineG;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(headerX - lineW / 2, y);
    ctx.lineTo(headerX + lineW / 2, y);
    ctx.stroke();
    // Center diamond
    ctx.fillStyle = hex2rgba(c.accent, 0.6);
    ctx.beginPath();
    ctx.moveTo(headerX, y - 4); ctx.lineTo(headerX + 4, y);
    ctx.lineTo(headerX, y + 4); ctx.lineTo(headerX - 4, y);
    ctx.closePath(); ctx.fill();

    /* ═══════════ BRAND ═══════════ */
    y += H * 0.035;
    setShadow(14);
    ctx.font = `bold ${W * 0.032}px Georgia, 'Playfair Display', serif`;
    ctx.fillStyle = c.accent;
    ctx.textAlign = "center";
    ctx.fillText("★ StarNomina ★", headerX, y);

    y += H * 0.018;
    ctx.font = `${W * 0.011}px 'Helvetica Neue', sans-serif`;
    ctx.fillStyle = hex2rgba(c.sub, 0.65);
    ctx.letterSpacing = "4px";
    setShadow(8);
    ctx.fillText("INTERNATIONAL STAR REGISTRY", headerX, y);
    ctx.letterSpacing = "0px";

    /* ═══════════ STAR NAME ═══════════ */
    y += H * 0.06;
    const isBinaryPreview = packageType === "binary" && secondStarName;

    if (isBinaryPreview) {
      // Binary: show both star names with "&"
      const name1 = starName?.trim() || "Star One";
      const name2 = secondStarName?.trim() || "Star Two";
      const combinedLen = name1.length + name2.length;
      let fontSize = W * 0.048;
      if (combinedLen > 20) fontSize = W * 0.042;
      if (combinedLen > 30) fontSize = W * 0.034;

      setShadow(24, hex2rgba(c.accent, 0.6));
      ctx.font = `bold ${fontSize}px Georgia, 'Playfair Display', serif`;
      ctx.fillStyle = c.accent;
      ctx.fillText(name1, headerX, y);
      y += fontSize * 0.85;

      // "&" connector
      ctx.font = `italic ${W * 0.025}px Georgia, serif`;
      ctx.fillStyle = hex2rgba(c.accent, 0.6);
      ctx.fillText("&", headerX, y);
      y += W * 0.032;

      ctx.font = `bold ${fontSize}px Georgia, 'Playfair Display', serif`;
      ctx.fillStyle = c.accent;
      ctx.fillText(name2, headerX, y);

      // Underline
      clearShadow();
      const maxNameW = Math.max(ctx.measureText(name1).width, ctx.measureText(name2).width);
      const lineW = Math.min(maxNameW * 1.2, W * 0.7);
      y += fontSize * 0.15;
      ctx.strokeStyle = hex2rgba(c.accent, 0.55);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(headerX - lineW / 2, y);
      ctx.lineTo(headerX + lineW / 2, y);
      ctx.stroke();

      // Binary badge
      y += H * 0.018;
      ctx.font = `bold ${W * 0.012}px 'Helvetica Neue', sans-serif`;
      ctx.fillStyle = hex2rgba(c.accent, 0.55);
      ctx.letterSpacing = "3px";
      ctx.fillText("BINARY STAR SYSTEM", headerX, y);
      ctx.letterSpacing = "0px";
    } else {
      const name = starName?.trim() || "Your Star Name";
      let fontSize = W * 0.065;
      if (name.length > 12) fontSize = W * 0.055;
      if (name.length > 20) fontSize = W * 0.042;
      if (name.length > 30) fontSize = W * 0.032;

      setShadow(24, hex2rgba(c.accent, 0.6));
      ctx.font = `bold ${fontSize}px Georgia, 'Playfair Display', serif`;
      ctx.fillStyle = c.accent;
      ctx.fillText(name, headerX, y);

      // Underline
      clearShadow();
      const nameW = Math.min(ctx.measureText(name).width, W * 0.7);
      ctx.strokeStyle = hex2rgba(c.accent, 0.55);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(headerX - nameW / 2, y + fontSize * 0.12);
      ctx.lineTo(headerX + nameW / 2, y + fontSize * 0.12);
      ctx.stroke();
      ctx.strokeStyle = hex2rgba(c.accent, 0.25);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(headerX - nameW / 2, y + fontSize * 0.12 + 5);
      ctx.lineTo(headerX + nameW / 2, y + fontSize * 0.12 + 5);
      ctx.stroke();
    }

    /* ═══════════ Dedicated to ═══════════ */
    if (dedicatedTo) {
      y += H * 0.04;
      setShadow(8);
      ctx.font = `italic ${W * 0.022}px Georgia, serif`;
      ctx.fillStyle = hex2rgba(c.text, 0.85);
      ctx.fillText(`Dedicated to ${dedicatedTo}`, headerX, y);
    }

    /* ═══════════ Certification text ═══════════ */
    y += H * 0.05;
    setShadow(8);
    ctx.font = `italic ${W * 0.018}px Georgia, 'Palatino Linotype', serif`;
    ctx.fillStyle = hex2rgba(c.text, 0.7);
    ctx.fillText("This is to certify that the star designated in the", headerX, y);
    y += H * 0.022;
    ctx.fillText("International Star Registry is hereby named as above.", headerX, y);

    /* ═══════════ STELLAR COORDINATES — futuristic panel ═══════════ */
    y += H * 0.04;

    interface CoordRow { icon: string; label: string; value: string }
    const coordRows: CoordRow[] = star ? [
      { icon: "⊕", label: "RIGHT ASCENSION", value: raToHMS(star.ra) },
      { icon: "◎", label: "DECLINATION", value: decToDMS(star.dec) },
      { icon: "✦", label: "MAGNITUDE", value: star.mag.toFixed(2) },
      ...(star.dist ? [{ icon: "⬡", label: "DISTANCE", value: `${(star.dist * 3.26).toFixed(1)} ly` }] : []),
      ...(star.spect ? [{ icon: "◈", label: "SPECTRAL TYPE", value: star.spect }] : []),
      ...(star.constellation ? [{ icon: "⟡", label: "CONSTELLATION", value: constellationFullName(star.constellation) }] : []),
    ] : [
      { icon: "⊕", label: "RIGHT ASCENSION", value: "— h  — m  — s" },
      { icon: "◎", label: "DECLINATION", value: "— °  — ′  — ″" },
      { icon: "✦", label: "MAGNITUDE", value: "—" },
    ];

    /* ── Panel background (glass-like dark card) ── */
    const panelW = W * 0.7;
    const rowH = H * 0.035;
    const panelPadTop = H * 0.045;
    const panelPadBot = H * 0.02;
    const panelH = panelPadTop + coordRows.length * rowH + panelPadBot;
    const panelX = headerX - panelW / 2;
    const panelY = y;

    clearShadow();

    // Outer glow
    ctx.save();
    ctx.shadowColor = hex2rgba(c.accent, 0.3);
    ctx.shadowBlur = 30;
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    const borderR = 16;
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
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Accent border (left edge glow bar)
    ctx.save();
    const borderGrad = ctx.createLinearGradient(panelX, panelY, panelX, panelY + panelH);
    borderGrad.addColorStop(0, hex2rgba(c.accent, 0));
    borderGrad.addColorStop(0.2, hex2rgba(c.accent, 0.7));
    borderGrad.addColorStop(0.8, hex2rgba(c.accent, 0.7));
    borderGrad.addColorStop(1, hex2rgba(c.accent, 0));
    ctx.fillStyle = borderGrad;
    ctx.fillRect(panelX, panelY + 6, 3, panelH - 12);
    // Right edge
    ctx.fillRect(panelX + panelW - 3, panelY + 6, 3, panelH - 12);
    ctx.restore();

    // Panel title
    let coordY = panelY + panelPadTop * 0.65;
    setShadow(14, hex2rgba(c.accent, 0.5));
    ctx.textAlign = "center";
    ctx.font = `bold ${W * 0.018}px 'Helvetica Neue', sans-serif`;
    ctx.fillStyle = c.accent;
    ctx.letterSpacing = "6px";
    ctx.fillText("◈  STELLAR  COORDINATES  ◈", headerX, coordY);
    ctx.letterSpacing = "0px";
    clearShadow();

    // Thin separator line under title
    coordY += H * 0.012;
    const sepW = panelW * 0.75;
    const sepG = ctx.createLinearGradient(headerX - sepW / 2, 0, headerX + sepW / 2, 0);
    sepG.addColorStop(0, "transparent");
    sepG.addColorStop(0.15, hex2rgba(c.accent, 0.5));
    sepG.addColorStop(0.5, hex2rgba(c.accent, 0.8));
    sepG.addColorStop(0.85, hex2rgba(c.accent, 0.5));
    sepG.addColorStop(1, "transparent");
    ctx.strokeStyle = sepG;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(headerX - sepW / 2, coordY);
    ctx.lineTo(headerX + sepW / 2, coordY);
    ctx.stroke();

    coordY += H * 0.018;

    /* ── Draw each coordinate row ── */
    const iconX = panelX + W * 0.06;
    const cLabelX = panelX + W * 0.10;
    const cValueX = panelX + panelW - W * 0.06;

    for (const row of coordRows) {
      // Icon glow
      ctx.save();
      ctx.shadowColor = hex2rgba(c.accent, 0.6);
      ctx.shadowBlur = 12;
      ctx.textAlign = "center";
      ctx.font = `${W * 0.022}px 'Segoe UI Symbol', sans-serif`;
      ctx.fillStyle = c.accent;
      ctx.fillText(row.icon, iconX, coordY + 2);
      ctx.restore();

      // Label
      setShadow(4);
      ctx.textAlign = "left";
      ctx.font = `bold ${W * 0.013}px 'Helvetica Neue', sans-serif`;
      ctx.fillStyle = hex2rgba(c.sub, 0.8);
      ctx.letterSpacing = "2px";
      ctx.fillText(row.label, cLabelX, coordY);
      ctx.letterSpacing = "0px";

      // Value — big, bright, monospaced
      ctx.textAlign = "right";
      ctx.font = `bold ${W * 0.019}px 'Courier New', monospace`;
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = hex2rgba(c.accent, 0.4);
      ctx.shadowBlur = 8;
      ctx.fillText(row.value, cValueX, coordY);
      clearShadow();

      coordY += rowH;
    }

    y = panelY + panelH + H * 0.02;

    /* ═══════════ DIVIDER ═══════════ */
    clearShadow();
    ctx.textAlign = "center";
    const divW = W * 0.5;
    const divG = ctx.createLinearGradient(headerX - divW / 2, 0, headerX + divW / 2, 0);
    divG.addColorStop(0, "transparent");
    divG.addColorStop(0.3, hex2rgba(c.accent, 0.35));
    divG.addColorStop(0.5, hex2rgba(c.accent, 0.55));
    divG.addColorStop(0.7, hex2rgba(c.accent, 0.35));
    divG.addColorStop(1, "transparent");
    ctx.strokeStyle = divG;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(headerX - divW / 2, y);
    ctx.lineTo(headerX + divW / 2, y);
    ctx.stroke();

    /* ═══════════ PERSONAL MESSAGE ═══════════ */
    y += H * 0.03;
    setShadow(8);

    const msg = personalMessage?.trim();
    if (msg) {
      ctx.font = `italic ${W * 0.018}px Georgia, 'Palatino Linotype', serif`;
      ctx.fillStyle = hex2rgba(c.text, 0.85);
      const msgLines = wrapText(ctx, `"${msg}"`, W * 0.65);
      for (let i = 0; i < Math.min(msgLines.length, 4); i++) {
        ctx.fillText(msgLines[i], headerX, y);
        y += H * 0.025;
      }
    } else {
      ctx.font = `italic ${W * 0.016}px Georgia, serif`;
      ctx.fillStyle = hex2rgba(c.dim, 0.4);
      ctx.fillText("Your personal message will appear here…", headerX, y);
      y += H * 0.025;
    }

    /* ═══════════ OCCASION — personalized phrase ═══════════ */
    if (occasion) {
      y += H * 0.015;
      const phrase = occasionPhrase(occasion, dedicatedTo);
      ctx.font = `italic ${W * 0.015}px Georgia, serif`;
      ctx.fillStyle = hex2rgba(c.accent, 0.7);

      // Word-wrap the phrase
      const phraseLines = wrapText(ctx, phrase, W * 0.7);
      for (let i = 0; i < phraseLines.length; i++) {
        ctx.fillText(phraseLines[i], headerX, y);
        y += H * 0.024;
      }
    }

    /* ═══════════ DATE — prominent display ═══════════ */
    if (dedicationDate) {
      y += H * 0.008;
      const d = new Date(dedicationDate);
      if (!isNaN(d.getTime())) {
        const dateStr = d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
        ctx.font = `bold ${W * 0.017}px 'Helvetica Neue', sans-serif`;
        ctx.fillStyle = hex2rgba(c.sub, 0.85);
        ctx.fillText(dateStr, headerX, y);
        y += H * 0.015;
        // Decorative divider under date
        ctx.strokeStyle = hex2rgba(c.accent, 0.2);
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(headerX - W * 0.12, y);
        ctx.lineTo(headerX + W * 0.12, y);
        ctx.stroke();
      }
    }

    /* ═══════════ Binary / Catalog ═══════════ */
    if (star?.isBinary) {
      y += H * 0.025;
      ctx.font = `bold ${W * 0.013}px 'Helvetica Neue', sans-serif`;
      ctx.fillStyle = c.accent;
      ctx.fillText("◈ BINARY STAR SYSTEM", headerX, y);
    }

    if (star?.properName) {
      y += H * 0.022;
      ctx.font = `italic ${W * 0.014}px Georgia, serif`;
      ctx.fillStyle = hex2rgba(c.sub, 0.6);
      ctx.fillText(`Catalog name: "${star.properName}"`, headerX, y);
    }

    /* ═══════════ BOTTOM SECTION ═══════════ */
    let botY = H * 0.80;

    /* Package type */
    /* (logo is drawn at the very end, bottom-left, for full clarity) */

    setShadow(6);
    const pkgName = packageType === "binary" ? "Binary Star Certificate" :
      packageType === "constellation" ? "Constellation Star Certificate" : "Standard Star Certificate";

    ctx.font = `bold ${W * 0.01}px 'Helvetica Neue', sans-serif`;
    ctx.letterSpacing = "3px";
    ctx.fillStyle = hex2rgba(c.dim, 0.55);
    ctx.textAlign = "center";
    ctx.fillText(pkgName.toUpperCase(), headerX, botY);
    ctx.letterSpacing = "0px";

    /* Registration Code — prominent box */
    botY += H * 0.015;
    const code = registrationCode ?? "SR-" + new Date().getFullYear() + "-XXXXXX";
    const codeBoxW = W * 0.42;
    const codeBoxH = H * 0.045;
    const codeBoxX = headerX - codeBoxW / 2;
    ctx.save();
    ctx.fillStyle = hex2rgba(c.accent, 0.06);
    ctx.strokeStyle = hex2rgba(c.accent, 0.25);
    ctx.lineWidth = 1;
    const r = 6;
    ctx.beginPath();
    ctx.moveTo(codeBoxX + r, botY);
    ctx.lineTo(codeBoxX + codeBoxW - r, botY);
    ctx.arcTo(codeBoxX + codeBoxW, botY, codeBoxX + codeBoxW, botY + r, r);
    ctx.lineTo(codeBoxX + codeBoxW, botY + codeBoxH - r);
    ctx.arcTo(codeBoxX + codeBoxW, botY + codeBoxH, codeBoxX + codeBoxW - r, botY + codeBoxH, r);
    ctx.lineTo(codeBoxX + r, botY + codeBoxH);
    ctx.arcTo(codeBoxX, botY + codeBoxH, codeBoxX, botY + codeBoxH - r, r);
    ctx.lineTo(codeBoxX, botY + r);
    ctx.arcTo(codeBoxX, botY, codeBoxX + r, botY, r);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Label above code
    ctx.font = `bold ${W * 0.008}px 'Helvetica Neue', sans-serif`;
    ctx.letterSpacing = "3px";
    ctx.fillStyle = hex2rgba(c.dim, 0.5);
    ctx.fillText("REGISTRATION CODE", headerX, botY + codeBoxH * 0.28);
    ctx.letterSpacing = "0px";

    // Code value
    ctx.font = `bold ${W * 0.024}px 'Courier New', monospace`;
    ctx.fillStyle = hex2rgba(c.accent, 1);
    ctx.fillText(code, headerX, botY + codeBoxH * 0.75);
    botY += codeBoxH + H * 0.012;

    // Registration date
    const regDate = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
    ctx.font = `${W * 0.013}px 'Helvetica Neue', sans-serif`;
    ctx.fillStyle = hex2rgba(c.sub, 0.65);
    ctx.fillText(`Registered on ${regDate}`, headerX, botY);

    /* ═══════════ LOGO (bottom-center seal) ═══════════ */
    if (logoImg) {
      ctx.save();
      ctx.globalAlpha = 0.9;
      const sealH = H * 0.09;
      const sealAR = logoImg.naturalWidth / logoImg.naturalHeight;
      const sealW = sealH * sealAR;
      const sealX = headerX - sealW / 2;
      const sealY = H * 0.885;
      ctx.drawImage(logoImg, sealX, sealY, sealW, sealH);
      ctx.restore();
    }

    // Signature line
    botY += H * 0.02;
    clearShadow();
    const sigW = W * 0.25;
    ctx.strokeStyle = hex2rgba(c.accent, 0.3);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(headerX - sigW / 2, botY);
    ctx.lineTo(headerX + sigW / 2, botY);
    ctx.stroke();

    botY += H * 0.012;
    setShadow(4);
    ctx.font = `italic ${W * 0.01}px Georgia, serif`;
    ctx.fillStyle = hex2rgba(c.dim, 0.5);
    ctx.fillText("Authorized by the StarNomina Registry", headerX, botY);

    /* ═══════════ FOOTER ═══════════ */
    const footY = H * 0.985;
    ctx.font = `${W * 0.007}px 'Helvetica Neue', sans-serif`;
    ctx.fillStyle = hex2rgba(c.dim, 0.35);
    ctx.fillText("StarNomina.com  ·  All rights reserved  ·  © " + new Date().getFullYear(), headerX, footY);
    clearShadow();

    /* (Logo is drawn next to brand name above) */

    /* ═══════════ PREVIEW WATERMARK (unpaid only) ═══════════ */
    if (!isPaid) {
      ctx.save();
      // Large diagonal "PREVIEW" watermarks
      ctx.globalAlpha = 0.12;
      ctx.font = `bold ${W * 0.12}px 'Helvetica Neue', sans-serif`;
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      // Center watermark
      ctx.translate(W / 2, H / 2);
      ctx.rotate(-0.45);
      ctx.fillText("PREVIEW", 0, 0);

      // Additional smaller watermarks
      ctx.globalAlpha = 0.07;
      ctx.font = `bold ${W * 0.06}px 'Helvetica Neue', sans-serif`;
      ctx.fillText("PREVIEW", -W * 0.25, -H * 0.2);
      ctx.fillText("PREVIEW", W * 0.25, H * 0.2);

      ctx.restore();

      // Bottom "PREVIEW" bar
      ctx.save();
      ctx.globalAlpha = 0.15;
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, H * 0.93, W, H * 0.04);
      ctx.globalAlpha = 0.5;
      ctx.font = `bold ${W * 0.018}px 'Helvetica Neue', sans-serif`;
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.fillText("PREVIEW — Purchase to receive your official certificate via email", headerX, H * 0.955);
      ctx.restore();
    }

  }, [design, frame, starName, secondStarName, dedicatedTo, occasion, dedicationDate, personalMessage,
      star, secondStar, registrationCode, packageType, bgImg, logoImg, isPaid]);

  useEffect(() => {
    render();
  }, [render]);

  const c = DESIGN_COLORS[design];

  return (
    <div
      className="w-full relative group"
      style={{
        // Anti-screenshot & anti-save protections
        userSelect: "none",
        WebkitUserSelect: "none",
        pointerEvents: isPaid ? "auto" : "none",
      }}
      onContextMenu={(e) => {
        if (!isPaid) e.preventDefault();
      }}
    >
      {/* Design label badge */}
      <div
        className="absolute top-3 left-3 z-10 px-3 py-1 rounded text-[10px] font-bold tracking-widest opacity-60"
        style={{ background: c.accent, color: "#000", pointerEvents: "auto" }}
      >
        {c.label}
      </div>

      {/* PREVIEW badge for unpaid */}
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
          // Prevent dragging the canvas to save
          WebkitUserDrag: "none",
        } as React.CSSProperties}
      />
    </div>
  );
}
