import PDFDocument from "pdfkit";
import path from "path";
import fs from "fs";
import type { Registration, Star } from "@prisma/client";
import { occasionPhrase, getCertBgSrc, ROYAL_INTRO_LINES } from "@/lib/packages";
import { prisma } from "@/lib/prisma";
import {
  resolveStarMapModel, GOLD as GOLD_HEX, GOLD_LIGHT, GOLD_DEEP, SEAL_TOP, SEAL_BOTTOM,
  buildSkyChart, panelRows, cornerLines, lookupUrl, qrMatrix, wrapLines, fmtDateFr, type PosterData,
} from "@/lib/starmap-poster";

type RegistrationWithStar = Registration & { star: Star; secondStar?: Star | null };

type CertDesign = "classic" | "supernova" | "zodiac" | "cosmic" | "romantic" | "modern";

const DESIGN_COLORS: Record<CertDesign, { accent: string; accent2: string; text: string; sub: string; dim: string }> = {
  classic:   { accent: "#dbb961", accent2: "#fff0c0", text: "#ffffff", sub: "#c8b888", dim: "#887850" },
  supernova: { accent: "#ffa830", accent2: "#ffd070", text: "#fff0e0", sub: "#d8a040", dim: "#906020" },
  zodiac:    { accent: "#a0a0ff", accent2: "#d0d0ff", text: "#e0e0ff", sub: "#8888cc", dim: "#5050a0" },
  cosmic:    { accent: "#60bbff", accent2: "#a0ddff", text: "#e0f0ff", sub: "#6090cc", dim: "#305080" },
  romantic:  { accent: "#ff80a8", accent2: "#ffb0cc", text: "#ffe8f0", sub: "#cc6088", dim: "#904060" },
  modern:    { accent: "#e0e0e0", accent2: "#ffffff", text: "#f0f0f0", sub: "#a0a0a0", dim: "#666666" },
};

function getDesignColors(design?: string) {
  return DESIGN_COLORS[(design ?? "classic") as CertDesign] ?? DESIGN_COLORS.classic;
}

/** Resolve a public/ asset to an absolute path */
function publicPath(rel: string): string {
  return path.join(process.cwd(), "public", rel);
}

/** Convert RA (hours decimal) to HH h MM m SS.s s */
function raToHMS(ra: number): string {
  const h = Math.floor(ra);
  const m = Math.floor((ra - h) * 60);
  const s = ((ra - h) * 3600 - m * 60).toFixed(1);
  return `${h}h ${String(m).padStart(2, "0")}m ${s}s`;
}

/** Convert Dec (degrees decimal) to ±DD° MM′ SS″ */
function decToDMS(dec: number): string {
  const sign = dec >= 0 ? "+" : "-";
  const a = Math.abs(dec);
  const d = Math.floor(a);
  const m = Math.floor((a - d) * 60);
  const s = ((a - d) * 3600 - m * 60).toFixed(0);
  return `${sign}${d}° ${String(m).padStart(2, "0")}′ ${String(s).padStart(2, "0")}″`;
}

/** Constellation abbreviation → full name */
function constellationFullName(abbr: string | null): string {
  if (!abbr) return "—";
  const map: Record<string, string> = {
    And:"Andromeda",Ant:"Antlia",Aps:"Apus",Aqr:"Aquarius",Aql:"Aquila",Ara:"Ara",Ari:"Aries",Aur:"Auriga",
    Boo:"Bootes",Cae:"Caelum",Cam:"Camelopardalis",Cnc:"Cancer",CVn:"Canes Venatici",CMa:"Canis Major",
    CMi:"Canis Minor",Cap:"Capricornus",Car:"Carina",Cas:"Cassiopeia",Cen:"Centaurus",Cep:"Cepheus",
    Cet:"Cetus",Cha:"Chamaeleon",Cir:"Circinus",Col:"Columba",Com:"Coma Berenices",CrA:"Corona Australis",
    CrB:"Corona Borealis",Crv:"Corvus",Crt:"Crater",Cru:"Crux",Cyg:"Cygnus",Del:"Delphinus",Dor:"Dorado",
    Dra:"Draco",Equ:"Equuleus",Eri:"Eridanus",For:"Fornax",Gem:"Gemini",Gru:"Grus",Her:"Hercules",
    Hor:"Horologium",Hya:"Hydra",Hyi:"Hydrus",Ind:"Indus",Lac:"Lacerta",Leo:"Leo",LMi:"Leo Minor",
    Lep:"Lepus",Lib:"Libra",Lup:"Lupus",Lyn:"Lynx",Lyr:"Lyra",Men:"Mensa",Mic:"Microscopium",
    Mon:"Monoceros",Mus:"Musca",Nor:"Norma",Oct:"Octans",Oph:"Ophiuchus",Ori:"Orion",Pav:"Pavo",
    Peg:"Pegasus",Per:"Perseus",Phe:"Phoenix",Pic:"Pictor",Psc:"Pisces",PsA:"Piscis Austrinus",
    Pup:"Puppis",Pyx:"Pyxis",Ret:"Reticulum",Sge:"Sagitta",Sgr:"Sagittarius",Sco:"Scorpius",
    Scl:"Sculptor",Sct:"Scutum",Ser:"Serpens",Sex:"Sextans",Tau:"Taurus",Tel:"Telescopium",
    Tri:"Triangulum",TrA:"Triangulum Australe",Tuc:"Tucana",UMa:"Ursa Major",UMi:"Ursa Minor",
    Vel:"Vela",Vir:"Virgo",Vol:"Volans",Vul:"Vulpecula",
  };
  return map[abbr] || abbr;
}

/** Detect if text contains Arabic / Arabic Extended characters */
function hasArabic(text: string): boolean {
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text);
}

/** Detect if text has characters outside WinAnsi (Latin-1) — symbols, emoji, etc. */
function hasNonLatin(text: string): boolean {
  // eslint-disable-next-line no-control-regex
  return /[^\x00-\xFF]/.test(text);
}

/**
 * Reorder Arabic text for correct RTL display in PDFKit.
 * PDFKit lays out glyphs left-to-right; for Arabic we reverse word order
 * per line so the visual result reads correctly right-to-left.
 */
function bidiReverse(text: string): string {
  if (!hasArabic(text)) return text;
  return text.split("\n").map(line => {
    if (!hasArabic(line)) return line;
    // Split into tokens (words + whitespace), reverse, rejoin
    return line.split(/(\s+)/).reverse().join("");
  }).join("\n");
}

/** Amiri font file paths */
const AMIRI_REGULAR    = publicPath("fonts/Amiri-Regular.ttf");
const AMIRI_BOLD       = publicPath("fonts/Amiri-Bold.ttf");
const AMIRI_ITALIC     = publicPath("fonts/Amiri-Italic.ttf");
const AMIRI_BOLD_ITALIC = publicPath("fonts/Amiri-BoldItalic.ttf");

/** Register Amiri Arabic fonts with a PDFDocument instance */
function registerAmiriFonts(doc: PDFKit.PDFDocument) {
  doc.registerFont("Amiri",           AMIRI_REGULAR);
  doc.registerFont("Amiri-Bold",      AMIRI_BOLD);
  doc.registerFont("Amiri-Italic",    AMIRI_ITALIC);
  doc.registerFont("Amiri-BoldItalic", AMIRI_BOLD_ITALIC);
}

/** Cinzel font path */
const CINZEL_PATH = publicPath("fonts/Cinzel-Variable.ttf");

/** Register Cinzel font if available */
function registerCinzel(doc: PDFKit.PDFDocument) {
  if (fs.existsSync(CINZEL_PATH)) {
    doc.registerFont("Cinzel", CINZEL_PATH);
  }
}

/** Pick Cinzel for Latin text, Amiri-Bold for Arabic */
function pickCinzel(text: string): string {
  if (hasArabic(text) || hasNonLatin(text)) return "Amiri-Bold";
  return fs.existsSync(CINZEL_PATH) ? "Cinzel" : "Times-Bold";
}

/**
 * Draw gold-leaf metallic text (Cinzel uppercase, wide tracking, outer glow).
 * Simulates feuille d'or printing — works on any dark background.
 */
function drawGoldLeafText(
  doc: PDFKit.PDFDocument,
  text: string,
  x: number,
  y: number,
  fontSize: number,
  W: number,
  opts?: { characterSpacing?: number; width?: number; baseColor?: string; glowColor?: string; highlightColor?: string },
) {
  const upper = text.toUpperCase();
  const displayText = hasArabic(text) ? bidiReverse(upper) : upper;
  const fontName = pickCinzel(text);
  const charSpacing = opts?.characterSpacing ?? fontSize * 0.35;
  const textW = opts?.width ?? W;
  const baseColor = opts?.baseColor ?? "#CFAE5D";
  const glowColor = opts?.glowColor ?? "#E2C97E";
  const highlightColor = opts?.highlightColor ?? "#F5E6A8";

  // Outer glow: multiple semi-transparent layers offset slightly
  const glowLayers = [
    { dy: -0.8, alpha: 0.08, color: baseColor },
    { dy:  0.8, alpha: 0.08, color: baseColor },
    { dy:  0,   alpha: 0.12, color: glowColor },
  ];
  for (const g of glowLayers) {
    doc.save();
    doc.font(fontName).fontSize(fontSize)
      .fillColor(g.color, g.alpha)
      .text(displayText, x, y + g.dy, { align: "center", width: textW, characterSpacing: charSpacing });
    doc.restore();
  }

  // Base: main color
  doc.save();
  doc.font(fontName).fontSize(fontSize)
    .fillColor(baseColor, 1)
    .text(displayText, x, y, { align: "center", width: textW, characterSpacing: charSpacing });
  doc.restore();

  // Highlight pass: lighter color clipped to top half
  doc.save();
  doc.rect(x, y, textW, fontSize * 0.45).clip();
  doc.font(fontName).fontSize(fontSize)
    .fillColor(highlightColor, 0.55)
    .text(displayText, x, y, { align: "center", width: textW, characterSpacing: charSpacing });
  doc.restore();
}

/**
 * Draw premium platinum/white engraved text (matches preview's drawWhiteRoyalText).
 * Polished metal look with cool blue tint, subtle emboss.
 */
function drawWhiteRoyalText(
  doc: PDFKit.PDFDocument,
  text: string,
  x: number,
  y: number,
  fontSize: number,
  W: number,
  opts?: { characterSpacing?: number; width?: number },
) {
  const upper = text.toUpperCase();
  const displayText = hasArabic(text) ? bidiReverse(upper) : upper;
  const fontName = pickCinzel(text);
  const charSpacing = opts?.characterSpacing ?? fontSize * 0.35;
  const textW = opts?.width ?? W;

  // Outer glow layers — cool platinum luminosity
  const glowLayers = [
    { dy: -0.8, alpha: 0.06, color: "#A0B0C8" },
    { dy:  0.8, alpha: 0.06, color: "#A0B0C8" },
    { dy:  0,   alpha: 0.10, color: "#B8C8E0" },
    { dy:  0,   alpha: 0.14, color: "#D0DCF0" },
  ];
  for (const g of glowLayers) {
    doc.save();
    doc.font(fontName).fontSize(fontSize)
      .fillColor(g.color, g.alpha)
      .text(displayText, x, y + g.dy, { align: "center", width: textW, characterSpacing: charSpacing });
    doc.restore();
  }

  // Main text: bright platinum white
  doc.save();
  doc.font(fontName).fontSize(fontSize)
    .fillColor("#F4F6FC", 1)
    .text(displayText, x, y, { align: "center", width: textW, characterSpacing: charSpacing });
  doc.restore();

  // Top highlight: brighter platinum clipped to top half
  doc.save();
  doc.rect(x, y, textW, fontSize * 0.38).clip();
  doc.font(fontName).fontSize(fontSize)
    .fillColor("#FFFFFF", 0.45)
    .text(displayText, x, y, { align: "center", width: textW, characterSpacing: charSpacing });
  doc.restore();
}

/**
 * Pick the right font based on whether text contains Arabic.
 * Maps each Latin built-in font to its Amiri counterpart.
 */
function pickFont(text: string, latinFont: string): string {
  if (!hasArabic(text) && !hasNonLatin(text)) return latinFont;
  // Amiri is a full Unicode font — use it for Arabic, symbols, emoji, etc.
  switch (latinFont) {
    case "Times-Bold":
    case "Helvetica-Bold":
    case "Courier-Bold":
      return "Amiri-Bold";
    case "Times-Italic":
      return "Amiri-Italic";
    case "Times-BoldItalic":
      return "Amiri-BoldItalic";
    case "Times-Roman":
    case "Helvetica":
    case "Courier":
      return "Amiri";
    default:
      return "Amiri";
  }
}

type FrameType = "none" | "elegance" | "celestial" | "nebula" | "aurora" | "stardust";


/** Draw a decorative frame on the PDF */
function drawPdfFrame(doc: PDFKit.PDFDocument, W: number, H: number, frame: FrameType, accent: string) {
  if (frame === "none") return;
  const M = Math.min(W, H) * 0.025;

  if (frame === "elegance") {
    const outer = M;
    const inner = M + 8;
    doc.save().rect(outer, outer, W - outer * 2, H - outer * 2)
      .lineWidth(2).strokeOpacity(0.7).strokeColor(accent).stroke().restore();
    doc.save().rect(inner, inner, W - inner * 2, H - inner * 2)
      .lineWidth(1).strokeOpacity(0.4).strokeColor(accent).stroke().restore();
    const corners = [[outer, outer], [W - outer, outer], [outer, H - outer], [W - outer, H - outer]];
    for (const [cx, cy] of corners) {
      doc.save().moveTo(cx, cy - 6).lineTo(cx + 6, cy).lineTo(cx, cy + 6).lineTo(cx - 6, cy)
        .closePath().fillOpacity(0.6).fillColor(accent).fill().restore();
    }
    const mids = [[W / 2, outer], [W / 2, H - outer], [outer, H / 2], [W - outer, H / 2]];
    for (const [cx, cy] of mids) {
      doc.save().moveTo(cx, cy - 4).lineTo(cx + 4, cy).lineTo(cx, cy + 4).lineTo(cx - 4, cy)
        .closePath().fillOpacity(0.35).fillColor(accent).fill().restore();
    }
  }

  if (frame === "celestial") {
    const o1 = M;
    const o2 = M + 12;
    doc.save().rect(o1, o1, W - o1 * 2, H - o1 * 2)
      .lineWidth(2).strokeOpacity(0.55).strokeColor(accent).stroke().restore();
    doc.save().rect(o2, o2, W - o2 * 2, H - o2 * 2)
      .dash(8, { space: 4 }).lineWidth(0.8).strokeOpacity(0.3).strokeColor(accent).stroke().undash().restore();
    const spacing = 60;
    for (let x = o1 + spacing; x < W - o1; x += spacing) {
      doc.save().circle(x, o1, 1.5).fillOpacity(0.4).fillColor(accent).fill().restore();
      doc.save().circle(x, H - o1, 1.5).fillOpacity(0.4).fillColor(accent).fill().restore();
    }
    for (let yy = o1 + spacing; yy < H - o1; yy += spacing) {
      doc.save().circle(o1, yy, 1.5).fillOpacity(0.4).fillColor(accent).fill().restore();
      doc.save().circle(W - o1, yy, 1.5).fillOpacity(0.4).fillColor(accent).fill().restore();
    }
  }

  if (frame === "nebula") {
    const thickness = 14;
    const grad1 = doc.linearGradient(0, 0, 0, thickness + M);
    grad1.stop(0, accent, 0.5).stop(1, accent, 0);
    doc.save().rect(0, 0, W, thickness + M).fill(grad1).restore();
    const grad2 = doc.linearGradient(0, H - thickness - M, 0, H);
    grad2.stop(0, accent, 0).stop(1, accent, 0.5);
    doc.save().rect(0, H - thickness - M, W, thickness + M).fill(grad2).restore();
    const grad3 = doc.linearGradient(0, 0, thickness + M, 0);
    grad3.stop(0, accent, 0.4).stop(1, accent, 0);
    doc.save().rect(0, 0, thickness + M, H).fill(grad3).restore();
    const grad4 = doc.linearGradient(W - thickness - M, 0, W, 0);
    grad4.stop(0, accent, 0).stop(1, accent, 0.4);
    doc.save().rect(W - thickness - M, 0, thickness + M, H).fill(grad4).restore();
    doc.save().rect(M + thickness, M + thickness, W - (M + thickness) * 2, H - (M + thickness) * 2)
      .lineWidth(0.5).strokeOpacity(0.35).strokeColor(accent).stroke().restore();
  }

  if (frame === "aurora") {
    const thickness = 10;
    const grad1 = doc.linearGradient(0, 0, W, 0);
    grad1.stop(0, accent, 0.4).stop(0.25, "#60ffbb", 0.4).stop(0.5, "#60bbff", 0.4).stop(0.75, "#a080ff", 0.4).stop(1, accent, 0.4);
    doc.save().rect(0, M, W, thickness).fill(grad1).restore();
    doc.save().rect(0, H - M - thickness, W, thickness).fill(grad1).restore();
    const grad2 = doc.linearGradient(0, 0, 0, H);
    grad2.stop(0, accent, 0.3).stop(0.25, "#60ffbb", 0.3).stop(0.5, "#60bbff", 0.3).stop(0.75, "#a080ff", 0.3).stop(1, accent, 0.3);
    doc.save().rect(M, 0, thickness, H).fill(grad2).restore();
    doc.save().rect(W - M - thickness, 0, thickness, H).fill(grad2).restore();
  }

  if (frame === "stardust") {
    const border = M + 6;
    doc.save().rect(border, border, W - border * 2, H - border * 2)
      .lineWidth(0.5).strokeOpacity(0.3).strokeColor(accent).stroke().restore();
    const count = 80;
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const perimeter = 2 * (W + H);
      const pos = t * perimeter;
      let px: number, py: number;
      if (pos < W) { px = pos; py = border; }
      else if (pos < W + H) { px = W - border; py = pos - W; }
      else if (pos < 2 * W + H) { px = W - (pos - W - H); py = H - border; }
      else { px = border; py = H - (pos - 2 * W - H); }
      const jitter = Math.sin(i * 137.5) * 4;
      px += Math.sin(i * 73) * jitter;
      py += Math.cos(i * 73) * jitter;
      const size = 0.5 + (Math.sin(i * 31) * 0.5 + 0.5) * 2;
      const alpha = 0.15 + (Math.sin(i * 47) * 0.5 + 0.5) * 0.4;
      doc.save().circle(px, py, size).fillOpacity(alpha).fillColor(accent).fill().restore();
    }
  }
}

/**
 * Generate a professional star certificate PDF using the certificate-bg.png background.
 * Matches the visual style of the CertificatePreview canvas component.
 */
export async function generateCertificatePDF(
  reg: RegistrationWithStar
): Promise<Buffer> {
  console.log("[PDF] generateCertificatePDF called. personalMessage:", JSON.stringify(reg.personalMessage), "| bg:", (reg as { certificateBg?: string }).certificateBg);
  // Route to premium certificate if premium/royal background is selected
  const regBg = (reg as { certificateBg?: string }).certificateBg;
  if (regBg === "royal") {
    return generateRoyalCertificatePDF(reg);
  }
  if (regBg?.startsWith("premium")) {
    return generatePremiumCertificatePDF(reg);
  }

  return new Promise(async (resolve, reject) => {
    try {
      // Design-specific color palette
      const c = getDesignColors(reg.certificateDesign);

      // Load background image — use the user's chosen bg
      const bgSrc = getCertBgSrc((reg as { certificateBg?: string }).certificateBg);
      const bgPath = publicPath(bgSrc.replace(/^\//, ""));
      const logoPath = publicPath("media/logonew.png");

      // Determine orientation
      const orientation = (reg as { certificateOrientation?: string }).certificateOrientation ?? "portrait";
      const isLandscape = orientation === "landscape";
      const pageW = isLandscape ? 842 : 595;
      const pageH = isLandscape ? 595 : 842;

      const doc = new PDFDocument({
        size: [pageW, pageH],
        margins: { top: 0, bottom: 0, left: 0, right: 0 },
        info: {
          Title: `Star Certificate - ${reg.starName}`,
          Author: "StarNomina",
          Subject: "StarNomina Star Registration Certificate",
        },
      });

      const chunks: Buffer[] = [];
      doc.on("data", (chunk: Buffer) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      const W = pageW;
      const H = pageH;
      const CX = W / 2;

      // Register Arabic fonts + Cinzel (the gold-leaf title below uses it)
      registerAmiriFonts(doc);
      registerCinzel(doc);

      // ═══ Background image ═══
      if (fs.existsSync(bgPath)) {
        doc.image(bgPath, 0, 0, { width: W, height: H });
      } else {
        // Fallback gradient if image missing
        doc.rect(0, 0, W, H);
        const bgGrad = doc.linearGradient(0, 0, 0, H);
        bgGrad.stop(0, "#0a0a2e");
        bgGrad.stop(0.4, "#050518");
        bgGrad.stop(1, "#020210");
        doc.fill(bgGrad);
      }

      // Dark overlay for text readability
      doc.rect(0, 0, W, H).fillColor("#000000", 0.45).fill();

      // ═══ FRAME ═══
      const frameType = (reg.certificateFrame ?? "none") as FrameType;
      drawPdfFrame(doc, W, H, frameType, c.accent);

      // ═══ HEADER ═══
      let y = H * 0.06;

      drawGoldLeafText(doc, "CERTIFICATE", 0, y, W * 0.038, W, { characterSpacing: W * 0.038 * 0.3 });

      y += H * 0.035;
      doc.font(pickCinzel("OF STAR REGISTRATION")).fontSize(W * 0.014)
        .fillColor(c.accent, 0.6)
        .text("OF  STAR  REGISTRATION", 0, y, { align: "center", width: W, characterSpacing: 2 });

      // Ornamental line
      y += H * 0.02;
      doc.moveTo(CX - W * 0.22, y).lineTo(CX + W * 0.22, y)
        .lineWidth(1).strokeColor(c.accent, 0.5).stroke();
      // Center diamond
      doc.save();
      doc.moveTo(CX, y - 3).lineTo(CX + 3, y).lineTo(CX, y + 3).lineTo(CX - 3, y)
        .closePath().fillColor(c.accent, 0.6).fill();
      doc.restore();

      // ═══ BRAND ═══
      y += H * 0.035;
      doc.font("Times-Bold").fontSize(W * 0.032)
        .fillColor(c.accent, 0.85)
        .text("★ StarNomina ★", 0, y, { align: "center", width: W });

      y += H * 0.018;
      doc.font("Helvetica").fontSize(W * 0.011)
        .fillColor(c.sub, 0.45)
        .text("STARNOMINA REGISTRY", 0, y, { align: "center", width: W, characterSpacing: 1 });

      // ═══ STAR NAME ═══
      y += H * 0.13;
      const isBinary = reg.packageType === "binary" && reg.secondStarName;

      // Register Cinzel for gold-leaf text
      registerCinzel(doc);

      if (isBinary) {
        // ── Binary: Two names with "&" and twin illustration ──
        const name1 = reg.starName || "Star One";
        const name2 = reg.secondStarName || "Star Two";
        const combinedLen = name1.length + name2.length;
        let fontSize = W * 0.038;
        if (combinedLen > 20) fontSize = W * 0.034;
        if (combinedLen > 30) fontSize = W * 0.028;

        drawGoldLeafText(doc, name1, 0, y, fontSize, W);
        y += fontSize * 1.1;

        // "&" connector with decorative touches
        doc.font("Times-Italic").fontSize(W * 0.025).fillColor(c.accent, 0.7);
        doc.text("&", 0, y, { align: "center", width: W });
        y += W * 0.03;

        drawGoldLeafText(doc, name2, 0, y, fontSize, W);
        y += fontSize * 1.1;

        // Underline spanning both names
        doc.font(pickCinzel(name1)).fontSize(fontSize);
        const maxNameW = Math.max(doc.widthOfString(name1.toUpperCase()), doc.widthOfString(name2.toUpperCase()));
        const lineW = Math.min(maxNameW * 1.2, W * 0.7);
        doc.moveTo(CX - lineW / 2, y).lineTo(CX + lineW / 2, y)
          .lineWidth(1.5).strokeColor(c.accent, 0.5).stroke();
        doc.moveTo(CX - lineW / 2, y + 3).lineTo(CX + lineW / 2, y + 3)
          .lineWidth(0.5).strokeColor(c.accent, 0.2).stroke();

        // ── Binary label ──
        y += H * 0.015;
        doc.font("Helvetica-Bold").fontSize(W * 0.012).fillColor(c.accent, 0.45);
        doc.text("BINARY STAR SYSTEM", 0, y, { align: "center", width: W, characterSpacing: 2 });


      } else {
        // ── Standard single star name ──
        const name = reg.starName || "Your Star";
        let fontSize = W * 0.052;
        if (name.length > 12) fontSize = W * 0.045;
        if (name.length > 20) fontSize = W * 0.036;
        if (name.length > 30) fontSize = W * 0.028;

        drawGoldLeafText(doc, name, 40, y, fontSize, W, { width: W - 80 });

        // Underline
        doc.font(pickCinzel(name)).fontSize(fontSize);
        const nameWidth = Math.min(doc.widthOfString(name.toUpperCase()), W * 0.7);
        y += fontSize * 0.9;
        doc.moveTo(CX - nameWidth / 2, y).lineTo(CX + nameWidth / 2, y)
          .lineWidth(1.5).strokeColor(c.accent, 0.5).stroke();
        doc.moveTo(CX - nameWidth / 2, y + 3).lineTo(CX + nameWidth / 2, y + 3)
          .lineWidth(0.5).strokeColor(c.accent, 0.2).stroke();
      }

      // ═══ DEDICATION DATE — right after star name ═══
      if (reg.dedicationDate) {
        y += H * 0.025;
        const d = new Date(reg.dedicationDate);
        if (!isNaN(d.getTime())) {
          const dateStr = d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }).toUpperCase();
          const dateFontSize = W * 0.018;

          // Ornamental line above date
          const lineW2 = W * 0.18;
          doc.moveTo(CX - lineW2, y).lineTo(CX + lineW2, y)
            .lineWidth(0.5).strokeColor(c.accent, 0.3).stroke();
          // Small diamond
          doc.save();
          doc.moveTo(CX, y - 2.5).lineTo(CX + 2.5, y).lineTo(CX, y + 2.5).lineTo(CX - 2.5, y)
            .closePath().fillColor(c.accent, 0.5).fill();
          doc.restore();

          y += H * 0.015;
          // Date in Cinzel gold-leaf style
          drawGoldLeafText(doc, dateStr, 0, y, dateFontSize, W, { characterSpacing: dateFontSize * 0.2 });

          y += dateFontSize + H * 0.010;
        }
      }

      // ═══ DEDICATED TO ═══
      if (reg.dedicatedTo) {
        y += H * 0.025;
        doc.font(pickFont(reg.dedicatedTo, "Times-Italic")).fontSize(W * 0.022)
          .fillColor("#ffffff", 0.85)
          .text(`Dedicated to ${bidiReverse(reg.dedicatedTo)}`, 0, y, { align: "center", width: W });
      }

      // ═══ CERTIFICATION TEXT ═══
      y += H * 0.04;
      doc.font("Times-Italic").fontSize(W * 0.018)
        .fillColor("#ffffff", 0.7);
      if (isBinary) {
        doc.text("This is to certify that the binary star system described below", 0, y, { align: "center", width: W });
        y += H * 0.022;
        doc.text("is recorded in the StarNomina Registry under the name above.", 0, y, { align: "center", width: W });
      } else {
        doc.text("This is to certify that the star described below", 0, y, { align: "center", width: W });
        y += H * 0.022;
        doc.text("is recorded in the StarNomina Registry under the name above.", 0, y, { align: "center", width: W });
      }

      // ═══ STELLAR COORDINATES — futuristic panel ═══
      y += H * 0.035;

      if (isBinary && reg.secondStar) {
        // ── Binary: side-by-side coordinate panels ──
        const bPanelW = W * 0.42;
        const bPanelH = H * 0.18;
        const bGap = W * 0.03;
        const bPanelX1 = CX - bGap / 2 - bPanelW;
        const bPanelX2 = CX + bGap / 2;
        const panelY = y;

        // Draw two panels
        [
          { x: bPanelX1, label: reg.starName, star: reg.star },
          { x: bPanelX2, label: reg.secondStarName!, star: reg.secondStar },
        ].forEach(({ x, label, star }) => {
          // Panel bg
          doc.save()
            .roundedRect(x, panelY, bPanelW, bPanelH, 8)
            .fillOpacity(0.35).fillColor("#000000").fill()
            .restore();
          // Top accent
          doc.save()
            .rect(x, panelY, bPanelW, 2)
            .fillOpacity(0.5).fillColor(c.accent).fill()
            .restore();
          // Side accents
          doc.save()
            .rect(x, panelY + 6, 2, bPanelH - 12)
            .fillOpacity(0.5).fillColor(c.accent).fill()
            .restore();
          doc.save()
            .rect(x + bPanelW - 2, panelY + 6, 2, bPanelH - 12)
            .fillOpacity(0.5).fillColor(c.accent).fill()
            .restore();

          // Star name in panel
          let cy = panelY + 10;
          doc.font(pickFont(label, "Times-Bold")).fontSize(W * 0.02).fillColor("#ffffff", 1)
            .text(bidiReverse(label), x + 10, cy, { width: bPanelW - 20, align: "center" });
          cy += H * 0.022;

          // Coordinates
          const rows = [
            { lbl: "RA", val: raToHMS(star.ra) },
            { lbl: "DEC", val: decToDMS(star.dec) },
            { lbl: "MAG", val: star.mag.toFixed(2) },
            ...(star.dist ? [{ lbl: "DIST", val: `${(star.dist * 3.26).toFixed(1)} ly` }] : []),
            ...(star.constellation ? [{ lbl: "CONST", val: constellationFullName(star.constellation) }] : []),
          ];
          rows.forEach(r => {
            doc.font("Helvetica-Bold").fontSize(W * 0.009).fillColor("#a0a0a0", 0.8)
              .text(r.lbl, x + 12, cy, { width: bPanelW * 0.25 });
            doc.font("Courier-Bold").fontSize(W * 0.014).fillColor("#ffffff", 1)
              .text(r.val, x + bPanelW * 0.28, cy - 1, { width: bPanelW * 0.65 });
            cy += H * 0.024;
          });
        });

        y = panelY + bPanelH + H * 0.015;
      } else {
        // ── Standard single star coordinates ──
        const coordRows = [
          { icon: "RA", label: "RIGHT ASCENSION", value: raToHMS(reg.star.ra) },
          { icon: "DE", label: "DECLINATION", value: decToDMS(reg.star.dec) },
          { icon: "MG", label: "MAGNITUDE", value: reg.star.mag.toFixed(2) },
          ...(reg.star.dist ? [{ icon: "LY", label: "DISTANCE", value: `${(reg.star.dist * 3.26).toFixed(1)} ly` }] : []),
          ...(reg.star.constellation ? [{ icon: "**", label: "CONSTELLATION", value: reg.star.constellation }] : []),
        ];

      // Panel dimensions (compact)
      const panelW = W * 0.58;
      const rowH = H * 0.025;
      const panelPadTop = H * 0.035;
      const panelPadBot = H * 0.012;
      const panelH = panelPadTop + coordRows.length * rowH + panelPadBot;
      const panelX = CX - panelW / 2;
      const panelY = y;

      // Dark glass panel background
      doc.save()
        .roundedRect(panelX, panelY, panelW, panelH, 10)
        .fillOpacity(0.35).fillColor("#000000").fill()
        .restore();

      // Left edge accent bar
      doc.save()
        .rect(panelX, panelY + 6, 2, panelH - 12)
        .fillOpacity(0.7).fillColor(c.accent).fill()
        .restore();
      // Right edge accent bar
      doc.save()
        .rect(panelX + panelW - 2, panelY + 6, 2, panelH - 12)
        .fillOpacity(0.7).fillColor(c.accent).fill()
        .restore();

      // Panel title
      let coordY = panelY + panelPadTop * 0.6;
      doc.font(pickCinzel("STELLAR COORDINATES")).fontSize(W * 0.012)
        .fillOpacity(1).fillColor(c.accent)
        .text("✦  STELLAR  COORDINATES  ✦", 0, coordY, { align: "center", width: W, characterSpacing: 2 });

      // Separator line under title
      coordY += H * 0.012;
      doc.moveTo(CX - panelW * 0.35, coordY).lineTo(CX + panelW * 0.35, coordY)
        .lineWidth(0.8).strokeOpacity(0.5).strokeColor(c.accent).stroke();

      coordY += H * 0.012;

      // Draw each row — premium Cinzel typography
      const cIconX = panelX + W * 0.03;
      const cLabelX = panelX + W * 0.07;
      const cValueX = panelX + panelW - W * 0.04;

      for (const row of coordRows) {
        // Icon — gold accent
        doc.font(pickCinzel(row.icon)).fontSize(W * 0.013)
          .fillOpacity(0.8).fillColor(c.accent)
          .text(row.icon, cIconX, coordY, { width: W * 0.04 });

        // Label — small, muted gold
        doc.font(pickCinzel(row.label)).fontSize(W * 0.008)
          .fillOpacity(0.5).fillColor(c.accent)
          .text(row.label, cLabelX, coordY + 2, { width: W * 0.25, characterSpacing: 1 });

        // Value — champagne gold, Cinzel, prominent
        doc.font(pickCinzel(row.value)).fontSize(W * 0.016)
          .fillOpacity(1).fillColor(c.accent2)
          .text(row.value, cValueX - W * 0.25, coordY, { width: W * 0.25, align: "right" });

        coordY += rowH;
      }

      y = panelY + panelH + H * 0.015;
      } // close standard coordinates else block

      // ═══ DIVIDER ═══
      doc.moveTo(CX - W * 0.25, y).lineTo(CX + W * 0.25, y)
        .lineWidth(0.8).strokeOpacity(0.4).strokeColor(c.accent).stroke();

      // ═══ PERSONAL MESSAGE — simple text, no frame ═══
      if (reg.personalMessage) {
        y += H * 0.020;

        const msgText = `\u201C${bidiReverse(reg.personalMessage)}\u201D`;
        const msgFont = pickFont(reg.personalMessage, "Courier-Bold");
        const msgFontSize = W * 0.020;
        const msgRenderW = W * 0.62;

        doc.font(msgFont).fontSize(msgFontSize)
          .fillColor("#ffffff", 0.9)
          .text(msgText, CX - msgRenderW / 2, y, { width: msgRenderW, align: "center", lineGap: 3 });

        y += doc.heightOfString(msgText, { width: msgRenderW }) + H * 0.010;
      }

      // ═══ OCCASION — personalized phrase ═══
      if (reg.occasion) {
        y += H * 0.015;
        const phrase = occasionPhrase(reg.occasion, reg.dedicatedTo ?? undefined);
        doc.font(pickFont(phrase, "Times-Italic")).fontSize(W * 0.015)
          .fillColor(c.accent, 0.8)
          .text(phrase, 60, y, { align: "center", width: W - 120 });
        y += doc.heightOfString(phrase, { width: W - 120 }) + H * 0.005;
      }

      // ═══ LOGO — above footer section ═══
      if (fs.existsSync(logoPath)) {
        const sealH = H * 0.07;
        doc.opacity(0.9);
        doc.image(logoPath, CX - sealH * 0.75, H * 0.83, { height: sealH });
        doc.opacity(1);
      }

      // Signature line — centered
      const sigLineY = H * 0.890;
      doc.moveTo(CX - W * 0.12, sigLineY).lineTo(CX + W * 0.12, sigLineY)
        .lineWidth(0.5).strokeColor(c.accent, 0.3).stroke();

      doc.font("Times-Italic").fontSize(W * 0.01)
        .fillColor("#666666", 0.5)
        .text("Authorized by the StarNomina Registry", 0, sigLineY + H * 0.008, { align: "center", width: W });

      // ═══ FOOTER: date + code at the very bottom ═══
      let botY = H * 0.915;

      // Package type
      const pkgName = reg.packageType === "binary" ? "Binary Star Certificate" :
        reg.packageType === "constellation" ? "Constellation Star Certificate" : "Standard Star Certificate";
      doc.font(pickCinzel(pkgName)).fontSize(W * 0.008)
        .fillColor(c.sub, 0.5)
        .text(pkgName.toUpperCase(), 0, botY, { align: "center", width: W, characterSpacing: 2 });

      // Registration code — premium engraved gold-leaf
      botY += H * 0.012;
      drawGoldLeafText(doc, reg.registrationCode, 0, botY, W * 0.014, W, { characterSpacing: W * 0.014 * 0.4 });
      botY += W * 0.014 + H * 0.008;

      // Registration date
      doc.font(pickCinzel("Registered")).fontSize(W * 0.009)
        .fillColor(c.sub, 0.6)
        .text(`REGISTERED  ${new Date(reg.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }).toUpperCase()}`, 0, botY, { align: "center", width: W, characterSpacing: 1 });

      // ═══ FOOTER ═══
      const footY = H * 0.975;
      doc.font("Helvetica").fontSize(W * 0.007)
        .fillColor("#666666", 0.35)
        .text(`starnomina.com  ·  All rights reserved  ·  © ${new Date().getFullYear()}`, 0, footY, { align: "center", width: W });

      // (Logo is drawn at top-left)

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

/* ════════════════════════════════════════════════════════════
   ROYAL Certificate PDF — Official Template (certificat.jpeg)
   
   The background image ALREADY contains:
   ✓ "CERTIFICATE OF REGISTRATION" header + ornamental divider
   ✓ "This is to certify that the star..." intro text
   ✓ "✦ STELLAR COORDINATES" title + labels (RIGHT ASCENSION, DECLINATION, MAGNITUDE, CONSTELLATION, DISTANCE)
   ✓ Compass seal (bottom-left)
   ✓ Signature + "StarNomina Observatory" (bottom-right)
   ✓ QR code (bottom-right corner)
   ✓ Registration code box frame (bottom-center)
   ✓ Ornamental corners and border
   
   We ONLY overlay:
   1. Star Name (gold, large, centered) — ~33%
   2. Date (gold, spaced) — ~42%
   3. Personal Message (italic, quoted) — ~48%
   4. Coordinate VALUES (white, monospace, next to labels) — ~62%, ~68%
   5. Registration Code (gold, in the box) — ~91%
   ════════════════════════════════════════════════════════════ */
async function generateRoyalCertificatePDF(
  reg: RegistrationWithStar
): Promise<Buffer> {
  return new Promise(async (resolve, reject) => {
    try {
      const bgPath = publicPath("media/cert-template-royal.png");

      // A4 Portrait
      const W = 595;
      const H = 842;
      const CX = W / 2;

      const doc = new PDFDocument({
        size: [W, H],
        margins: { top: 0, bottom: 0, left: 0, right: 0 },
        info: {
          Title: `Star Certificate - ${reg.starName}`,
          Author: "StarNomina",
          Subject: "StarNomina Star Registration Certificate",
        },
      });

      const chunks: Buffer[] = [];
      doc.on("data", (chunk: Buffer) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      registerAmiriFonts(doc);
      registerCinzel(doc);

      // ═══ Background image (contains ALL fixed elements) ═══
      if (fs.existsSync(bgPath)) {
        doc.image(bgPath, 0, 0, { width: W, height: H });
      } else {
        const bgGrad = doc.linearGradient(0, 0, 0, H);
        bgGrad.stop(0, "#0a0a14").stop(0.5, "#050510").stop(1, "#020208");
        doc.rect(0, 0, W, H).fill(bgGrad);
      }

      // 0. INTRO SENTENCE — drawn here (the template no longer carries it)
      {
        const fs0 = W * 0.0205;
        doc.font("Times-Italic").fontSize(fs0).fillColor("#dbc782", 0.88);
        doc.text(ROYAL_INTRO_LINES[0], 0, H * 0.285 - fs0 * 0.6, { align: "center", width: W, lineBreak: false });
        doc.text(ROYAL_INTRO_LINES[1], 0, H * 0.310 - fs0 * 0.6, { align: "center", width: W, lineBreak: false });
        doc.fillOpacity(1);
      }

      // ══════════════════════════════════════════════════════
      // MEASURED FROM TEMPLATE: intro ends 31%, ✦ line 42%,
      // GOLD BOX 54-65%, seal/signature 73-87%
      // INJECT: NAME(36%) DATE(40%) MESSAGE(48%) COORDS-in-box(57%/61.5%) CODE(90%)
      // ══════════════════════════════════════════════════════

      // 1. STAR NAME — Y=36%, in gap between intro & ✦ line
      const rawName = reg.starName?.trim() || "Your Star";
      let nameFontSize = W * 0.052;
      if (rawName.length > 8) nameFontSize = W * 0.046;
      if (rawName.length > 12) nameFontSize = W * 0.040;
      if (rawName.length > 18) nameFontSize = W * 0.033;
      if (rawName.length > 24) nameFontSize = W * 0.027;
      if (rawName.length > 32) nameFontSize = W * 0.022;
      drawGoldLeafText(doc, rawName, 0, H * 0.360, nameFontSize, W, {
        characterSpacing: nameFontSize * 0.05,
        baseColor: "#CFAE5D", glowColor: "#E2C97E", highlightColor: "#F5E6A8",
      });

      // 2. DATE — Y=40%, prominent gold
      const dateObj = reg.dedicationDate ? new Date(reg.dedicationDate) : new Date(reg.createdAt);
      const dateStr = dateObj.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }).toUpperCase();
      drawGoldLeafText(doc, dateStr, 0, H * 0.400, W * 0.017, W, {
        characterSpacing: W * 0.004,
        baseColor: "#CFAE5D", glowColor: "#E2C97E", highlightColor: "#F5E6A8",
      });

      // 3. PERSONAL MESSAGE — Y=48%, max 2 lines, between ✦ line & box
      if (reg.personalMessage?.trim()) {
        const msg = `\u201C ${bidiReverse(reg.personalMessage.trim())} \u201D`;
        const msgFont = pickFont(reg.personalMessage, "Times-Italic");
        const msgW = W * 0.58;
        let msgFontSize = W * 0.019;
        doc.font(msgFont).fontSize(msgFontSize);
        let msgH = doc.heightOfString(msg, { width: msgW });
        while (msgH > H * 0.045 && msgFontSize > W * 0.012) {
          msgFontSize -= 0.5;
          doc.fontSize(msgFontSize);
          msgH = doc.heightOfString(msg, { width: msgW });
        }
        doc.font(msgFont).fontSize(msgFontSize).fillColor("#CFAE5D", 0.92)
          .text(msg, CX - msgW / 2, H * 0.475, { width: msgW, align: "center", lineGap: 2, height: H * 0.05, ellipsis: true });
      }

      // 4. COORDINATES — INSIDE gold box (54-65%), Y=57% & 61.5%
      if (reg.star) {
        const coordLine = `RA  ${raToHMS(reg.star.ra)}   \u2022   DEC  ${decToDMS(reg.star.dec)}`;
        doc.font("Courier-Bold").fontSize(W * 0.016).fillColor("#f5f5fa", 0.92)
          .text(coordLine, 0, H * 0.573, { align: "center", width: W });
        const parts: string[] = [];
        parts.push(`Mag ${reg.star.mag.toFixed(2)}`);
        if (reg.star.constellation) parts.push(constellationFullName(reg.star.constellation));
        if (reg.star.dist) parts.push(`${(reg.star.dist * 3.26).toFixed(0)} ly`);
        doc.font("Helvetica").fontSize(W * 0.013).fillColor("#CFAE5D", 0.9)
          .text(parts.join("   \u2022   "), 0, H * 0.615, { align: "center", width: W });
      }

      // 5. REGISTRATION CODE — Y=90%, classy thin gold frame
      const code = reg.registrationCode;
      const codeFontSize = W * 0.013;
      doc.font("Courier-Bold").fontSize(codeFontSize);
      const codeTextW = doc.widthOfString(code);
      const frameW = codeTextW + W * 0.07;
      const frameH = H * 0.026;
      const fx = CX - frameW / 2;
      const fy = H * 0.900 - frameH / 2;
      doc.save().roundedRect(fx, fy, frameW, frameH, 4)
        .lineWidth(1.0).strokeColor("#CFAE5D", 0.7).stroke().restore();
      doc.save().roundedRect(fx + 2.5, fy + 2.5, frameW - 5, frameH - 5, 3)
        .lineWidth(0.4).strokeColor("#CFAE5D", 0.35).stroke().restore();
      doc.font("Courier-Bold").fontSize(codeFontSize).fillColor("#CFAE5D", 0.95)
        .text(code, 0, H * 0.900 - codeFontSize * 0.4, { align: "center", width: W });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

/* ════════════════════════════════════════════════════════════
   Premium Certificate PDF
   Uses a pre-designed certificate image as background.
   Only overlays custom text in the empty areas.
   The image already has decorative elements — we DO NOT write
   "Certificate of Registration". Name is placed prominently
   with Cinzel gold-leaf styling, date just above the reg code.
   ════════════════════════════════════════════════════════════ */
async function generatePremiumCertificatePDF(
  reg: RegistrationWithStar
): Promise<Buffer> {
  return new Promise(async (resolve, reject) => {
    try {
      const regBg = (reg as { certificateBg?: string }).certificateBg ?? "premium";
      const isNewPremium = regBg !== "premium";
      const c = getDesignColors(reg.certificateDesign);
      const bgSrc = getCertBgSrc(regBg);
      const bgPath = publicPath(bgSrc.replace(/^\//, ""));

      // Choose text function: white royal for new premiums, gold-leaf for original
      const drawPremiumText = isNewPremium ? drawWhiteRoyalText : drawGoldLeafText;

      // Portrait A4
      const W = 595;
      const H = 842;
      const CX = W / 2;

      const doc = new PDFDocument({
        size: [W, H],
        margins: { top: 0, bottom: 0, left: 0, right: 0 },
        info: {
          Title: `Premium Star Certificate - ${reg.starName}`,
          Author: "StarNomina",
          Subject: "StarNomina Premium Star Registration Certificate",
        },
      });

      const chunks: Buffer[] = [];
      doc.on("data", (chunk: Buffer) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      // Register Arabic fonts
      registerAmiriFonts(doc);
      registerCinzel(doc);

      // ═══ Background — the pre-designed certificate image ═══
      if (fs.existsSync(bgPath)) {
        doc.image(bgPath, 0, 0, { width: W, height: H });
      } else {
        // Fallback: dark gradient
        const bgGrad = doc.linearGradient(0, 0, 0, H);
        bgGrad.stop(0, "#0a0a2e").stop(0.5, "#050518").stop(1, "#020210");
        doc.rect(0, 0, W, H).fill(bgGrad);
      }

      // ══════════════════════════════════════════════════════
      // ONLY overlay text in EMPTY areas — do NOT redraw any
      // existing design elements (logo, decorative borders, etc.)
      // NO "Certificate of Registration" text is drawn.
      // ══════════════════════════════════════════════════════

      const isBinary = reg.packageType === "binary" && reg.secondStarName;

      // ═══ 1. STAR NAME — prominent position ═══
      // premium5/6/7 (new backgrounds) need the name slightly lower
      const nameStartY = (regBg === "premium5" || regBg === "premium6" || regBg === "premium7") ? H * 0.37 : H * 0.33;
      let y = nameStartY;

      if (isBinary) {
        const name1 = reg.starName || "Star One";
        const name2 = reg.secondStarName || "Star Two";
        const combinedLen = name1.length + name2.length;
        let fontSize = W * 0.042;
        if (combinedLen > 20) fontSize = W * 0.036;
        if (combinedLen > 30) fontSize = W * 0.028;

        drawPremiumText(doc, name1, 0, y, fontSize, W);
        y += fontSize * 1.4;

        // Ampersand
        doc.font("Times-Italic").fontSize(W * 0.022)
          .fillColor(isNewPremium ? "#ffffff" : c.accent, isNewPremium ? 0.5 : 0.85)
          .text("&", 0, y, { align: "center", width: W });
        y += W * 0.032;

        drawPremiumText(doc, name2, 0, y, fontSize, W);
        y += fontSize * 1.4;
      } else {
        const name = reg.starName || "Your Star";
        let fontSize = W * 0.052;
        if (name.length > 12) fontSize = W * 0.045;
        if (name.length > 20) fontSize = W * 0.036;
        if (name.length > 30) fontSize = W * 0.028;

        drawPremiumText(doc, name, 40, y, fontSize, W, { width: W - 80 });
        y += fontSize * 1.5;
      }

      // ═══ 2. DEDICATED TO — below the star name ═══
      if (reg.dedicatedTo) {
        y += H * 0.012;
        const dedText = `Dedicated to ${bidiReverse(reg.dedicatedTo)}`;
        doc.font(pickFont(reg.dedicatedTo, "Times-Italic")).fontSize(W * 0.026)
          .fillColor(isNewPremium ? "#e0e8f0" : "#e8d5a0", 0.9)
          .text(dedText, 0, y, { align: "center", width: W });
        y += H * 0.035;
      } else {
        y += H * 0.02;
      }

      // ═══ 3. EMOTIONAL DESCRIPTION ═══
      doc.font("Times-Italic").fontSize(W * 0.017).fillColor("#ffffff", 0.55);
      doc.text("This is to certify that the star described below", 0, y, { align: "center", width: W });
      y += H * 0.020;
      doc.text("is recorded in the StarNomina Registry under the name above.", 0, y, { align: "center", width: W });
      y += H * 0.035;

      // ── divider ──
      const divLen1 = W * 0.40;
      doc.moveTo(CX - divLen1 / 2, y).lineTo(CX + divLen1 / 2, y)
        .lineWidth(0.8).strokeColor(c.accent, 0.35).stroke();
      y += H * 0.025;

      // ═══ 4. STELLAR COORDINATES — framed glass panel ═══
      const coordData: { label: string; value: string }[] = [
        { label: "RIGHT ASCENSION", value: raToHMS(reg.star.ra) },
        { label: "DECLINATION", value: decToDMS(reg.star.dec) },
        { label: "DISTANCE", value: reg.star.dist ? `${(reg.star.dist * 3.26).toFixed(1)} ly` : "—" },
        { label: "CONSTELLATION", value: reg.star.constellation ? constellationFullName(reg.star.constellation) : "—" },
      ];

      const panelW = W * 0.52;
      const coordRowH = H * 0.028;
      const panelPadTop = H * 0.032;
      const panelPadBot = H * 0.015;
      const panelH = panelPadTop + coordData.length * coordRowH + panelPadBot;
      const panelX = CX - panelW / 2;
      const panelY = y;

      // Glass panel background
      doc.save();
      doc.roundedRect(panelX, panelY, panelW, panelH, 10)
        .fillOpacity(0.15).fill("#000000");
      doc.restore();

      // Panel border
      doc.save();
      doc.roundedRect(panelX, panelY, panelW, panelH, 10)
        .lineWidth(0.8).strokeColor(c.accent, 0.25).stroke();
      doc.restore();

      // Accent side bars
      doc.save();
      doc.rect(panelX, panelY + 8, 1.5, panelH - 16)
        .fillColor(c.accent, 0.4).fill();
      doc.rect(panelX + panelW - 1.5, panelY + 8, 1.5, panelH - 16)
        .fillColor(c.accent, 0.4).fill();
      doc.restore();

      // Panel title: "STELLAR COORDINATES"
      let cY = panelY + panelPadTop * 0.55;
      doc.font("Helvetica-Bold").fontSize(W * 0.010).fillColor(c.accent, 0.8)
        .text("STELLAR  COORDINATES", 0, cY, { align: "center", width: W, characterSpacing: 2 });

      // Separator line inside panel
      cY += H * 0.012;
      const sepW = panelW * 0.7;
      doc.moveTo(CX - sepW / 2, cY).lineTo(CX + sepW / 2, cY)
        .lineWidth(0.6).strokeColor(c.accent, 0.4).stroke();
      cY += H * 0.012;

      // Coordinate rows
      const cLabelX = panelX + W * 0.06;
      const cValueX = panelX + panelW - W * 0.04;
      for (const row of coordData) {
        doc.font("Helvetica-Bold").fontSize(W * 0.008).fillColor("#b0b0b0", 0.6)
          .text(row.label, cLabelX, cY, { characterSpacing: 1 });
        doc.font(pickFont(row.value, "Courier-Bold")).fontSize(W * 0.013).fillColor("#ffffff", 0.85)
          .text(row.value, cLabelX, cY, { width: cValueX - cLabelX, align: "right" });
        cY += coordRowH;
      }

      y = panelY + panelH + H * 0.020;

      // ── divider after coordinates ──
      const divLen2 = W * 0.35;
      doc.moveTo(CX - divLen2 / 2, y).lineTo(CX + divLen2 / 2, y)
        .lineWidth(0.6).strokeColor(c.accent, 0.25).stroke();
      y += H * 0.025;

      // ═══ 5. PERSONAL MESSAGE — simple text, no frame ═══
      if (reg.personalMessage) {
        y += H * 0.015;

        const msgText = `\u201C ${bidiReverse(reg.personalMessage)} \u201D`;
        const msgFont = pickFont(reg.personalMessage, "Courier-Bold");
        const msgFontSize = W * 0.022;
        const msgW = W * 0.58;

        doc.font(msgFont).fontSize(msgFontSize).fillColor("#ffffff", 0.9)
          .text(msgText, CX - msgW / 2, y, { width: msgW, align: "center", lineGap: 3 });

        y += doc.heightOfString(msgText, { width: msgW }) + H * 0.015;
      }

      // ═══ 6. OCCASION PHRASE ═══
      if (reg.occasion) {
        const phrase = reg.dedicatedTo
          ? `A gift of stars for ${bidiReverse(reg.dedicatedTo)}`
          : "A gift of infinite starlight";
        doc.font(pickFont(phrase, "Times-Italic")).fontSize(W * 0.014)
          .fillColor(c.accent, 0.6)
          .text(phrase, 0, y, { align: "center", width: W });
        y += H * 0.025;
      }

      // ═══ 7. DATE — gold-leaf, above registration code ═══
      const dateStr = reg.dedicationDate
        ? new Date(reg.dedicationDate).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
        : new Date(reg.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

      const codeY = Math.max(y + H * 0.015, H * 0.90);
      const dateFontSize = W * 0.020;
      const dateY = codeY - dateFontSize * 2.0;
      drawPremiumText(doc, dateStr, 0, dateY, dateFontSize, W, { characterSpacing: dateFontSize * 0.2 });

      // ═══ 8. REGISTRATION CODE — compact box ═══
      const codeFontSize = W * 0.014;
      doc.font("Courier-Bold").fontSize(codeFontSize);
      const codeTextW = doc.widthOfString(reg.registrationCode);
      const codeBoxW = codeTextW + W * 0.05;
      const codeBoxH = codeFontSize * 2.2;
      const codeBoxX = CX - codeBoxW / 2;

      // Code box background
      doc.save();
      doc.roundedRect(codeBoxX, codeY, codeBoxW, codeBoxH, 4)
        .fillOpacity(0.04).fill(c.accent);
      doc.restore();

      // Code box border
      doc.save();
      doc.roundedRect(codeBoxX, codeY, codeBoxW, codeBoxH, 4)
        .lineWidth(0.6).strokeColor(c.accent, 0.2).stroke();
      doc.restore();

      // Code value
      doc.font("Courier-Bold").fontSize(codeFontSize).fillColor(c.accent, 0.9)
        .text(reg.registrationCode, 0, codeY + codeBoxH * 0.3, { align: "center", width: W });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

/* ════════════════════════════════════════════════════════════
   Star Map PDF  (Portrait A4 — 595 × 842 pt)

   Fixed artwork of the chosen model (lib/starmap-poster.ts → STARMAP_MODELS,
   picked from Registration.starMapBg) with
   every personal element drawn on top as vectors — never baked into the
   picture: star name, the real sky chart around the customer's star,
   stellar coordinates, registration details, StarNomina seal, QR code to
   the public lookup page, dedication date. Same layout as the web preview
   (components/PremiumStarMap.tsx).

   The artwork is 2:3; it is fitted to the A4 height and the page sides are
   filled with the artwork's own black, so the gold frame stays intact.
   ════════════════════════════════════════════════════════════ */
export async function generateStarMapPDF(reg: RegistrationWithStar): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const PW = 595.28, PH = 841.89;
      const doc = new PDFDocument({
        size: "A4",
        margins: { top: 0, bottom: 0, left: 0, right: 0 },
        info: {
          Title: `Carte du ciel - ${reg.starName}`,
          Author: "StarNomina",
          Subject: "Carte du ciel personnalisée",
        },
      });
      const chunks: Buffer[] = [];
      doc.on("data", (chunk: Buffer) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      registerAmiriFonts(doc);
      registerCinzel(doc);
      const hasCinzel = fs.existsSync(CINZEL_PATH);

      /* ── Artwork box ── */
      const L = resolveStarMapModel(reg.starMapBg);
      const AH = PH, AW = AH / L.ratio, OX = (PW - AW) / 2;
      const X = (f: number) => OX + f * AW;
      const Y = (f: number) => f * AH;
      const S = (f: number) => f * AW;

      doc.rect(0, 0, PW, PH).fill("#000000");
      const bgPath = publicPath(L.bgFile);
      if (fs.existsSync(bgPath)) doc.image(bgPath, OX, 0, { width: AW, height: AH });

      /* ── Data ── */
      const dedication = reg.dedicationDate ? new Date(reg.dedicationDate) : new Date(reg.createdAt);
      const data: PosterData = {
        starName: (reg.starName || "Votre étoile").trim(),
        ra: reg.star?.ra ?? null,
        dec: reg.star?.dec ?? null,
        mag: reg.star?.mag ?? null,
        distPc: reg.star?.dist ?? null,
        constellation: reg.star?.constellation ?? null,
        hipId: reg.star?.hipId ?? null,
        dateIso: isNaN(dedication.getTime()) ? null : dedication.toISOString().slice(0, 10),
        code: reg.registrationCode,
        message: (reg.personalMessage || "").trim(),
        isPaid: true,
      };

      /* ── Text helper: baseline-anchored, letter-spaced ── */
      const capsFont = (s: string) => (hasArabic(s) ? "Amiri-Bold" : hasCinzel ? "Cinzel" : "Times-Roman");
      const txt = (
        s: string, x: number, y: number, size: number, color: PDFKit.Mixins.ColorValue,
        o: { font?: string; align?: "left" | "center" | "right"; spacing?: number; opacity?: number; bold?: boolean } = {},
      ) => {
        const font = o.font ?? capsFont(s);
        const shown = hasArabic(s) ? bidiReverse(s) : s;
        const spacing = o.spacing ?? 0;
        doc.font(font).fontSize(size);
        const w = doc.widthOfString(shown, { characterSpacing: spacing });
        const tx = o.align === "left" ? x : o.align === "right" ? x - w : x - w / 2;
        doc.save();
        doc.fillColor(color, o.opacity ?? 1);
        if (o.bold) doc.strokeColor(color, o.opacity ?? 1).lineWidth(size * 0.018);
        doc.text(shown, tx, y, {
          lineBreak: false, characterSpacing: spacing, baseline: "alphabetic",
          ...(o.bold ? { fill: true, stroke: true } : {}),
        });
        doc.restore();
        return w;
      };
      const widthOf = (s: string, size: number, spacing = 0, font?: string) => {
        doc.font(font ?? capsFont(s)).fontSize(size);
        return doc.widthOfString(hasArabic(s) ? bidiReverse(s) : s, { characterSpacing: spacing });
      };
      const diamond = (x: number, y: number, d: number, color = GOLD_HEX, opacity = 1) => {
        doc.save().fillColor(color, opacity)
          .moveTo(x, y - d).lineTo(x + d, y).lineTo(x, y + d).lineTo(x - d, y).closePath().fill().restore();
      };
      const compass = (cx: number, cy: number, r: number, opacity = 1) => {
        const g = doc.linearGradient(cx - r, cy - r, cx + r, cy + r);
        g.stop(0, GOLD_LIGHT).stop(0.5, GOLD_HEX).stop(1, GOLD_DEEP);
        doc.save();
        for (let i = 0; i < 16; i++) {
          const a = -Math.PI / 2 + (i * Math.PI) / 8;
          const rr = i % 4 === 0 ? r : i % 2 === 0 ? r * 0.55 : r * 0.17;
          const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
          if (i === 0) doc.moveTo(px, py); else doc.lineTo(px, py);
        }
        doc.closePath().fillOpacity(opacity).fill(g);
        doc.restore();
      };

      /* ── Corner captions ── */
      {
        const c = cornerLines(data);
        const size = S(L.corner.size), sp = S(L.corner.spacing);
        txt(c.left[0], X(L.corner.xl), Y(L.corner.y1), size, GOLD_HEX, { align: "left", spacing: sp, opacity: 0.85 });
        txt(c.left[1], X(L.corner.xl), Y(L.corner.y2), size, GOLD_HEX, { align: "left", spacing: sp, opacity: 0.62 });
        txt(c.right[0], X(L.corner.xr), Y(L.corner.y1), size, GOLD_HEX, { align: "right", spacing: sp, opacity: 0.85 });
        txt(c.right[1], X(L.corner.xr), Y(L.corner.y2), size, GOLD_HEX, { align: "right", spacing: sp, opacity: 0.62 });
      }

      /* ── Star name (gold gradient, auto-fitted) ── */
      {
        const name = data.starName.toUpperCase();
        let size = S(L.name.maxSize);
        while (size > S(L.name.minSize) && widthOf(name, size, size * L.name.spacing) > S(L.name.maxW)) size -= 0.25;
        const y = Y(L.name.y);
        // soft glow
        for (const [dy, a] of [[-0.6, 0.10], [0.6, 0.10], [0, 0.14]] as const) {
          txt(name, X(0.5), y + dy, size, GOLD_LIGHT, { spacing: size * L.name.spacing, opacity: a });
        }
        const g = doc.linearGradient(0, y - size * 0.78, 0, y + size * 0.05);
        g.stop(0, GOLD_LIGHT).stop(0.55, GOLD_HEX).stop(1, GOLD_DEEP);
        txt(name, X(0.5), y, size, g, { spacing: size * L.name.spacing, bold: true });
      }

      /* ── Sky chart ── */
      const ccx = X(L.circle.cx), ccy = Y(L.circle.cy), R = S(L.circle.r), Rmap = R * 0.965;
      const P = (p: { u: number; v: number }) => ({ x: ccx + p.u * Rmap, y: ccy + p.v * Rmap });
      doc.save();
      doc.circle(ccx, ccy, R * 0.985).clip();
      {
        const vg = doc.radialGradient(ccx, ccy, R * 0.1, ccx, ccy, R);
        vg.stop(0, "#02030a", 0.05).stop(0.7, "#02030a", 0.22).stop(1, "#02030a", 0.5);
        doc.circle(ccx, ccy, R).fill(vg);
      }
      if (data.ra != null && data.dec != null) {
        const chart = buildSkyChart(data.ra, data.dec, data.constellation);
        doc.lineCap("round").lineJoin("round");
        for (const pass of [false, true]) {
          for (const l of chart.lines) {
            if (l.own !== pass) continue;
            const a = P(l.a), b = P(l.b);
            if (l.own) {
              doc.save().moveTo(a.x, a.y).lineTo(b.x, b.y).lineWidth(S(0.0045)).strokeColor(GOLD_LIGHT, 0.12).stroke().restore();
              doc.save().moveTo(a.x, a.y).lineTo(b.x, b.y).lineWidth(S(0.0016)).strokeColor("#f4d68c", 0.92).stroke().restore();
            } else {
              doc.save().moveTo(a.x, a.y).lineTo(b.x, b.y).lineWidth(S(0.0009)).strokeColor("#e2c278", 0.42).stroke().restore();
            }
          }
        }
        for (const v of chart.vertices) { const p = P(v); doc.save().circle(p.x, p.y, S(0.0013)).fillColor("#f0ece0", 0.85).fill().restore(); }
        for (const s of chart.stars) {
          const p = P(s.p);
          if (s.mag < 1.6) {
            const h = doc.radialGradient(p.x, p.y, 0, p.x, p.y, S(s.r * 3.2));
            h.stop(0, "#d2e1ff", 0.55).stop(1, "#d2e1ff", 0);
            doc.save().circle(p.x, p.y, S(s.r * 3.2)).fill(h).restore();
          }
          doc.save().circle(p.x, p.y, S(s.r)).fillColor(s.mag < 0.5 ? "#ffffff" : "#eef2fc", 0.95).fill().restore();
        }
        for (const lb of chart.labels) {
          const p = P(lb.p);
          txt(lb.text, p.x + S(lb.r + 0.005), p.y + S(0.0035), S(0.0092), "#dee4f2", { align: "left", spacing: S(0.0014), opacity: 0.72 });
        }
        if (chart.constellationLabel) {
          const p = P(chart.constellationLabel.p);
          txt(chart.constellationLabel.text, p.x, p.y, S(0.0112), GOLD_HEX, { spacing: S(0.004), opacity: 0.85 });
        }
      }
      /* cardinal points: north up, east left (the sky seen from below) */
      {
        const d = R * 0.9, size = S(0.0118), dy = S(0.004);
        txt("N", ccx, ccy - d + dy, size, GOLD_HEX, { opacity: 0.85 });
        txt("S", ccx, ccy + d + dy, size, GOLD_HEX, { opacity: 0.85 });
        txt("E", ccx - d, ccy + dy, size, GOLD_HEX, { opacity: 0.85 });
        txt("O", ccx + d, ccy + dy, size, GOLD_HEX, { opacity: 0.85 });
      }
      /* the dedicated star */
      {
        const halo = doc.radialGradient(ccx, ccy, 0, ccx, ccy, S(0.06));
        halo.stop(0, "#ffe8a0", 0.9).stop(0.25, "#f4cc6e", 0.35).stop(1, "#f4cc6e", 0);
        doc.save().circle(ccx, ccy, S(0.06)).fill(halo).restore();
        doc.save().circle(ccx, ccy, S(0.024)).lineWidth(S(0.0009)).strokeColor("#ecc874", 0.6).stroke().restore();
        const fl = S(0.03), fw = S(0.0042);
        doc.save().fillColor("#fff6dc")
          .moveTo(ccx, ccy - fl).lineTo(ccx + fw, ccy - fw).lineTo(ccx + fl, ccy).lineTo(ccx + fw, ccy + fw)
          .lineTo(ccx, ccy + fl).lineTo(ccx - fw, ccy + fw).lineTo(ccx - fl, ccy).lineTo(ccx - fw, ccy - fw)
          .closePath().fill().restore();
        doc.save().circle(ccx, ccy, S(0.0055)).fillColor("#fff6dc").fill().restore();
        txt(data.starName, ccx + S(0.034), ccy - S(0.022), S(0.024), GOLD_LIGHT, {
          font: pickFont(data.starName, "Times-Italic"), align: "left",
        });
      }
      doc.restore();

      /* ── Personal message ── */
      if (data.message) {
        const font = pickFont(data.message, "Times-Italic");
        const size = S(L.message.size);
        doc.font(font).fontSize(size);
        const lines = wrapLines(data.message, S(L.message.maxW), s => doc.widthOfString(s), 2);
        lines.forEach((ln, i) => {
          const s = lines.length === 1 ? `« ${ln} »` : i === 0 ? `« ${ln}` : `${ln} »`;
          txt(s, X(0.5), Y(L.message.y + i * L.message.lineH), size, "#f3ecd8", { font, opacity: 0.88 });
        });
      }

      /* ── Coordinates / registration panels ── */
      const rows = panelRows(data);
      const rw = L.rows;
      for (const pl of L.panels) {
        const x0 = X(pl.x0), x1 = X(pl.x1), y0 = Y(pl.y0), y1 = Y(pl.y1), rad = S(0.012), cx = (x0 + x1) / 2;
        const tSize = S(rw.titleSize), tSp = S(0.0034);
        const gap = widthOf(pl.title, tSize, tSp) / 2 + S(0.03);
        doc.save().roundedRect(x0, y0, x1 - x0, y1 - y0, rad).fillColor("#03040a", 0.62).fill().restore();
        doc.save()
          .moveTo(cx + gap, y0).lineTo(x1 - rad, y0).quadraticCurveTo(x1, y0, x1, y0 + rad)
          .lineTo(x1, y1 - rad).quadraticCurveTo(x1, y1, x1 - rad, y1)
          .lineTo(x0 + rad, y1).quadraticCurveTo(x0, y1, x0, y1 - rad)
          .lineTo(x0, y0 + rad).quadraticCurveTo(x0, y0, x0 + rad, y0)
          .lineTo(cx - gap, y0)
          .lineWidth(S(0.0011)).strokeColor("#d6b262", 0.62).stroke().restore();
        txt(pl.title, cx, y0 + tSize * 0.36, tSize, GOLD_HEX, { spacing: tSp, bold: true });
        for (const sx of [-1, 1]) diamond(cx + sx * (gap - S(0.012)), y0, S(0.0035));

        for (const c of pl.cols) {
          const list = c.rows === "coords" ? rows.left : rows.right;
          list.forEach((r, i) => {
            const y = Y(pl.rowTop + i * rw.h);
            txt(r.label, X(c.x), y, S(rw.labelSize), GOLD_HEX, { align: "left", spacing: S(0.0016), opacity: 0.82 });
            let vs = S(rw.valueSize);
            while (vs > S(rw.valueSize) * 0.7 && widthOf(r.value, vs, S(0.0012)) > S(c.w)) vs -= 0.1;
            txt(r.value, X(c.x), y + Y(rw.valueDy), vs, "#f3ecd8", { align: "left", spacing: S(0.0012) });
          });
        }

        if (pl.medallion) {
          const my = (y0 + y1) / 2, mr = S(pl.medallion);
          doc.save().circle(cx, my, mr).fillColor("#0a0906", 0.85).fill().restore();
          doc.save().circle(cx, my, mr).lineWidth(S(0.0012)).strokeColor("#d6b262", 0.62).stroke().restore();
          doc.save().circle(cx, my, mr * 0.86).lineWidth(S(0.0006)).strokeColor("#d6b262", 0.62).stroke().restore();
          doc.save().lineWidth(S(0.0006)).strokeColor("#d6b262", 0.45);
          for (let i = 0; i < 48; i++) {
            const a = (i / 48) * Math.PI * 2, r1 = mr * 0.86, r2 = mr * (i % 4 === 0 ? 0.78 : 0.82);
            doc.moveTo(cx + Math.cos(a) * r1, my + Math.sin(a) * r1).lineTo(cx + Math.cos(a) * r2, my + Math.sin(a) * r2);
          }
          doc.stroke().restore();
          compass(cx, my, mr * 0.62);
        }
      }

      /* ── Seal (models whose artwork has no emblem) ── */
      if (L.seal) {
        const cx = X(L.seal.cx), cy = Y(L.seal.cy), r = S(L.seal.r);
        const bg = doc.radialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
        bg.stop(0, "#3a2c12", 0.95).stop(1, "#120e06", 0.95);
        doc.save().circle(cx, cy, r).fill(bg).restore();
        const rg = doc.linearGradient(cx - r, cy - r, cx + r, cy + r);
        rg.stop(0, GOLD_LIGHT).stop(0.5, GOLD_HEX).stop(1, GOLD_DEEP);
        doc.save().circle(cx, cy, r * 0.97).lineWidth(S(0.0022)).stroke(rg).restore();
        doc.save().circle(cx, cy, r * 0.79).lineWidth(S(0.0009)).stroke(rg).restore();

        const fsz = r * 0.165, tr = r * 0.88;
        const font = hasCinzel ? "Cinzel" : "Times-Bold";
        const arcText = (s: string, centre: number, top: boolean) => {
          doc.font(font).fontSize(fsz);
          const chars = [...s];
          const widths = chars.map(c => doc.widthOfString(c) + fsz * 0.12);
          const total = widths.reduce((a, b) => a + b, 0);
          let ang = centre + (top ? -1 : 1) * (total / tr) / 2;
          chars.forEach((c, i) => {
            const step = widths[i] / tr;
            const a = ang + (top ? 1 : -1) * step / 2;
            const px = cx + Math.cos(a) * tr, py = cy + Math.sin(a) * tr;
            const rot = ((top ? a + Math.PI / 2 : a - Math.PI / 2) * 180) / Math.PI;
            const cw = doc.widthOfString(c);
            doc.save().translate(px, py).rotate(rot)
              .fillColor(GOLD_HEX).strokeColor(GOLD_HEX).lineWidth(fsz * 0.02)
              .text(c, -cw / 2, fsz * 0.35, { lineBreak: false, baseline: "alphabetic", fill: true, stroke: true })
              .restore();
            ang += (top ? 1 : -1) * step;
          });
        };
        arcText(SEAL_TOP, -Math.PI / 2, true);
        arcText(SEAL_BOTTOM, Math.PI / 2, false);
        for (const a of [Math.PI, 0]) diamond(cx + Math.cos(a) * tr, cy + Math.sin(a) * tr, r * 0.045);
        compass(cx, cy, r * 0.6);
      }

      /* ── QR code → public lookup page ── */
      {
        const base = process.env.NEXT_PUBLIC_APP_URL || "https://starnomina.com";
        const q = qrMatrix(lookupUrl(data.code, base));
        const s = S(L.qr.size), x = X(L.qr.cx) - s / 2, y = Y(L.qr.cy) - s / 2, pad = s * 0.08;
        doc.save().roundedRect(x - pad, y - pad, s + pad * 2, s + pad * 2, S(0.004)).fillColor("#f4ead0").fill().restore();
        const m = s / q.size;
        doc.save().fillColor("#0b0b12");
        for (let yy = 0; yy < q.size; yy++) for (let xx = 0; xx < q.size; xx++) {
          if (q.dark(xx, yy)) doc.rect(x + xx * m, y + yy * m, m + 0.05, m + 0.05);
        }
        doc.fill().restore();
        txt("VÉRIFIER L'ÉTOILE", X(L.qr.cx), y + s + pad + Y(0.0115), S(0.0078), GOLD_HEX, { spacing: S(0.0016), opacity: 0.82 });
      }

      /* ── Date pill ── */
      if (L.date) {
        const ds = fmtDateFr(data.dateIso);
        if (ds) {
          const size = S(L.date.size), sp = S(L.date.spacing);
          const pw = widthOf(ds, size, sp) + S(0.07), ph = Y(0.027);
          const px = X(0.5) - pw / 2, py = Y(L.date.y) - ph / 2;
          doc.save().roundedRect(px, py, pw, ph, S(0.006)).fillColor("#03040a", 0.7).fill().restore();
          doc.save().roundedRect(px, py, pw, ph, S(0.006)).lineWidth(S(0.0011)).strokeColor("#d6b262", 0.62).stroke().restore();
          doc.save().roundedRect(px + S(0.003), py + S(0.003), pw - S(0.006), ph - S(0.006), S(0.004))
            .lineWidth(S(0.0006)).strokeColor("#d6b262", 0.28).stroke().restore();
          txt(ds, X(0.5), Y(L.date.y) + size * 0.36, size, GOLD_HEX, { spacing: sp, bold: true });
        }
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

/* ════════════════════════════════════════════════════════════
   Binary Star Premium Card  (Landscape A5 — 595 × 420 pt)
   A beautiful keepsake card with the twin-star image,
   both star names, and a personal message.
   Only generated for binary star packages.
   ════════════════════════════════════════════════════════════ */
export async function generateBinaryCardPDF(reg: RegistrationWithStar): Promise<Buffer | null> {
  if (reg.packageType !== "binary" || !reg.secondStarName) return null;

  return new Promise((resolve, reject) => {
    try {
      const c = getDesignColors(reg.certificateDesign);
      const W = 595, H = 420; // Landscape A5
      const CX = W / 2;
      const gold = c.accent;
      const goldDim = c.sub;

      const doc = new PDFDocument({
        size: [W, H],
        margins: { top: 0, bottom: 0, left: 0, right: 0 },
        info: {
          Title: `Binary Star Card - ${reg.starName} & ${reg.secondStarName}`,
          Author: "StarNomina",
          Subject: "Binary Star Premium Keepsake Card",
        },
      });

      const chunks: Buffer[] = [];
      doc.on("data", (chunk: Buffer) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      // Register Arabic fonts
      registerAmiriFonts(doc);
      registerCinzel(doc);

      /* ── Background: twin-star image full bleed ── */
      const twinBgPath = publicPath("media/twin-star-system.png");
      if (fs.existsSync(twinBgPath)) {
        doc.image(twinBgPath, 0, 0, { width: W, height: H });
      } else {
        const bg = doc.linearGradient(0, 0, W, H);
        bg.stop(0, "#050520"); bg.stop(0.5, "#0a0a30"); bg.stop(1, "#050518");
        doc.rect(0, 0, W, H).fill(bg);
      }

      // Dark cinematic overlay for text readability
      doc.save();
      doc.rect(0, 0, W, H).fillColor("#000000", 0.45).fill();
      doc.restore();

      /* ── Elegant border ── */
      const bm = 14;
      doc.save();
      doc.strokeColor(gold).strokeOpacity(0.25).lineWidth(0.6);
      doc.rect(bm, bm, W - bm * 2, H - bm * 2).stroke();
      doc.strokeOpacity(0.1).lineWidth(0.3);
      doc.rect(bm + 4, bm + 4, W - bm * 2 - 8, H - bm * 2 - 8).stroke();
      // Corner ornaments
      const cs = 10;
      [[bm, bm], [W - bm, bm], [bm, H - bm], [W - bm, H - bm]].forEach(([cx, cy]) => {
        doc.strokeOpacity(0.35).lineWidth(0.5);
        doc.moveTo(cx, cy - cs).lineTo(cx, cy).lineTo(cx + (cx < CX ? cs : -cs), cy).stroke();
      });
      doc.restore();

      /* ── Top: brand + label ── */
      let y = 28;
      doc.save().fillOpacity(0.4);
      doc.font("Helvetica-Bold").fontSize(6).fillColor(gold)
        .text("S T A R 4 Y O U", 0, y, { align: "center", width: W, characterSpacing: 3 });
      doc.restore();

      y += 14;
      doc.strokeColor(gold).strokeOpacity(0.15).lineWidth(0.3);
      doc.moveTo(CX - 80, y).lineTo(CX + 80, y).stroke();

      y += 10;
      doc.save().fillOpacity(0.5);
      doc.font("Helvetica-Bold").fontSize(7).fillColor(gold)
        .text("BINARY STAR KEEPSAKE CARD", 0, y, { align: "center", width: W, characterSpacing: 2.5 });
      doc.restore();

      /* ── Star names — centrepiece ── */
      y += 30;
      const name1 = reg.starName || "Star One";
      const name2 = reg.secondStarName || "Star Two";
      const combinedLen = name1.length + name2.length;
      let nameSize = 36;
      if (combinedLen > 16) nameSize = 30;
      if (combinedLen > 24) nameSize = 24;

      drawGoldLeafText(doc, name1, 0, y, nameSize, W, { characterSpacing: hasArabic(name1) ? 0 : 2, baseColor: c.accent, glowColor: c.accent2, highlightColor: c.accent2 });
      y += nameSize * 0.9;

      doc.font("Times-Italic").fontSize(18).fillColor(gold)
        .text("&", 0, y, { align: "center", width: W });
      y += 22;

      drawGoldLeafText(doc, name2, 0, y, nameSize, W, { characterSpacing: hasArabic(name2) ? 0 : 2, baseColor: c.accent, glowColor: c.accent2, highlightColor: c.accent2 });
      y += nameSize * 0.9;

      // Decorative divider
      doc.save();
      doc.strokeColor(gold).strokeOpacity(0.35).lineWidth(0.8);
      doc.moveTo(CX - 100, y).lineTo(CX + 100, y).stroke();
      const dd = 3;
      doc.fillColor(gold).fillOpacity(0.4);
      doc.moveTo(CX, y - dd).lineTo(CX + dd, y).lineTo(CX, y + dd).lineTo(CX - dd, y).closePath().fill();
      doc.restore();

      /* ── Dedication ── */
      if (reg.dedicatedTo) {
        y += 14;
        doc.font(pickFont(reg.dedicatedTo, "Times-Italic")).fontSize(12).fillColor("#cccccc")
          .text(`Dedicated to ${bidiReverse(reg.dedicatedTo)}`, 0, y, { align: "center", width: W });
        y += 16;
      } else {
        y += 16;
      }

      /* ── Personal message — the heart of the card ── */
      if (reg.personalMessage) {
        const msgW = W - 100;
        const msgX = CX - msgW / 2;

        doc.save();
        doc.fillColor("#ffffff").fillOpacity(0.03);
        doc.roundedRect(msgX, y, msgW, 56, 6).fill();
        doc.strokeColor(gold).strokeOpacity(0.12).lineWidth(0.3);
        doc.roundedRect(msgX, y, msgW, 56, 6).stroke();
        doc.restore();

        // Opening quote
        doc.save().fillOpacity(0.12);
        doc.font("Times-Bold").fontSize(24).fillColor(gold);
        doc.text("\u201C", msgX + 8, y + 2, { lineBreak: false });
        doc.restore();

        doc.font(pickFont(reg.personalMessage, "Times-Italic")).fontSize(12).fillColor("#e8e4d0")
          .text(bidiReverse(reg.personalMessage), msgX + 14, y + 12, { align: "center", width: msgW - 28 });

        y += 64;
      }

      /* ── Occasion phrase ── */
      if (reg.occasion) {
        const phrase = occasionPhrase(reg.occasion, reg.dedicatedTo ?? undefined);
        doc.font(pickFont(phrase, "Times-Italic")).fontSize(9).fillColor(gold)
          .text(phrase, 60, y, { align: "center", width: W - 120 });
      }

      /* ── Bottom: compact info ── */
      const botY = H - 56;

      if (reg.dedicationDate) {
        const dDate = new Date(reg.dedicationDate);
        if (!isNaN(dDate.getTime())) {
          doc.font("Helvetica-Bold").fontSize(9).fillColor("#d0d0d0")
            .text(dDate.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }), 0, botY, { align: "center", width: W });
        }
      }

      // Coordinates
      const coordText = reg.secondStar
        ? `${name1}: RA ${reg.star.ra.toFixed(2)}h  Dec ${reg.star.dec.toFixed(2)}deg   |   ${name2}: RA ${reg.secondStar.ra.toFixed(2)}h  Dec ${reg.secondStar.dec.toFixed(2)}deg`
        : `RA ${reg.star.ra.toFixed(4)}h  |  Dec ${reg.star.dec.toFixed(4)}deg`;
      doc.font("Helvetica").fontSize(6).fillColor("#777777")
        .text(coordText, 0, botY + 14, { align: "center", width: W });

      // Code + footer
      doc.font("Courier-Bold").fontSize(8).fillColor(goldDim)
        .text(reg.registrationCode, 0, botY + 26, { align: "center", width: W });
      doc.font("Helvetica").fontSize(5).fillColor("#555555")
        .text(`\u00A9 ${new Date().getFullYear()} StarNomina  \u2014  Two stars, one love, forever in the cosmos`, 0, botY + 38, { align: "center", width: W });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}


/* ═══════════════════════════════════════════════════════════
   Keepsake Card — Premium gift card for ALL packages
   Binary → twin-star-system.png (dual names)
   Standard/Constellation → Gemini_Generated_Image_l11h4jl11h4jl11h.png
   ═══════════════════════════════════════════════════════════ */

export async function generateKeepsakeCardPDF(reg: RegistrationWithStar): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const c = getDesignColors(reg.certificateDesign);
      const W = 595, H = 420; // Landscape A5
      const CX = W / 2;
      const gold = c.accent;
      const goldDim = c.sub;
      const isBinary = reg.packageType === "binary" && !!reg.secondStarName;

      const doc = new PDFDocument({
        size: [W, H],
        margins: { top: 0, bottom: 0, left: 0, right: 0 },
        info: {
          Title: isBinary
            ? `Binary Star Card - ${reg.starName} & ${reg.secondStarName}`
            : `Star Keepsake Card - ${reg.starName}`,
          Author: "StarNomina",
          Subject: "Premium Keepsake Card",
        },
      });

      const chunks: Buffer[] = [];
      doc.on("data", (chunk: Buffer) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      // Register Arabic fonts
      registerAmiriFonts(doc);
      registerCinzel(doc);

      /* ── Background image ── */
      const bgPath = isBinary
        ? publicPath("media/twin-star-system.png")
        : publicPath("media/Gemini_Generated_Image_l11h4jl11h4jl11h.png");

      if (fs.existsSync(bgPath)) {
        doc.image(bgPath, 0, 0, { width: W, height: H });
      } else {
        const bg = doc.linearGradient(0, 0, W, H);
        bg.stop(0, "#050520"); bg.stop(0.5, "#0a0a30"); bg.stop(1, "#050518");
        doc.rect(0, 0, W, H).fill(bg);
      }

      // Dark cinematic overlay
      doc.save();
      doc.rect(0, 0, W, H).fillColor("#000000", 0.45).fill();
      doc.restore();

      /* ── Elegant border ── */
      const bm = 14;
      doc.save();
      doc.strokeColor(gold).strokeOpacity(0.25).lineWidth(0.6);
      doc.rect(bm, bm, W - bm * 2, H - bm * 2).stroke();
      doc.strokeOpacity(0.1).lineWidth(0.3);
      doc.rect(bm + 4, bm + 4, W - bm * 2 - 8, H - bm * 2 - 8).stroke();
      const cs = 10;
      [[bm, bm], [W - bm, bm], [bm, H - bm], [W - bm, H - bm]].forEach(([cx, cy]) => {
        doc.strokeOpacity(0.35).lineWidth(0.5);
        doc.moveTo(cx, cy - cs).lineTo(cx, cy).lineTo(cx + (cx < CX ? cs : -cs), cy).stroke();
      });
      doc.restore();

      /* ── Top: brand + label ── */
      let y = 28;
      doc.save().fillOpacity(0.4);
      doc.font("Helvetica-Bold").fontSize(6).fillColor(gold)
        .text("S T A R 4 Y O U", 0, y, { align: "center", width: W, characterSpacing: 3 });
      doc.restore();

      y += 14;
      doc.strokeColor(gold).strokeOpacity(0.15).lineWidth(0.3);
      doc.moveTo(CX - 80, y).lineTo(CX + 80, y).stroke();

      y += 10;
      const cardLabel = isBinary
        ? "BINARY STAR KEEPSAKE CARD"
        : reg.packageType === "constellation"
          ? "CONSTELLATION STAR KEEPSAKE CARD"
          : "STAR KEEPSAKE CARD";
      doc.save().fillOpacity(0.5);
      doc.font("Helvetica-Bold").fontSize(7).fillColor(gold)
        .text(cardLabel, 0, y, { align: "center", width: W, characterSpacing: 2.5 });
      doc.restore();

      /* ── Star name(s) — centrepiece ── */
      y += 30;
      const name1 = reg.starName || "My Star";

      if (isBinary) {
        const name2 = reg.secondStarName || "Star Two";
        const combinedLen = name1.length + name2.length;
        let nameSize = 36;
        if (combinedLen > 16) nameSize = 30;
        if (combinedLen > 24) nameSize = 24;

        drawGoldLeafText(doc, name1, 0, y, nameSize, W, { characterSpacing: hasArabic(name1) ? 0 : 2, baseColor: c.accent, glowColor: c.accent2, highlightColor: c.accent2 });
        y += nameSize * 0.9;

        doc.font("Times-Italic").fontSize(18).fillColor(gold)
          .text("&", 0, y, { align: "center", width: W });
        y += 22;

        drawGoldLeafText(doc, name2, 0, y, nameSize, W, { characterSpacing: hasArabic(name2) ? 0 : 2, baseColor: c.accent, glowColor: c.accent2, highlightColor: c.accent2 });
        y += nameSize * 0.9;

        // Elegant double underline (certificate style)
        doc.font(pickCinzel(name1)).fontSize(nameSize);
        const maxNameW2 = Math.max(doc.widthOfString(name1.toUpperCase()), doc.widthOfString(name2.toUpperCase()));
        const lineW2 = Math.min(maxNameW2 * 1.2, W * 0.7);
        doc.moveTo(CX - lineW2 / 2, y).lineTo(CX + lineW2 / 2, y)
          .lineWidth(1.5).strokeColor(c.accent, 0.5).stroke();
        doc.moveTo(CX - lineW2 / 2, y + 3).lineTo(CX + lineW2 / 2, y + 3)
          .lineWidth(0.5).strokeColor(c.accent, 0.2).stroke();
        y += 10;
      } else {
        let nameSize = 42;
        if (name1.length > 14) nameSize = 34;
        if (name1.length > 20) nameSize = 28;

        drawGoldLeafText(doc, name1, 0, y, nameSize, W, { characterSpacing: hasArabic(name1) ? 0 : 3, baseColor: c.accent, glowColor: c.accent2, highlightColor: c.accent2 });
        y += nameSize + 4;

        // Elegant double underline (certificate style)
        doc.font(pickCinzel(name1)).fontSize(nameSize);
        const nameW1 = Math.min(doc.widthOfString(name1.toUpperCase()), W * 0.7);
        doc.moveTo(CX - nameW1 / 2, y).lineTo(CX + nameW1 / 2, y)
          .lineWidth(1.5).strokeColor(c.accent, 0.5).stroke();
        doc.moveTo(CX - nameW1 / 2, y + 3).lineTo(CX + nameW1 / 2, y + 3)
          .lineWidth(0.5).strokeColor(c.accent, 0.2).stroke();
        y += 12;

        if (reg.star.constellation) {
          doc.font("Times-Italic").fontSize(13).fillColor(gold)
            .text(`in ${constellationFullName(reg.star.constellation)}`, 0, y, { align: "center", width: W });
          y += 18;
        }
      }

      y += 6;

      /* ── Dedication ── */
      if (reg.dedicatedTo) {
        y = Math.max(y, 240); // push below the centre star in the background
        y += 6;
        doc.font(pickFont(reg.dedicatedTo, "Times-Italic")).fontSize(12).fillColor("#cccccc")
          .text(`Dedicated to ${bidiReverse(reg.dedicatedTo)}`, 0, y, { align: "center", width: W });
        y += 16;
      } else {
        y = Math.max(y, 240);
        y += 8;
      }

      /* ── Combined panel: personal message + occasion + inspirational quote ── */
      {
        const keepsakeQuotes = [
          "Even when the night is darkest, your star keeps shining — unwavering, eternal, yours.",
          "Somewhere above the clouds, a light bears your name and whispers it to the universe each night.",
          "The cosmos wrote your story in starlight. This is the page where it begins.",
          "Stars don't fade — they wait. Yours has been waiting for you since the dawn of time.",
          "You are not small. You are a name etched into the infinite canvas of the sky.",
          "Every great love, every bold dream, every quiet hope — the stars remember them all.",
          "Look up on the clearest night and know: one of those lights is yours, forever.",
          "They say we are made of stardust. Now, a star is made of you.",
          "Across galaxies and centuries, this star carries your name into eternity.",
          "A thousand years from now, this star will still glow — still yours, still beautiful, still shining.",
          "Some gifts are fleeting. This one burns bright for billions of years — just like the love behind it.",
          "In all the vastness of space, one light was chosen to carry your name. This is it.",
        ];

        const hasMsg = !!reg.personalMessage;
        const hasOccasion = !!reg.occasion;
        const showQuote = !isBinary;
        const occasionText = hasOccasion ? occasionPhrase(reg.occasion!, reg.dedicatedTo ?? undefined) : "";
        const quoteText = showQuote ? keepsakeQuotes[Math.floor(Math.random() * keepsakeQuotes.length)] : "";

        // Calculate panel height based on content
        let panelH = 10; // top padding
        if (hasMsg) panelH += 22;
        if (hasMsg && (hasOccasion || showQuote)) panelH += 8; // separator gap
        if (hasOccasion) panelH += 14;
        if (showQuote) panelH += 18;
        panelH += 8; // bottom padding

        const panelW = W - 80;
        const panelX = CX - panelW / 2;
        const panelY = H - panelH - 58;

        // Date badge — elegant capsule just above the quote panel
        if (reg.dedicationDate) {
          const dDate = new Date(reg.dedicationDate);
          if (!isNaN(dDate.getTime())) {
            const dateStr = dDate.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
            const badgeW = 180;
            const badgeH = 18;
            const badgeX = CX - badgeW / 2;
            const badgeY = panelY - badgeH - 8;

            doc.save();
            doc.fillColor("#ffffff").fillOpacity(0.05);
            doc.roundedRect(badgeX, badgeY, badgeW, badgeH, 9).fill();
            doc.strokeColor(gold).strokeOpacity(0.2).lineWidth(0.4);
            doc.roundedRect(badgeX, badgeY, badgeW, badgeH, 9).stroke();
            doc.restore();

            doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#e0d8c8")
              .text(dateStr, badgeX, badgeY + 4, { align: "center", width: badgeW });
          }
        }

        // Transparent framed panel
        doc.save();
        doc.fillColor("#ffffff").fillOpacity(0.04);
        doc.roundedRect(panelX, panelY, panelW, panelH, 6).fill();
        doc.strokeColor(gold).strokeOpacity(0.18).lineWidth(0.4);
        doc.roundedRect(panelX, panelY, panelW, panelH, 6).stroke();
        doc.restore();

        // Opening & closing quote marks
        doc.save().fillOpacity(0.15);
        doc.font("Times-Bold").fontSize(20).fillColor(gold);
        doc.text("\u201C", panelX + 8, panelY + 2, { lineBreak: false });
        doc.text("\u201D", panelX + panelW - 22, panelY + panelH - 18, { lineBreak: false });
        doc.restore();

        let textY = panelY + 10;

        // Personal message (cream, larger)
        if (hasMsg) {
          doc.font(pickFont(reg.personalMessage!, "Times-Italic")).fontSize(11).fillColor("#e8e4d0")
            .text(bidiReverse(reg.personalMessage!), panelX + 18, textY, { align: "center", width: panelW - 36 });
          textY += 22;

          // Subtle separator line if more content follows
          if (hasOccasion || showQuote) {
            doc.save();
            doc.strokeColor(gold).strokeOpacity(0.12).lineWidth(0.3);
            doc.moveTo(CX - 60, textY).lineTo(CX + 60, textY).stroke();
            doc.restore();
            textY += 8;
          }
        }

        // Occasion phrase (gold, bold italic)
        if (hasOccasion) {
          doc.font(pickFont(occasionText, "Times-BoldItalic")).fontSize(9).fillColor(gold)
            .text(occasionText, panelX + 18, textY, { align: "center", width: panelW - 36 });
          textY += 14;
        }

        // Inspirational quote (cream, italic, smaller)
        if (showQuote) {
          doc.font("Times-Italic").fontSize(8).fillColor("#d4cdb8")
            .text(quoteText, panelX + 18, textY, { align: "center", width: panelW - 36, lineGap: 2 });
        }
      }

      /* ── Bottom info ── */
      const botY = H - 56;

      let coordText: string;
      if (isBinary && reg.secondStar) {
        coordText = `${name1}: RA ${reg.star.ra.toFixed(2)}h  Dec ${reg.star.dec.toFixed(2)}deg   |   ${reg.secondStarName}: RA ${reg.secondStar.ra.toFixed(2)}h  Dec ${reg.secondStar.dec.toFixed(2)}deg`;
      } else {
        coordText = `RA ${reg.star.ra.toFixed(4)}h  |  Dec ${reg.star.dec.toFixed(4)}deg  |  Mag ${reg.star.mag.toFixed(2)}`;
      }
      doc.font("Helvetica").fontSize(6).fillColor("#777777")
        .text(coordText, 0, botY + 14, { align: "center", width: W });

      doc.font("Courier-Bold").fontSize(8).fillColor(goldDim)
        .text(reg.registrationCode, 0, botY + 26, { align: "center", width: W });

      const footerMsg = isBinary
        ? "Two stars, one love, forever in the cosmos"
        : "A name written in the stars, forever yours";
      doc.font("Helvetica").fontSize(5).fillColor("#555555")
        .text(`\u00A9 ${new Date().getFullYear()} StarNomina  \u2014  ${footerMsg}`, 0, botY + 38, { align: "center", width: W });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}
