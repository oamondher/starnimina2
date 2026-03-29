import PDFDocument from "pdfkit";
import path from "path";
import fs from "fs";
import type { Registration, Star } from "@prisma/client";
import { occasionPhrase, getCertBgSrc } from "@/lib/packages";
import { prisma } from "@/lib/prisma";

type RegistrationWithStar = Registration & { star: Star; secondStar?: Star | null };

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
  // Route to premium certificate if premium background is selected
  const regBg = (reg as { certificateBg?: string }).certificateBg;
  if (regBg === "premium") {
    return generatePremiumCertificatePDF(reg);
  }

  return new Promise(async (resolve, reject) => {
    try {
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
          Author: "Star4you",
          Subject: "Official Star Registration Certificate",
        },
      });

      const chunks: Buffer[] = [];
      doc.on("data", (chunk: Buffer) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      const W = pageW;
      const H = pageH;
      const CX = W / 2;

      // Register Arabic fonts
      registerAmiriFonts(doc);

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
      drawPdfFrame(doc, W, H, frameType, "#e0e0e0");

      // ═══ HEADER ═══
      let y = H * 0.06;

      doc.font("Helvetica-Bold").fontSize(W * 0.028)
        .fillColor("#e0e0e0", 0.9)
        .text("C E R T I F I C A T E", 0, y, { align: "center", width: W, characterSpacing: 2 });

      y += H * 0.028;
      doc.font("Helvetica").fontSize(W * 0.016)
        .fillColor("#ffffff", 0.6)
        .text("OF STAR REGISTRATION", 0, y, { align: "center", width: W, characterSpacing: 1 });

      // Ornamental line
      y += H * 0.02;
      doc.moveTo(CX - W * 0.22, y).lineTo(CX + W * 0.22, y)
        .lineWidth(1).strokeColor("#e0e0e0", 0.5).stroke();
      // Center diamond
      doc.save();
      doc.moveTo(CX, y - 3).lineTo(CX + 3, y).lineTo(CX, y + 3).lineTo(CX - 3, y)
        .closePath().fillColor("#e0e0e0", 0.6).fill();
      doc.restore();

      // ═══ BRAND ═══
      y += H * 0.035;
      doc.font("Times-Bold").fontSize(W * 0.032)
        .fillColor("#e0e0e0")
        .text("★ Star4you ★", 0, y, { align: "center", width: W });

      y += H * 0.018;
      doc.font("Helvetica").fontSize(W * 0.011)
        .fillColor("#a0a0a0", 0.65)
        .text("INTERNATIONAL STAR REGISTRY", 0, y, { align: "center", width: W, characterSpacing: 1 });

      // ═══ STAR NAME ═══
      y += H * 0.06;
      const isBinary = reg.packageType === "binary" && reg.secondStarName;

      if (isBinary) {
        // ── Binary: Two names with "&" and twin illustration ──
        const name1 = reg.starName || "Star One";
        const name2 = reg.secondStarName || "Star Two";
        const combinedLen = name1.length + name2.length;
        let fontSize = W * 0.048;
        if (combinedLen > 20) fontSize = W * 0.042;
        if (combinedLen > 30) fontSize = W * 0.034;

        doc.font(pickFont(name1, "Times-Bold")).fontSize(fontSize).fillColor("#ffffff");
        doc.text(bidiReverse(name1), 0, y, { align: "center", width: W });
        y += fontSize * 0.95;

        // "&" connector with decorative touches
        doc.font("Times-Italic").fontSize(W * 0.025).fillColor("#e0c080", 0.7);
        doc.text("&", 0, y, { align: "center", width: W });
        y += W * 0.03;

        doc.font(pickFont(name2, "Times-Bold")).fontSize(fontSize).fillColor("#ffffff");
        doc.text(bidiReverse(name2), 0, y, { align: "center", width: W });
        y += fontSize * 0.95;

        // Underline spanning both names
        const maxNameW = Math.max(doc.widthOfString(name1), doc.widthOfString(name2));
        const lineW = Math.min(maxNameW * 1.2, W * 0.7);
        doc.moveTo(CX - lineW / 2, y).lineTo(CX + lineW / 2, y)
          .lineWidth(1.5).strokeColor("#e0e0e0", 0.55).stroke();
        doc.moveTo(CX - lineW / 2, y + 3).lineTo(CX + lineW / 2, y + 3)
          .lineWidth(0.5).strokeColor("#e0e0e0", 0.25).stroke();

        // ── Binary label ──
        y += H * 0.015;
        doc.font("Helvetica-Bold").fontSize(W * 0.012).fillColor("#e0c080", 0.65);
        doc.text("BINARY STAR SYSTEM", 0, y, { align: "center", width: W, characterSpacing: 2 });


      } else {
        // ── Standard single star name ──
        const name = reg.starName || "Your Star";
        let fontSize = W * 0.065;
        if (name.length > 12) fontSize = W * 0.055;
        if (name.length > 20) fontSize = W * 0.042;
        if (name.length > 30) fontSize = W * 0.032;

        doc.font(pickFont(name, "Times-Bold")).fontSize(fontSize)
          .fillColor("#ffffff")
          .text(bidiReverse(name), 40, y, { align: "center", width: W - 80 });

        // Underline
        const nameWidth = Math.min(doc.widthOfString(name), W * 0.7);
        y += fontSize * 0.9;
        doc.moveTo(CX - nameWidth / 2, y).lineTo(CX + nameWidth / 2, y)
          .lineWidth(1.5).strokeColor("#e0e0e0", 0.55).stroke();
        doc.moveTo(CX - nameWidth / 2, y + 3).lineTo(CX + nameWidth / 2, y + 3)
          .lineWidth(0.5).strokeColor("#e0e0e0", 0.25).stroke();
      }

      // ═══ DEDICATION DATE — right after star name ═══
      if (reg.dedicationDate) {
        y += H * 0.020;
        const d = new Date(reg.dedicationDate);
        if (!isNaN(d.getTime())) {
          const dateStr = d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
          const dateFontSize = W * 0.020;
          doc.font("Helvetica-Bold").fontSize(dateFontSize);
          const dateTextW = doc.widthOfString(dateStr);
          const dateBoxW = dateTextW + W * 0.07;
          const dateBoxH = H * 0.038;
          const dateBoxX = CX - dateBoxW / 2;
          const dateBoxY = y;

          // Date box
          doc.save();
          doc.roundedRect(dateBoxX, dateBoxY, dateBoxW, dateBoxH, 4)
            .fillOpacity(0.06).fillColor("#e0c080").fill();
          doc.roundedRect(dateBoxX, dateBoxY, dateBoxW, dateBoxH, 4)
            .strokeOpacity(0.35).strokeColor("#e0c080").lineWidth(0.8).stroke();
          doc.restore();

          // "DEDICATION DATE" label
          doc.font("Helvetica-Bold").fontSize(W * 0.007)
            .fillColor("#888888", 0.6)
            .text("DEDICATION DATE", 0, dateBoxY + dateBoxH * 0.15, { align: "center", width: W, characterSpacing: 1.5 });

          // Date value
          doc.font("Helvetica-Bold").fontSize(dateFontSize)
            .fillColor("#f0e8d0", 0.95)
            .text(dateStr, 0, dateBoxY + dateBoxH * 0.48, { align: "center", width: W });

          y = dateBoxY + dateBoxH + H * 0.010;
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
        doc.text("This is to certify that the binary star system designated in the", 0, y, { align: "center", width: W });
        y += H * 0.022;
        doc.text("International Star Registry is hereby named as above.", 0, y, { align: "center", width: W });
      } else {
        doc.text("This is to certify that the star designated in the", 0, y, { align: "center", width: W });
        y += H * 0.022;
        doc.text("International Star Registry is hereby named as above.", 0, y, { align: "center", width: W });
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
            .fillOpacity(0.5).fillColor("#e0c080").fill()
            .restore();
          // Side accents
          doc.save()
            .rect(x, panelY + 6, 2, bPanelH - 12)
            .fillOpacity(0.5).fillColor("#e0e0e0").fill()
            .restore();
          doc.save()
            .rect(x + bPanelW - 2, panelY + 6, 2, bPanelH - 12)
            .fillOpacity(0.5).fillColor("#e0e0e0").fill()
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
        .fillOpacity(0.7).fillColor("#e0e0e0").fill()
        .restore();
      // Right edge accent bar
      doc.save()
        .rect(panelX + panelW - 2, panelY + 6, 2, panelH - 12)
        .fillOpacity(0.7).fillColor("#e0e0e0").fill()
        .restore();

      // Panel title
      let coordY = panelY + panelPadTop * 0.6;
      doc.font("Helvetica-Bold").fontSize(W * 0.014)
        .fillOpacity(1).fillColor("#e0e0e0")
        .text("--  STELLAR  COORDINATES  --", 0, coordY, { align: "center", width: W, characterSpacing: 1.5 });

      // Separator line under title
      coordY += H * 0.012;
      doc.moveTo(CX - panelW * 0.35, coordY).lineTo(CX + panelW * 0.35, coordY)
        .lineWidth(0.8).strokeOpacity(0.5).strokeColor("#e0e0e0").stroke();

      coordY += H * 0.012;

      // Draw each row (compact)
      const cIconX = panelX + W * 0.03;
      const cLabelX = panelX + W * 0.07;
      const cValueX = panelX + panelW - W * 0.04;

      for (const row of coordRows) {
        // Icon
        doc.font("Helvetica-Bold").fontSize(W * 0.015)
          .fillOpacity(1).fillColor("#e0e0e0")
          .text(row.icon, cIconX, coordY - 1, { width: W * 0.04 });

        // Label
        doc.font("Helvetica-Bold").fontSize(W * 0.010)
          .fillOpacity(0.8).fillColor("#a0a0a0")
          .text(row.label, cLabelX, coordY + 1, { width: W * 0.25, characterSpacing: 0.6 });

        // Value — bright monospace (compact)
        doc.font("Courier-Bold").fontSize(W * 0.015)
          .fillOpacity(1).fillColor("#ffffff")
          .text(row.value, cValueX - W * 0.25, coordY, { width: W * 0.25, align: "right" });

        coordY += rowH;
      }

      y = panelY + panelH + H * 0.015;
      } // close standard coordinates else block

      // ═══ DIVIDER ═══
      doc.moveTo(CX - W * 0.25, y).lineTo(CX + W * 0.25, y)
        .lineWidth(0.8).strokeOpacity(0.4).strokeColor("#e0e0e0").stroke();

      // ═══ PERSONAL MESSAGE — prominent monospace like registration code ═══
      if (reg.personalMessage) {
        y += H * 0.025;

        const msgText = `"${bidiReverse(reg.personalMessage)}"`;
        const msgFont = pickFont(reg.personalMessage, "Courier-Bold");
        const msgFontSize = W * 0.020;
        doc.font(msgFont).fontSize(msgFontSize);
        const msgH = doc.heightOfString(msgText, { width: W - 140 });

        // Message panel background
        const msgPanelW = W * 0.72;
        const msgPadY = H * 0.018;
        const msgPanelH = msgH + msgPadY * 2 + H * 0.016;
        const msgPanelX = CX - msgPanelW / 2;
        const msgPanelY = y;

        doc.save();
        doc.roundedRect(msgPanelX, msgPanelY, msgPanelW, msgPanelH, 6)
          .fillOpacity(0.06).fillColor("#e0c080").fill();
        doc.roundedRect(msgPanelX, msgPanelY, msgPanelW, msgPanelH, 6)
          .strokeOpacity(0.3).strokeColor("#e0c080").lineWidth(0.8).stroke();
        doc.restore();

        // "PERSONAL MESSAGE" label
        doc.font("Helvetica-Bold").fontSize(W * 0.008)
          .fillColor("#888888", 0.7)
          .text("PERSONAL MESSAGE", 0, msgPanelY + msgPadY * 0.4, { align: "center", width: W, characterSpacing: 2 });

        // Message text — bold, white like the star name
        doc.font(msgFont).fontSize(msgFontSize)
          .fillColor("#ffffff", 0.95)
          .text(msgText, 80, msgPanelY + msgPadY + H * 0.012, { align: "center", width: W - 160 });

        y = msgPanelY + msgPanelH + H * 0.01;
      }

      // ═══ OCCASION — personalized phrase ═══
      if (reg.occasion) {
        y += H * 0.015;
        const phrase = occasionPhrase(reg.occasion, reg.dedicatedTo ?? undefined);
        doc.font(pickFont(phrase, "Times-Italic")).fontSize(W * 0.015)
          .fillColor("#e0c080", 0.8)
          .text(phrase, 60, y, { align: "center", width: W - 120 });
        y += doc.heightOfString(phrase, { width: W - 120 }) + H * 0.005;
      }

      // ═══ BOTTOM SECTION ═══
      let botY = H * 0.76;

      // Package type
      const pkgName = reg.packageType === "binary" ? "Binary Star Certificate" :
        reg.packageType === "constellation" ? "Constellation Star Certificate" : "Standard Star Certificate";
      doc.font("Helvetica-Bold").fontSize(W * 0.01)
        .fillColor("#666666", 0.55)
        .text(pkgName.toUpperCase(), 0, botY, { align: "center", width: W, characterSpacing: 1 });

      // Registration code — prominent boxed display
      botY += H * 0.012;
      const codeBoxW = W * 0.42;
      const codeBoxH = H * 0.048;
      const codeBoxX = W / 2 - codeBoxW / 2;
      doc.save();
      doc.roundedRect(codeBoxX, botY, codeBoxW, codeBoxH, 4)
        .fillOpacity(0.06).fillColor("#e0c080").fill();
      doc.roundedRect(codeBoxX, botY, codeBoxW, codeBoxH, 4)
        .strokeOpacity(0.25).strokeColor("#e0c080").lineWidth(0.8).stroke();
      doc.restore();

      // Label
      doc.font("Helvetica-Bold").fontSize(W * 0.007)
        .fillColor("#888888", 0.6)
        .text("REGISTRATION CODE", 0, botY + codeBoxH * 0.18, { align: "center", width: W, characterSpacing: 1.5 });

      // Code value
      doc.font("Courier-Bold").fontSize(W * 0.024)
        .fillColor("#f0e0b0", 1)
        .text(reg.registrationCode, 0, botY + codeBoxH * 0.42, { align: "center", width: W });
      botY += codeBoxH + H * 0.01;

      // Registration date
      doc.font("Helvetica").fontSize(W * 0.013)
        .fillColor("#b0b0b0", 0.7)
        .text(`Registered on ${new Date(reg.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}`, 0, botY, { align: "center", width: W });

      // Signature line — centered
      botY += H * 0.022;
      doc.moveTo(CX - W * 0.12, botY).lineTo(CX + W * 0.12, botY)
        .lineWidth(0.5).strokeColor("#e0e0e0", 0.3).stroke();

      botY += H * 0.012;
      doc.font("Times-Italic").fontSize(W * 0.01)
        .fillColor("#666666", 0.5)
        .text("Authorized by the Star4you Registry", 0, botY, { align: "center", width: W });

      // ═══ LOGO — bottom-center seal ═══
      if (fs.existsSync(logoPath)) {
        const sealH = H * 0.09;
        doc.opacity(0.9);
        doc.image(logoPath, CX - sealH * 0.75, H * 0.875, { height: sealH });
        doc.opacity(1);
      }

      // ═══ FOOTER ═══
      const footY = H * 0.975;
      doc.font("Helvetica").fontSize(W * 0.007)
        .fillColor("#666666", 0.35)
        .text(`starnomina.tn  ·  All rights reserved  ·  © ${new Date().getFullYear()}`, 0, footY, { align: "center", width: W });

      // (Logo is drawn at top-left)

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
   The image already contains: logo, title, "Stellar Coordinates"
   header, signature, and decorative gold lines.
   ════════════════════════════════════════════════════════════ */
async function generatePremiumCertificatePDF(
  reg: RegistrationWithStar
): Promise<Buffer> {
  return new Promise(async (resolve, reject) => {
    try {
      const bgPath = publicPath("media/premium-cert-bg.jpeg");

      // Portrait A4
      const W = 595;
      const H = 842;
      const CX = W / 2;

      const doc = new PDFDocument({
        size: [W, H],
        margins: { top: 0, bottom: 0, left: 0, right: 0 },
        info: {
          Title: `Premium Star Certificate - ${reg.starName}`,
          Author: "Star4you",
          Subject: "Official Premium Star Registration Certificate",
        },
      });

      const chunks: Buffer[] = [];
      doc.on("data", (chunk: Buffer) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      // Register Arabic fonts
      registerAmiriFonts(doc);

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
      // existing design elements (logo, titles, borders, etc.)
      // ══════════════════════════════════════════════════════

      const isBinary = reg.packageType === "binary" && reg.secondStarName;

      // ═══ 1. STAR NAME — center area, large elegant text ═══
      // Positioned in the main empty space below "Certificate of Registration"
      let y = H * 0.295;

      if (isBinary) {
        const name1 = reg.starName || "Star One";
        const name2 = reg.secondStarName || "Star Two";
        const combinedLen = name1.length + name2.length;
        let fontSize = W * 0.055;
        if (combinedLen > 20) fontSize = W * 0.045;
        if (combinedLen > 30) fontSize = W * 0.035;

        doc.font(pickFont(name1, "Times-Bold")).fontSize(fontSize)
          .fillColor("#ffffff")
          .text(bidiReverse(name1), 0, y, { align: "center", width: W });
        y += fontSize * 1.1;

        doc.font("Times-Italic").fontSize(W * 0.022).fillColor("#d4a84c", 0.85)
          .text("&", 0, y, { align: "center", width: W });
        y += W * 0.028;

        doc.font(pickFont(name2, "Times-Bold")).fontSize(fontSize)
          .fillColor("#ffffff")
          .text(bidiReverse(name2), 0, y, { align: "center", width: W });
        y += fontSize * 1.1;
      } else {
        const name = reg.starName || "Your Star";
        let fontSize = W * 0.072;
        if (name.length > 12) fontSize = W * 0.06;
        if (name.length > 20) fontSize = W * 0.048;
        if (name.length > 30) fontSize = W * 0.036;

        doc.font(pickFont(name, "Times-Bold")).fontSize(fontSize)
          .fillColor("#ffffff")
          .text(bidiReverse(name), 40, y, { align: "center", width: W - 80 });
        y += fontSize * 1.2;
      }

      // ═══ 2. DEDICATED TO — below the star name ═══
      if (reg.dedicatedTo) {
        y += H * 0.012;
        const dedText = `Dedicated to ${bidiReverse(reg.dedicatedTo)}`;
        doc.font(pickFont(reg.dedicatedTo, "Times-Italic")).fontSize(W * 0.026)
          .fillColor("#e8d5a0", 0.9)
          .text(dedText, 0, y, { align: "center", width: W });
        y += H * 0.035;
      } else {
        y += H * 0.02;
      }

      // ═══ 3. PERSONAL MESSAGE — 1-2 lines, centered ═══
      if (reg.personalMessage) {
        const msgText = `"${bidiReverse(reg.personalMessage)}"`;
        const msgFont = pickFont(reg.personalMessage, "Times-Italic");
        doc.font(msgFont).fontSize(W * 0.02)
          .fillColor("#ffffff", 0.8)
          .text(msgText, 70, y, { align: "center", width: W - 140, lineGap: 2 });
        y += doc.heightOfString(msgText, { width: W - 140 }) + H * 0.025;
      }

      // ═══ 4. STELLAR COORDINATES — inside the existing box ═══
      // The pre-designed image has a "Stellar Coordinates" section title already.
      // We fill the data values in the box area below it.
      const coordY = H * 0.555;
      const coordLeftX = CX - W * 0.18;
      const coordValX = CX + W * 0.02;
      const coordRowH = H * 0.032;
      const coordLabelFont = "Helvetica-Bold";
      const coordValueFont = "Courier-Bold";
      const coordLabelSize = W * 0.015;
      const coordValueSize = W * 0.018;

      const coordData: { label: string; value: string }[] = [];

      if (isBinary && reg.secondStar) {
        // Show primary star coordinates
        coordData.push(
          { label: "RA:", value: raToHMS(reg.star.ra) },
          { label: "DEC:", value: decToDMS(reg.star.dec) },
          { label: "Distance:", value: reg.star.dist ? `${(reg.star.dist * 3.26).toFixed(1)} ly` : "—" },
          { label: "Constellation:", value: reg.star.constellation ? constellationFullName(reg.star.constellation) : "—" },
        );
      } else {
        coordData.push(
          { label: "RA:", value: raToHMS(reg.star.ra) },
          { label: "DEC:", value: decToDMS(reg.star.dec) },
          { label: "Distance:", value: reg.star.dist ? `${(reg.star.dist * 3.26).toFixed(1)} ly` : "—" },
          { label: "Constellation:", value: reg.star.constellation ? constellationFullName(reg.star.constellation) : "—" },
        );
      }

      let cY = coordY;
      for (const row of coordData) {
        // Label (gold)
        doc.font(coordLabelFont).fontSize(coordLabelSize)
          .fillColor("#d4a84c", 0.95)
          .text(row.label, coordLeftX, cY, { width: W * 0.2 });

        // Value (white)
        doc.font(pickFont(row.value, coordValueFont)).fontSize(coordValueSize)
          .fillColor("#ffffff", 1)
          .text(row.value, coordValX, cY - 1, { width: W * 0.35 });

        cY += coordRowH;
      }

      // ═══ 5. DATE — bottom center ═══
      const dateY = H * 0.74;
      const dateStr = reg.dedicationDate
        ? new Date(reg.dedicationDate).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
        : new Date(reg.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

      doc.font("Helvetica-Bold").fontSize(W * 0.018)
        .fillColor("#e8d5a0", 0.9)
        .text(dateStr, 0, dateY, { align: "center", width: W });

      // ═══ REGISTRATION CODE — small, bottom area ═══
      const codeY = H * 0.78;
      doc.font("Helvetica-Bold").fontSize(W * 0.008)
        .fillColor("#888888", 0.6)
        .text("REGISTRATION CODE", 0, codeY, { align: "center", width: W, characterSpacing: 1.5 });

      doc.font("Courier-Bold").fontSize(W * 0.016)
        .fillColor("#d4a84c", 0.85)
        .text(reg.registrationCode, 0, codeY + H * 0.018, { align: "center", width: W });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

/* ════════════════════════════════════════════════════════════
   Star Map PDF  (Portrait A4 — 595 × 842 pt)
   Premium design with real neighboring stars, elegant panels
   ════════════════════════════════════════════════════════════ */
export async function generateStarMapPDF(reg: RegistrationWithStar): Promise<Buffer> {
  /* ── Fetch real neighboring stars from DB ── */
  const raRange = 2.5;   // hours
  const decRange = 25;   // degrees
  const neighbors = await prisma.star.findMany({
    where: {
      mag: { lte: 5.5 },
      ra:  { gte: reg.star.ra - raRange, lte: reg.star.ra + raRange },
      dec: { gte: reg.star.dec - decRange, lte: reg.star.dec + decRange },
      id:  { not: reg.star.id },
    },
    orderBy: { mag: "asc" },
    take: 60,
    select: { ra: true, dec: true, mag: true, properName: true, constellation: true, spect: true },
  });

  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: "A4",
        margins: { top: 0, bottom: 0, left: 0, right: 0 },
        info: {
          Title: `Star Map - ${reg.starName}`,
          Author: "Star4you",
          Subject: "Personalized Star Location Map",
        },
      });
      const chunks: Buffer[] = [];
      doc.on("data", (chunk: Buffer) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      const W = 595, H = 842;
      const CX = W / 2;
      const gold = "#c9a84c";
      const goldLight = "#e8d5a0";
      const goldDim = "#8a7535";

      // Register Arabic fonts
      registerAmiriFonts(doc);

      /* ── Background ── */
      const starmapBgPath = publicPath("media/starmapcoverpic.png");
      if (fs.existsSync(starmapBgPath)) {
        doc.image(starmapBgPath, 0, 0, { width: W, height: H });
      } else {
        const bgGrad = doc.linearGradient(0, 0, 0, H);
        bgGrad.stop(0, "#050518"); bgGrad.stop(0.5, "#030310"); bgGrad.stop(1, "#020208");
        doc.rect(0, 0, W, H).fill(bgGrad);
      }
      doc.rect(0, 0, W, H).fillColor("#000000", 0.45).fill();

      /* ── Outer elegant border ── */
      const bm = 18;
      doc.save();
      doc.strokeColor(gold).strokeOpacity(0.3).lineWidth(0.5);
      doc.rect(bm, bm, W - bm * 2, H - bm * 2).stroke();
      doc.strokeOpacity(0.12).lineWidth(0.3);
      doc.rect(bm + 5, bm + 5, W - bm * 2 - 10, H - bm * 2 - 10).stroke();
      // Corner ornaments
      const cs = 12;
      [[bm, bm], [W - bm, bm], [bm, H - bm], [W - bm, H - bm]].forEach(([cx, cy]) => {
        doc.strokeOpacity(0.4);
        doc.moveTo(cx, cy - cs).lineTo(cx, cy).lineTo(cx + (cx < CX ? cs : -cs), cy).stroke();
      });
      doc.restore();

      /* ════════ TOP HEADER ════════ */
      let y = 38;
      doc.save();
      doc.fillOpacity(0.5);
      doc.font("Helvetica-Bold").fontSize(7).fillColor(gold)
        .text("S T A R 4 Y O U", 0, y, { align: "center", width: W, characterSpacing: 3 });
      doc.fillOpacity(1);
      doc.restore();

      y += 20;
      // Decorative rule
      doc.strokeColor(gold).strokeOpacity(0.25).lineWidth(0.4);
      doc.moveTo(CX - 100, y).lineTo(CX + 100, y).stroke();
      doc.strokeOpacity(1);

      /* ════════ STAR NAME — large, centred, framed ════════ */
      y += 12;
      const isBinaryMap = reg.packageType === "binary" && reg.secondStarName && reg.secondStar;

      if (isBinaryMap) {
        // Binary: show both names with "&"
        const nameBoxH = 68 + (reg.dedicatedTo ? 16 : 0);
        doc.save();
        doc.fillColor(gold).fillOpacity(0.03);
        doc.rect(50, y - 4, W - 100, nameBoxH).fill();
        doc.strokeColor(gold).strokeOpacity(0.15).lineWidth(0.3);
        doc.rect(50, y - 4, W - 100, nameBoxH).stroke();
        doc.restore();

        doc.font(pickFont(reg.starName, "Times-Bold")).fontSize(22).fillColor("#ffffff")
          .text(bidiReverse(reg.starName.toUpperCase()), 0, y + 4, { align: "center", width: W, characterSpacing: hasArabic(reg.starName) ? 0 : 1 });
        doc.font("Times-Italic").fontSize(12).fillColor(gold)
          .text("&", 0, y + 26, { align: "center", width: W });
        doc.font(pickFont(reg.secondStarName!, "Times-Bold")).fontSize(22).fillColor("#ffffff")
          .text(bidiReverse(reg.secondStarName!.toUpperCase()), 0, y + 38, { align: "center", width: W, characterSpacing: hasArabic(reg.secondStarName!) ? 0 : 1 });

        // Binary badge
        doc.font("Helvetica-Bold").fontSize(6).fillColor(gold)
          .text("BINARY STAR SYSTEM", 0, y + 58, { align: "center", width: W, characterSpacing: 2 });

        if (reg.dedicatedTo) {
          doc.font(pickFont(reg.dedicatedTo, "Times-Italic")).fontSize(10).fillColor("#cccccc")
            .text(`Dedicated to ${bidiReverse(reg.dedicatedTo)}`, 0, y + 70, { align: "center", width: W });
        }

        y += nameBoxH + 12;
      } else {
        const nameBoxH = reg.dedicatedTo ? 52 : 38;
        // Subtle framed panel behind name
        doc.save();
        doc.fillColor(gold).fillOpacity(0.03);
        doc.rect(60, y - 4, W - 120, nameBoxH).fill();
        doc.strokeColor(gold).strokeOpacity(0.15).lineWidth(0.3);
        doc.rect(60, y - 4, W - 120, nameBoxH).stroke();
        doc.restore();

        doc.font(pickFont(reg.starName, "Times-Bold")).fontSize(28).fillColor("#ffffff")
          .text(bidiReverse(reg.starName.toUpperCase()), 0, y + 4, { align: "center", width: W, characterSpacing: hasArabic(reg.starName) ? 0 : 2 });

        if (reg.dedicatedTo) {
          doc.font(pickFont(reg.dedicatedTo, "Times-Italic")).fontSize(12).fillColor("#cccccc")
            .text(`Dedicated to ${bidiReverse(reg.dedicatedTo)}`, 0, y + 34, { align: "center", width: W });
        }

        y += nameBoxH + 12;
      }

      /* ════════ COORDINATES — elegant mini-panels ════════ */
      if (isBinaryMap && reg.secondStar) {
        // Binary: two rows of coordinate panels (Star 1 then Star 2)
        const bCoordPanelW = 120;
        const bCoordPanelH = 44;
        const bGap = 8;

        const drawCoordRow = (star: Star, starLabel: string, yPos: number) => {
          const data = [
            { label: "RIGHT ASCENSION", value: raToHMS(star.ra), sub: `${star.ra.toFixed(4)}h` },
            { label: "DECLINATION", value: decToDMS(star.dec), sub: `${star.dec.toFixed(4)}deg` },
            { label: "CONSTELLATION", value: constellationFullName(star.constellation), sub: star.constellation ?? "" },
            { label: "MAGNITUDE", value: star.mag.toFixed(2), sub: star.mag < 1 ? "Very Bright" : star.mag < 3 ? "Bright" : "Visible" },
          ];

          // Star label left
          doc.font("Helvetica-Bold").fontSize(6).fillColor(gold)
            .text(starLabel, 28, yPos + bCoordPanelH / 2 - 4, { width: 40, lineBreak: false });

          const rowTotalW = bCoordPanelW * 4 + bGap * 3;
          const rowStartX = CX - rowTotalW / 2 + 12;

          data.forEach((cd, i) => {
            const px = rowStartX + i * (bCoordPanelW + bGap);
            doc.save();
            doc.fillColor("#ffffff").fillOpacity(0.03);
            doc.rect(px, yPos, bCoordPanelW, bCoordPanelH).fill();
            doc.strokeColor(gold).strokeOpacity(0.12).lineWidth(0.3);
            doc.rect(px, yPos, bCoordPanelW, bCoordPanelH).stroke();
            doc.strokeOpacity(0.35).lineWidth(0.6);
            doc.moveTo(px, yPos).lineTo(px + bCoordPanelW, yPos).stroke();
            doc.restore();

            doc.font("Helvetica").fontSize(5).fillColor(goldDim)
              .text(cd.label, px + 6, yPos + 5, { width: bCoordPanelW - 12, characterSpacing: 0.6 });
            doc.font("Courier-Bold").fontSize(9).fillColor("#ffffff")
              .text(cd.value, px + 6, yPos + 15, { width: bCoordPanelW - 12 });
            doc.font("Helvetica").fontSize(5.5).fillColor("#666666")
              .text(cd.sub, px + 6, yPos + 28, { width: bCoordPanelW - 12 });
          });
        };

        drawCoordRow(reg.star, "STAR 1", y);
        y += bCoordPanelH + 6;
        drawCoordRow(reg.secondStar, "STAR 2", y);
        y += bCoordPanelH + 14;
      } else {
      const coordPanelW = 115;
      const coordPanelH = 42;
      const gap = 10;
      const totalW = coordPanelW * 4 + gap * 3;
      const startX = CX - totalW / 2;

      const coordData = [
        { label: "RIGHT ASCENSION", value: raToHMS(reg.star.ra), sub: `${reg.star.ra.toFixed(4)}h` },
        { label: "DECLINATION", value: decToDMS(reg.star.dec), sub: `${reg.star.dec.toFixed(4)}°` },
        { label: "CONSTELLATION", value: constellationFullName(reg.star.constellation), sub: reg.star.constellation ?? "" },
        { label: "MAGNITUDE", value: reg.star.mag.toFixed(2), sub: reg.star.mag < 1 ? "Very Bright" : reg.star.mag < 3 ? "Bright" : "Visible" },
      ];

      coordData.forEach((cd, i) => {
        const px = startX + i * (coordPanelW + gap);
        // Panel bg
        doc.save();
        doc.fillColor("#ffffff").fillOpacity(0.03);
        doc.rect(px, y, coordPanelW, coordPanelH).fill();
        doc.strokeColor(gold).strokeOpacity(0.12).lineWidth(0.3);
        doc.rect(px, y, coordPanelW, coordPanelH).stroke();
        // Top accent line
        doc.strokeOpacity(0.35).lineWidth(0.6);
        doc.moveTo(px, y).lineTo(px + coordPanelW, y).stroke();
        doc.restore();

        doc.font("Helvetica").fontSize(5.5).fillColor(goldDim)
          .text(cd.label, px + 8, y + 6, { width: coordPanelW - 16, characterSpacing: 0.8 });
        doc.font("Courier-Bold").fontSize(10).fillColor("#ffffff")
          .text(cd.value, px + 8, y + 16, { width: coordPanelW - 16 });
        doc.font("Helvetica").fontSize(6).fillColor("#666666")
          .text(cd.sub, px + 8, y + 30, { width: coordPanelW - 16 });
      });

      y += coordPanelH + 18;
      } // close standard coordinates else block

      /* ════════ SKY MAP — large centred circle ════════ */
      const mapCY = y + (isBinaryMap ? 148 : 168);
      const R = isBinaryMap ? 138 : 158;

      // Map disc background
      doc.save();
      const discGrad = doc.radialGradient(CX, mapCY, 0, CX, mapCY, R);
      discGrad.stop(0, "#0c0c24"); discGrad.stop(0.7, "#080818"); discGrad.stop(1, "#050510");
      doc.circle(CX, mapCY, R).fill(discGrad);
      doc.restore();

      // Map border — double ring
      doc.save();
      doc.strokeColor(gold).strokeOpacity(0.5).lineWidth(1.2);
      doc.circle(CX, mapCY, R).stroke();
      doc.strokeOpacity(0.15).lineWidth(0.4);
      doc.circle(CX, mapCY, R + 5).stroke();
      doc.restore();

      // Declination rings (concentric)
      doc.save();
      doc.strokeOpacity(0.06).lineWidth(0.3).strokeColor("#ffffff");
      [0.2, 0.4, 0.6, 0.8].forEach(ratio => {
        doc.circle(CX, mapCY, R * ratio).stroke();
      });
      doc.restore();

      // RA hour lines (12 radial lines, every 30°)
      doc.save();
      doc.strokeOpacity(0.05).lineWidth(0.3).strokeColor("#ffffff");
      for (let a = 0; a < 360; a += 30) {
        const rad = a * Math.PI / 180;
        doc.moveTo(CX, mapCY)
          .lineTo(CX + Math.cos(rad) * R, mapCY + Math.sin(rad) * R).stroke();
      }
      doc.restore();

      // Cross-hairs (brighter)
      doc.save();
      doc.strokeColor(gold).strokeOpacity(0.08).lineWidth(0.3);
      doc.moveTo(CX - R, mapCY).lineTo(CX + R, mapCY).stroke();
      doc.moveTo(CX, mapCY - R).lineTo(CX, mapCY + R).stroke();
      doc.restore();

      /* ── Helper: project RA/Dec onto map disc ── */
      // For binary, center projection between the two stars
      const projCenterRA = isBinaryMap && reg.secondStar ? (reg.star.ra + reg.secondStar.ra) / 2 : reg.star.ra;
      const projCenterDec = isBinaryMap && reg.secondStar ? (reg.star.dec + reg.secondStar.dec) / 2 : reg.star.dec;
      const project = (ra: number, dec: number) => {
        const dRa = ra - projCenterRA;
        const dDec = dec - projCenterDec;
        // Simple gnomonic-like projection centred on target star(s)
        const px = (dRa / raRange) * R * 0.85;
        const py = -(dDec / decRange) * R * 0.85;
        return { x: CX + px, y: mapCY + py };
      };

      /** Spectral class → dot colour */
      const spectColour = (spect: string | null) => {
        if (!spect) return "#ffffff";
        const s = spect[0]?.toUpperCase() ?? "G";
        const m: Record<string, string> = { O: "#9bb0ff", B: "#aabfff", A: "#cad7ff", F: "#f8f7ff", G: "#fff4e8", K: "#ffddb4", M: "#ffbd6f" };
        return m[s] ?? "#ffffff";
      };

      /* ── Plot real neighboring stars ── */
      neighbors.forEach(ns => {
        const p = project(ns.ra, ns.dec);
        const dx = p.x - CX, dy = p.y - mapCY;
        if (dx * dx + dy * dy > (R - 4) * (R - 4)) return; // clip to disc

        const magClamped = Math.max(-1.5, Math.min(6, ns.mag));
        const dotR = Math.max(0.4, 2.8 - magClamped * 0.35);
        const col = spectColour(ns.spect);

        // Glow for bright stars
        if (ns.mag < 2.5) {
          doc.save();
          doc.fillOpacity(0.08);
          doc.circle(p.x, p.y, dotR * 3).fillColor(col).fill();
          doc.restore();
        }

        // Star dot
        doc.save();
        doc.fillOpacity(ns.mag < 3 ? 0.9 : ns.mag < 4.5 ? 0.5 : 0.25);
        doc.circle(p.x, p.y, dotR).fillColor(col).fill();
        doc.restore();

        // Name label for bright named stars
        if (ns.properName && ns.mag < 3.5) {
          doc.save();
          doc.fillOpacity(0.55);
          doc.font("Helvetica").fontSize(5.5).fillColor(col);
          // Offset to the right, avoid overlap
          doc.text(ns.properName, p.x + dotR + 3, p.y - 3, { width: 60, lineBreak: false });
          doc.restore();
        }
      });

      /* ── The named (target) star — prominent ── */
      const tgt = project(reg.star.ra, reg.star.dec);

      // Helper to draw a prominent named star
      const drawTargetStar = (pos: { x: number; y: number }, label: string, color: string) => {
        // Outer glow rings
        doc.save();
        doc.fillOpacity(0.06); doc.circle(pos.x, pos.y, 14).fillColor(color).fill();
        doc.fillOpacity(0.12); doc.circle(pos.x, pos.y, 9).fillColor(color).fill();
        doc.fillOpacity(0.3);  doc.circle(pos.x, pos.y, 5).fillColor(color).fill();
        doc.fillOpacity(1);    doc.circle(pos.x, pos.y, 2.5).fillColor(color).fill();
        doc.restore();

        // Cross-hair on target
        doc.save();
        doc.strokeColor(color).strokeOpacity(0.35).lineWidth(0.5);
        doc.moveTo(pos.x - 12, pos.y).lineTo(pos.x - 5, pos.y).stroke();
        doc.moveTo(pos.x + 5, pos.y).lineTo(pos.x + 12, pos.y).stroke();
        doc.moveTo(pos.x, pos.y - 12).lineTo(pos.x, pos.y - 5).stroke();
        doc.moveTo(pos.x, pos.y + 5).lineTo(pos.x, pos.y + 12).stroke();
        doc.restore();

        // Label — boxed
        doc.save();
        doc.font(pickFont(label, "Helvetica-Bold")).fontSize(8);
        const lw = doc.widthOfString(label) + 12;
        const lx = pos.x + 14;
        const ly = pos.y - 6;
        doc.fillColor("#000000").fillOpacity(0.5);
        doc.rect(lx - 2, ly - 2, lw, 14).fill();
        doc.strokeColor(color).strokeOpacity(0.4).lineWidth(0.4);
        doc.rect(lx - 2, ly - 2, lw, 14).stroke();
        doc.fillOpacity(1);
        doc.font(pickFont(label, "Helvetica-Bold")).fontSize(8).fillColor(color)
          .text(bidiReverse(label), lx + 3, ly, { width: lw, lineBreak: false });
        doc.restore();
      };

      // Draw first target star
      drawTargetStar(tgt, reg.starName, "#fbbf24");

      // Binary: draw second star + connecting line
      if (isBinaryMap && reg.secondStar) {
        const tgt2 = project(reg.secondStar.ra, reg.secondStar.dec);

        // Dashed orbit/connection line between the two stars
        doc.save();
        doc.strokeColor("#e0c080").strokeOpacity(0.25).lineWidth(0.6);
        doc.dash(4, { space: 3 });
        doc.moveTo(tgt.x, tgt.y).lineTo(tgt2.x, tgt2.y).stroke();
        doc.undash();
        doc.restore();

        // Midpoint symbol — small twin-star icon
        const midX = (tgt.x + tgt2.x) / 2;
        const midY = (tgt.y + tgt2.y) / 2;
        doc.save();
        doc.fillOpacity(0.15);
        doc.circle(midX, midY, 6).fillColor("#e0c080").fill();
        doc.restore();

        // Draw second target star in a different complementary color
        drawTargetStar(tgt2, reg.secondStarName!, "#c084fc");
      }

      /* ── Cardinal directions (outside ring) ── */
      doc.save();
      doc.font("Helvetica-Bold").fontSize(9).fillColor(gold);
      doc.fillOpacity(0.6);
      doc.text("N", CX - 4, mapCY - R - 18);
      doc.text("S", CX - 3, mapCY + R + 8);
      doc.text("E", CX - R - 16, mapCY - 5);
      doc.text("W", CX + R + 6, mapCY - 5);
      doc.restore();

      /* ── RA tick labels around the rim ── */
      doc.save();
      doc.fillOpacity(0.3);
      doc.font("Helvetica").fontSize(5).fillColor("#888888");
      for (let h = 0; h < 24; h += 2) {
        const angle = (h / 24) * 2 * Math.PI - Math.PI / 2;
        const lx = CX + Math.cos(angle) * (R + 14);
        const ly = mapCY + Math.sin(angle) * (R + 14);
        doc.text(`${h}h`, lx - 6, ly - 3, { width: 12, align: "center", lineBreak: false });
      }
      doc.restore();

      /* ════════ BELOW MAP — Framed sections ════════ */
      let botY = mapCY + R + 34;

      /* ── Decorative divider ── */
      doc.save();
      doc.strokeColor(gold).strokeOpacity(0.2).lineWidth(0.4);
      doc.moveTo(80, botY).lineTo(W - 80, botY).stroke();
      // Diamond ornament
      const diam = 4;
      doc.fillColor(gold).fillOpacity(0.3);
      doc.moveTo(CX, botY - diam).lineTo(CX + diam, botY).lineTo(CX, botY + diam).lineTo(CX - diam, botY).closePath().fill();
      doc.restore();

      botY += 16;

      /* ── Distance panel (if available) ── */
      if (reg.star.dist) {
        doc.font("Helvetica").fontSize(6).fillColor("#888888")
          .text("DISTANCE FROM EARTH", 0, botY, { align: "center", width: W, characterSpacing: 1 });
        botY += 12;
        doc.font("Courier-Bold").fontSize(18).fillColor("#ffffff")
          .text(`${(reg.star.dist * 3.26).toFixed(1)} light-years`, 0, botY, { align: "center", width: W });
        botY += 22;
        doc.font("Helvetica").fontSize(7).fillColor("#666666")
          .text(`${reg.star.dist.toFixed(1)} parsecs  |  ${(reg.star.dist * 3.086e13).toExponential(2)} km`, 0, botY, { align: "center", width: W });
        botY += 18;
      }

      /* ── Registration Code — boxed, prominent ── */
      const codeBoxW = W * 0.48;
      const codeBoxH = 44;
      const codeBoxX = CX - codeBoxW / 2;
      doc.save();
      doc.fillColor(gold).fillOpacity(0.04);
      doc.roundedRect(codeBoxX, botY, codeBoxW, codeBoxH, 4).fill();
      doc.strokeColor(gold).strokeOpacity(0.2).lineWidth(0.5);
      doc.roundedRect(codeBoxX, botY, codeBoxW, codeBoxH, 4).stroke();
      doc.restore();

      doc.font("Helvetica").fontSize(5.5).fillColor(goldDim)
        .text("REGISTRATION CODE", 0, botY + 8, { align: "center", width: W, characterSpacing: 1.5 });
      doc.font("Courier-Bold").fontSize(18).fillColor(goldLight)
        .text(reg.registrationCode, 0, botY + 20, { align: "center", width: W });

      botY += codeBoxH + 14;

      /* ── Occasion phrase — italic, elegant ── */
      if (reg.occasion) {
        const phrase = occasionPhrase(reg.occasion, reg.dedicatedTo ?? undefined);
        doc.font(pickFont(phrase, "Times-Italic")).fontSize(10).fillColor(gold)
          .text(`"${phrase}"`, 55, botY, { align: "center", width: W - 110 });
        botY += doc.heightOfString(`"${phrase}"`, { width: W - 110 }) + 8;
      }

      /* ── Date — prominent, formatted ── */
      if (reg.dedicationDate) {
        const dd = new Date(reg.dedicationDate);
        if (!isNaN(dd.getTime())) {
          const dateStr = dd.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
          doc.font("Helvetica-Bold").fontSize(11).fillColor("#d0d0d0")
            .text(dateStr, 0, botY, { align: "center", width: W });
          botY += 16;
        }
      }

      /* ── Personal message — framed, centred ── */
      if (reg.personalMessage) {
        botY += 4;
        const msgW = W - 120;
        doc.font(pickFont(reg.personalMessage, "Times-Italic")).fontSize(11);
        const msgH = doc.heightOfString(`"${reg.personalMessage}"`, { width: msgW }) + 16;
        const msgX = CX - msgW / 2;

        // Message frame
        doc.save();
        doc.fillColor("#ffffff").fillOpacity(0.02);
        doc.rect(msgX, botY, msgW, msgH).fill();
        doc.strokeColor(gold).strokeOpacity(0.12).lineWidth(0.3);
        doc.rect(msgX, botY, msgW, msgH).stroke();
        // Quote marks
        doc.fillOpacity(0.15);
        doc.font("Times-Bold").fontSize(28).fillColor(gold);
        doc.text("\u201C", msgX + 6, botY - 2, { lineBreak: false });
        doc.restore();

        doc.font(pickFont(reg.personalMessage, "Times-Italic")).fontSize(11).fillColor("#e0e0e0")
          .text(bidiReverse(reg.personalMessage), msgX + 12, botY + 8, { align: "center", width: msgW - 24 });

        botY += msgH + 8;
      }

      /* ── Footer ── */
      doc.save();
      // Divider
      doc.strokeColor(gold).strokeOpacity(0.1).lineWidth(0.3);
      doc.moveTo(100, H - 48).lineTo(W - 100, H - 48).stroke();
      doc.restore();

      doc.font("Helvetica").fontSize(6.5).fillColor("#555555")
        .text(
          `\u00A9 ${new Date().getFullYear()} Star4you \u2014 International Celestial Registry  |  Projection: Gnomonic`,
          0, H - 38, { align: "center", width: W },
        );
      doc.font("Helvetica").fontSize(5.5).fillColor("#444444")
        .text(
          `Registered: ${new Date(reg.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}`,
          0, H - 26, { align: "center", width: W },
        );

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
      const W = 595, H = 420; // Landscape A5
      const CX = W / 2;
      const gold = "#e0c080";
      const goldDim = "#a08848";

      const doc = new PDFDocument({
        size: [W, H],
        margins: { top: 0, bottom: 0, left: 0, right: 0 },
        info: {
          Title: `Binary Star Card - ${reg.starName} & ${reg.secondStarName}`,
          Author: "Star4you",
          Subject: "Binary Star Premium Keepsake Card",
        },
      });

      const chunks: Buffer[] = [];
      doc.on("data", (chunk: Buffer) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      // Register Arabic fonts
      registerAmiriFonts(doc);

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

      doc.font(pickFont(name1, "Times-Bold")).fontSize(nameSize).fillColor("#ffffff")
        .text(bidiReverse(name1), 0, y, { align: "center", width: W, characterSpacing: hasArabic(name1) ? 0 : 2 });
      y += nameSize * 0.9;

      doc.font("Times-Italic").fontSize(18).fillColor(gold)
        .text("&", 0, y, { align: "center", width: W });
      y += 22;

      doc.font(pickFont(name2, "Times-Bold")).fontSize(nameSize).fillColor("#ffffff")
        .text(bidiReverse(name2), 0, y, { align: "center", width: W, characterSpacing: hasArabic(name2) ? 0 : 2 });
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
        .text(`\u00A9 ${new Date().getFullYear()} Star4you  \u2014  Two stars, one love, forever in the cosmos`, 0, botY + 38, { align: "center", width: W });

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
      const W = 595, H = 420; // Landscape A5
      const CX = W / 2;
      const gold = "#e0c080";
      const goldDim = "#a08848";
      const isBinary = reg.packageType === "binary" && !!reg.secondStarName;

      const doc = new PDFDocument({
        size: [W, H],
        margins: { top: 0, bottom: 0, left: 0, right: 0 },
        info: {
          Title: isBinary
            ? `Binary Star Card - ${reg.starName} & ${reg.secondStarName}`
            : `Star Keepsake Card - ${reg.starName}`,
          Author: "Star4you",
          Subject: "Premium Keepsake Card",
        },
      });

      const chunks: Buffer[] = [];
      doc.on("data", (chunk: Buffer) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      // Register Arabic fonts
      registerAmiriFonts(doc);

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

        doc.font(pickFont(name1, "Times-Bold")).fontSize(nameSize).fillColor("#ffffff")
          .text(bidiReverse(name1), 0, y, { align: "center", width: W, characterSpacing: hasArabic(name1) ? 0 : 2 });
        y += nameSize * 0.9;

        doc.font("Times-Italic").fontSize(18).fillColor(gold)
          .text("&", 0, y, { align: "center", width: W });
        y += 22;

        doc.font(pickFont(name2, "Times-Bold")).fontSize(nameSize).fillColor("#ffffff")
          .text(bidiReverse(name2), 0, y, { align: "center", width: W, characterSpacing: hasArabic(name2) ? 0 : 2 });
        y += nameSize * 0.9;

        // Elegant double underline (certificate style)
        const maxNameW2 = Math.max(doc.widthOfString(bidiReverse(name1)), doc.widthOfString(bidiReverse(name2)));
        const lineW2 = Math.min(maxNameW2 * 1.2, W * 0.7);
        doc.moveTo(CX - lineW2 / 2, y).lineTo(CX + lineW2 / 2, y)
          .lineWidth(1.5).strokeColor("#e0e0e0", 0.55).stroke();
        doc.moveTo(CX - lineW2 / 2, y + 3).lineTo(CX + lineW2 / 2, y + 3)
          .lineWidth(0.5).strokeColor("#e0e0e0", 0.25).stroke();
        y += 10;
      } else {
        let nameSize = 42;
        if (name1.length > 14) nameSize = 34;
        if (name1.length > 20) nameSize = 28;

        doc.font(pickFont(name1, "Times-Bold")).fontSize(nameSize).fillColor("#ffffff")
          .text(bidiReverse(name1), 0, y, { align: "center", width: W, characterSpacing: hasArabic(name1) ? 0 : 3 });
        y += nameSize + 4;

        // Elegant double underline (certificate style)
        doc.font(pickFont(name1, "Times-Bold")).fontSize(nameSize);
        const nameW1 = Math.min(doc.widthOfString(bidiReverse(name1)), W * 0.7);
        doc.moveTo(CX - nameW1 / 2, y).lineTo(CX + nameW1 / 2, y)
          .lineWidth(1.5).strokeColor("#e0e0e0", 0.55).stroke();
        doc.moveTo(CX - nameW1 / 2, y + 3).lineTo(CX + nameW1 / 2, y + 3)
          .lineWidth(0.5).strokeColor("#e0e0e0", 0.25).stroke();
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
        .text(`\u00A9 ${new Date().getFullYear()} Star4you  \u2014  ${footerMsg}`, 0, botY + 38, { align: "center", width: W });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}
