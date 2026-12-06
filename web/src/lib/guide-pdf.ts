import PDFDocument from "pdfkit";
import path from "path";
import fs from "fs";

/* ════════════════════════════════════════════════════════════
   StarNomina  ·  Premium Star Guide  ·  3-Page A5
   Super-creative, editorial, luxury feel.
   ──────────────────────────────────────────────────────────── */

const W = 420, H = 595, CX = W / 2;
const MX = 32, TW = W - MX * 2;

// Palette
const G  = "#d4a84c";   // gold
const GL = "#f0dfa0";   // gold light
const GD = "#907030";   // gold dim
const TX = "#f0ece0";   // text
const TS = "#a0a0b8";   // text sub
const TD = "#585868";   // text dim

function pub(rel: string) { return path.join(process.cwd(), "public", rel); }
function sr(s: number) { const x = Math.sin(s * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); }

/* ── Helpers ───────────────────────────────────────── */

function bg(doc: PDFKit.PDFDocument, c1 = "#030310", c2 = "#0a0a2a", c3 = "#050520") {
  const gr = doc.linearGradient(0, 0, 0, H);
  gr.stop(0, c1).stop(0.5, c2).stop(1, c3);
  doc.rect(0, 0, W, H).fill(gr);
}

function starfield(doc: PDFKit.PDFDocument, seed: number, n = 80) {
  doc.save();
  for (let i = 0; i < n; i++) {
    const x = sr(seed + i * 3.7) * W;
    const y = sr(seed + i * 7.3) * H;
    const r = sr(seed + i * 11.1) * 1.1 + 0.15;
    const a = sr(seed + i * 13.7) * 0.25 + 0.04;
    doc.circle(x, y, r).fillOpacity(a).fill("#ffffff");
  }
  doc.restore();
}

/** Thin elegant border with corner ornaments */
function frameBorder(doc: PDFKit.PDFDocument) {
  const i = 14, cl = 16;
  doc.save().lineWidth(0.35).strokeColor(G, 0.2);
  doc.roundedRect(i, i, W - i * 2, H - i * 2, 1).stroke();
  // corners
  doc.lineWidth(0.6).strokeColor(G, 0.35);
  doc.moveTo(i, i + cl).lineTo(i, i).lineTo(i + cl, i).stroke();
  doc.moveTo(W - i - cl, i).lineTo(W - i, i).lineTo(W - i, i + cl).stroke();
  doc.moveTo(i, H - i - cl).lineTo(i, H - i).lineTo(i + cl, H - i).stroke();
  doc.moveTo(W - i - cl, H - i).lineTo(W - i, H - i).lineTo(W - i, H - i - cl).stroke();
  doc.restore();
}

/** 4-pointed star shape */
function star4(doc: PDFKit.PDFDocument, cx: number, cy: number, sz: number, col: string, a: number) {
  const inn = sz * 0.25;
  doc.save();
  doc.moveTo(cx, cy - sz).lineTo(cx + inn, cy - inn).lineTo(cx + sz, cy)
    .lineTo(cx + inn, cy + inn).lineTo(cx, cy + sz).lineTo(cx - inn, cy + inn)
    .lineTo(cx - sz, cy).lineTo(cx - inn, cy - inn).closePath()
    .fillColor(col, a).fill();
  doc.restore();
}

/** Diamond separator */
function divider(doc: PDFKit.PDFDocument, y: number, w = TW * 0.3) {
  const x1 = CX - w / 2, x2 = CX + w / 2;
  doc.save();
  doc.moveTo(x1, y).lineTo(x2, y).lineWidth(0.4).strokeColor(G, 0.3).stroke();
  const d = 2.2;
  doc.moveTo(CX, y - d).lineTo(CX + d, y).lineTo(CX, y + d).lineTo(CX - d, y)
    .closePath().fillColor(G, 0.5).fill();
  doc.restore();
}

/** Glow circle behind key areas */
function glow(doc: PDFKit.PDFDocument, cx: number, cy: number, r: number, col: string, a: number) {
  doc.save().circle(cx, cy, r).fillOpacity(a).fill(col).restore();
}

/** Cinzel if available, else Times-Bold */
function hd(doc: PDFKit.PDFDocument) {
  try { doc.font("Cinzel"); } catch { doc.font("Times-Bold"); } return doc;
}

/** Numbered circle badge */
function numBadge(doc: PDFKit.PDFDocument, n: string, cx: number, cy: number) {
  doc.save();
  doc.circle(cx, cy, 10).fillOpacity(0.08).fill(G);
  doc.circle(cx, cy, 10).lineWidth(0.6).strokeColor(G, 0.4).stroke();
  doc.restore();
  hd(doc).fontSize(9).fillColor(GL, 0.9);
  doc.text(n, cx - 10, cy - 4.5, { width: 20, align: "center" });
}

/** Tiny diamond bullet */
function dm(doc: PDFKit.PDFDocument, x: number, y: number) {
  const d = 1.8;
  doc.save().moveTo(x, y - d).lineTo(x + d, y).lineTo(x, y + d).lineTo(x - d, y)
    .closePath().fillColor(G, 0.5).fill().restore();
}

/* ══════════════════════════════════════════════════════
   MAIN — 3 Pages
   ══════════════════════════════════════════════════════ */

export async function generateStarGuidePDF(): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: [W, H],
        margins: { top: 0, bottom: 0, left: 0, right: 0 },
        info: { Title: "Your Journey to the Stars", Author: "StarNomina", Subject: "Star Guide" },
      });
      const chunks: Buffer[] = [];
      doc.on("data", (c: Buffer) => chunks.push(c));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      const cinzel = pub("fonts/Cinzel-Variable.ttf");
      if (fs.existsSync(cinzel)) doc.registerFont("Cinzel", cinzel);
      const logo = pub("media/logonew.png");

      /* ═══════════════════════════════════════════════════
         PAGE 1 — COVER + INTRO + APP (the hook)
         ═══════════════════════════════════════════════════ */
      bg(doc, "#020210", "#080830", "#040420");
      starfield(doc, 1, 110);
      frameBorder(doc);

      // Constellation-like connecting lines between random stars (decorative)
      doc.save().lineWidth(0.25).strokeColor(GL, 0.06);
      const pts = Array.from({length: 12}, (_, i) => [sr(i * 5.1) * W * 0.8 + W * 0.1, sr(i * 9.3) * H * 0.3 + 30]);
      for (let i = 0; i < pts.length - 1; i++) {
        if (sr(i * 17.3) > 0.4) doc.moveTo(pts[i][0], pts[i][1]).lineTo(pts[i + 1][0], pts[i + 1][1]).stroke();
      }
      doc.restore();

      // Glow
      glow(doc, CX, H * 0.16, 70, G, 0.025);
      glow(doc, CX, H * 0.16, 35, GL, 0.02);

      // Logo
      if (fs.existsSync(logo)) doc.opacity(0.85).image(logo, CX - 18, 34, { width: 36 }).opacity(1);

      // Decorative star
      star4(doc, CX, H * 0.135, 11, G, 0.5);
      star4(doc, CX, H * 0.135, 5.5, GL, 0.2);

      let y = H * 0.20;
      hd(doc).fontSize(6).fillColor(GD, 0.5);
      doc.text("A  G U I D E  B Y  S T A R 4 Y O U", 0, y, { align: "center", width: W, characterSpacing: 1.5 });

      y += 16;
      hd(doc).fontSize(22).fillColor(GL, 1);
      doc.text("FIND YOUR STAR", 0, y, { align: "center", width: W, characterSpacing: 4 });
      y += 28;
      doc.font("Times-Italic").fontSize(10).fillColor(TS, 0.6);
      doc.text("with ease", 0, y, { align: "center", width: W, characterSpacing: 3 });

      y += 24;
      divider(doc, y, TW * 0.22);
      y += 16;

      // Intro paragraph — compact, emotional
      doc.font("Helvetica").fontSize(8.5).fillColor(TX, 0.8);
      doc.text(
        "A star now carries your name \u2014 real coordinates, real light, shining every night just for you. " +
        "This guide will help you find it, enjoy it, and turn a quiet evening into an unforgettable moment.",
        MX + 10, y, { width: TW - 20, align: "center", lineGap: 4 }
      );

      // ── 3-STEP APP SECTION ──
      y += 56;
      divider(doc, y, TW * 0.15); y += 16;

      hd(doc).fontSize(11).fillColor(GL, 0.9);
      doc.text("THREE STEPS TO YOUR STAR", 0, y, { align: "center", width: W, characterSpacing: 3 });
      y += 26;

      const steps = [
        { n: "1", t: "Download StarNomina", d: "Free on iOS & Android. Scan the QR code on the back or search \u201CStarNomina\u201D." },
        { n: "2", t: "Enter Your Code", d: "Use the registration code from your certificate to unlock your star." },
        { n: "3", t: "Point & Discover", d: "Hold your phone to the sky \u2014 AR guides you directly to your star in real time." },
      ];

      const colW = (TW - 16) / 3;
      for (let i = 0; i < 3; i++) {
        const s = steps[i];
        const cx = MX + 8 + colW * i + colW / 2;

        // Glass card
        doc.save();
        doc.roundedRect(MX + 8 + colW * i, y, colW, 130, 6)
          .fillOpacity(0.04).fill("#ffffff");
        doc.roundedRect(MX + 8 + colW * i, y, colW, 130, 6)
          .lineWidth(0.4).strokeColor(G, 0.12).stroke();
        doc.restore();

        // Number badge
        numBadge(doc, s.n, cx, y + 18);

        // Title
        doc.font("Helvetica-Bold").fontSize(8).fillColor(GL, 0.9);
        doc.text(s.t, MX + 8 + colW * i + 6, y + 38, { width: colW - 12, align: "center" });

        // Description
        doc.font("Helvetica").fontSize(7).fillColor(TS, 0.65);
        doc.text(s.d, MX + 8 + colW * i + 8, y + 55, { width: colW - 16, align: "center", lineGap: 3 });
      }

      y += 146;
      divider(doc, y, TW * 0.12); y += 14;

      doc.font("Times-Italic").fontSize(7.5).fillColor(G, 0.4);
      doc.text("\u201CThe cosmos is within us. We are made of star-stuff.\u201D  \u2014 Carl Sagan", 0, y, { align: "center", width: W });

      // Footer
      doc.font("Helvetica").fontSize(5).fillColor(TD, 0.3);
      doc.text("starnomina.com", 0, H - 26, { align: "center", width: W, characterSpacing: 1 });

      /* ═══════════════════════════════════════════════════
         PAGE 2 — THE EXPERIENCE (tips + conditions + location)
         ═══════════════════════════════════════════════════ */
      doc.addPage();
      bg(doc, "#040418", "#0a0a30", "#060624");
      starfield(doc, 50, 70);
      frameBorder(doc);

      // Nebula glow top-right + bottom-left
      glow(doc, W * 0.8, H * 0.08, 50, "#4040a0", 0.025);
      glow(doc, W * 0.2, H * 0.92, 40, "#a04060", 0.015);

      y = 34;
      star4(doc, CX, y + 6, 5, G, 0.35); y += 22;

      hd(doc).fontSize(13).fillColor(GL, 0.95);
      doc.text("THE PERFECT EXPERIENCE", 0, y, { align: "center", width: W, characterSpacing: 3 });
      y += 24;
      divider(doc, y, TW * 0.2); y += 16;

      // ── LEFT COLUMN: Preparation ──
      const col1X = MX, col2X = CX + 8;
      const cW = CX - MX - 8;

      // Section: SET THE SCENE
      doc.font("Helvetica-Bold").fontSize(7).fillColor(G, 0.7);
      doc.text("SET THE SCENE", col1X, y, { width: cW, characterSpacing: 1.5 });
      y += 14;

      const scene = [
        "Layer up warmly \u2014 the best skies are cold.",
        "Bring a blanket, a warm drink, and someone you love.",
        "Turn off all nearby lights.",
        "Let your eyes adjust for 20\u201330 minutes.",
        "Relax. Breathe. Look up slowly.",
      ];
      for (const tip of scene) {
        dm(doc, col1X + 4, y + 3.5);
        doc.font("Helvetica").fontSize(7.5).fillColor(TX, 0.75);
        doc.text(tip, col1X + 14, y, { width: cW - 14, lineGap: 2.5 });
        y += doc.heightOfString(tip, { width: cW - 14 }) + 7;
      }

      y += 6;
      // Section: IDEAL CONDITIONS
      doc.font("Helvetica-Bold").fontSize(7).fillColor(G, 0.7);
      doc.text("IDEAL CONDITIONS", col1X, y, { width: cW, characterSpacing: 1.5 });
      y += 14;

      const conds = [
        "90+ minutes after sunset.",
        "New moon or thin crescent for darkest skies.",
        "Clear weather \u2014 no clouds, no haze.",
        "Winter nights are often best.",
      ];
      for (const c of conds) {
        dm(doc, col1X + 4, y + 3.5);
        doc.font("Helvetica").fontSize(7.5).fillColor(TX, 0.75);
        doc.text(c, col1X + 14, y, { width: cW - 14, lineGap: 2.5 });
        y += doc.heightOfString(c, { width: cW - 14 }) + 7;
      }

      y += 6;
      // Section: FIND DARKNESS
      doc.font("Helvetica-Bold").fontSize(7).fillColor(G, 0.7);
      doc.text("FIND DARKNESS", col1X, y, { width: cW, characterSpacing: 1.5 });
      y += 14;

      const dark = [
        "20 min from city lights transforms the sky.",
        "Higher ground = thinner atmosphere = more stars.",
        "Wide, open horizons with no obstructions.",
        "Even your garden works \u2014 just turn off the lights.",
      ];
      for (const d of dark) {
        dm(doc, col1X + 4, y + 3.5);
        doc.font("Helvetica").fontSize(7.5).fillColor(TX, 0.75);
        doc.text(d, col1X + 14, y, { width: cW - 14, lineGap: 2.5 });
        y += doc.heightOfString(d, { width: cW - 14 }) + 7;
      }

      // ── RIGHT COLUMN: Pro Tips panel ──
      let ry = 76;
      const rpX = col2X, rpW = cW;

      // Glass panel
      doc.save();
      doc.roundedRect(rpX - 4, ry - 6, rpW + 8, 230, 8)
        .fillOpacity(0.03).fill("#ffffff");
      doc.roundedRect(rpX - 4, ry - 6, rpW + 8, 230, 8)
        .lineWidth(0.4).strokeColor(G, 0.15).stroke();
      doc.restore();

      // Panel title
      hd(doc).fontSize(8).fillColor(GL, 0.85);
      doc.text("PRO TIPS", rpX, ry, { width: rpW, align: "center", characterSpacing: 2.5 });
      ry += 20;

      const tips = [
        { t: "Red Light Only", d: "White light destroys your night vision. Use a red flashlight or red phone filter." },
        { t: "Dim Your Screen", d: "Minimum brightness. Your eyes will thank you \u2014 and the sky will appear deeper." },
        { t: "Binoculars Help", d: "Even a simple pair reveals clusters, craters on the Moon, and faint nebulae." },
        { t: "Be Patient", d: "20\u201330 min of darkness lets your eyes see 10x more stars. Worth the wait." },
        { t: "Use Your Star Map", d: "Your certificate has exact RA & Dec coordinates that work with any star-charting tool." },
      ];
      for (const tip of tips) {
        doc.font("Helvetica-Bold").fontSize(7.5).fillColor(GL, 0.85);
        doc.text(tip.t, rpX + 6, ry, { width: rpW - 12 });
        ry += 11;
        doc.font("Helvetica").fontSize(7).fillColor(TS, 0.65);
        doc.text(tip.d, rpX + 6, ry, { width: rpW - 12, lineGap: 2.5 });
        ry += doc.heightOfString(tip.d, { width: rpW - 12 }) + 10;
      }

      // ── Bottom quote ──
      const qy = H - 68;
      divider(doc, qy, TW * 0.12);
      doc.font("Times-Italic").fontSize(7.5).fillColor(G, 0.35);
      doc.text("\u201CLook up at the stars and not down at your feet.\u201D  \u2014 Stephen Hawking", 0, qy + 14, { align: "center", width: W });

      doc.font("Helvetica").fontSize(5).fillColor(TD, 0.25);
      doc.text("2", 0, H - 26, { align: "center", width: W });

      /* ═══════════════════════════════════════════════════
         PAGE 3 — TERMS + QR + CLOSING (the seal)
         ═══════════════════════════════════════════════════ */
      doc.addPage();
      bg(doc, "#030312", "#070728", "#040418");
      starfield(doc, 99, 90);
      frameBorder(doc);

      // Nebula accent
      glow(doc, CX, H * 0.35, 100, G, 0.015);

      y = 34;
      star4(doc, CX, y + 6, 5, G, 0.35); y += 22;

      // ── TERMS — elegant, minimal ──
      hd(doc).fontSize(10).fillColor(GL, 0.85);
      doc.text("A NOTE ON STAR NAMING", 0, y, { align: "center", width: W, characterSpacing: 2.5 });
      y += 20; divider(doc, y, TW * 0.18); y += 14;

      doc.font("Helvetica").fontSize(7.8).fillColor(TX, 0.7);
      doc.text(
        "StarNomina offers a symbolic and commemorative star-naming experience. " +
        "Your star is recorded in the StarNomina Registry \u2014 a private catalog maintained by our company. " +
        "This designation is not recognized by the International Astronomical Union (IAU) or any official scientific body." +
        "\n\n" +
        "Your star\u2019s coordinates are real. Its light is real. The emotion is entirely real. " +
        "This is a meaningful, personal gift \u2014 connecting a cherished name to a point of light that has existed for millions of years." +
        "\n\n" +
        "By purchasing, you acknowledge the symbolic nature of the naming. Full terms at starnomina.com/terms. " +
        "All sales are final. Digital certificates can be re-downloaded anytime with your registration code.",
        MX + 14, y, { width: TW - 28, align: "center", lineGap: 4 }
      );

      y += 130;
      divider(doc, y, TW * 0.25); y += 24;

      // ── QR CODE — large, centered, dramatic ──
      hd(doc).fontSize(9).fillColor(GL, 0.8);
      doc.text("SCAN TO BEGIN YOUR JOURNEY", 0, y, { align: "center", width: W, characterSpacing: 3 });
      y += 22;

      const qrPath = pub("images/guide/qr-code.png");
      const qrSz = 120;
      const qrX = CX - qrSz / 2;

      // Glow behind QR
      glow(doc, CX, y + qrSz / 2, 80, G, 0.02);

      if (fs.existsSync(qrPath)) {
        doc.save();
        doc.roundedRect(qrX - 8, y - 8, qrSz + 16, qrSz + 16, 8).fillColor("#ffffff", 1).fill();
        doc.restore();
        doc.image(qrPath, qrX, y, { width: qrSz, height: qrSz });
      } else {
        doc.save();
        doc.roundedRect(qrX, y, qrSz, qrSz, 8).fillOpacity(0.06).fill("#ffffff");
        doc.roundedRect(qrX, y, qrSz, qrSz, 8).lineWidth(0.6).strokeColor(G, 0.2).stroke();
        doc.restore();
        doc.font("Helvetica-Bold").fontSize(7).fillColor(TS, 0.35);
        doc.text("QR CODE", qrX, y + qrSz / 2 - 8, { width: qrSz, align: "center" });
        doc.font("Helvetica").fontSize(5.5).fillColor(TD, 0.25);
        doc.text("Place qr-code.png in\npublic/images/guide/", qrX, y + qrSz / 2 + 4, { width: qrSz, align: "center", lineGap: 2 });
      }

      y += qrSz + 16;
      doc.font("Helvetica").fontSize(7.5).fillColor(TS, 0.55);
      doc.text("Download the StarNomina App", 0, y, { align: "center", width: W });
      y += 12;
      doc.font("Helvetica").fontSize(6.5).fillColor(TD, 0.4);
      doc.text("Available on iOS & Android", 0, y, { align: "center", width: W });

      // ── Closing quote ──
      y += 22;
      divider(doc, y, TW * 0.12); y += 14;
      doc.font("Times-Italic").fontSize(8).fillColor(G, 0.4);
      doc.text(
        "\u201CEvery star you see tonight has been shining for you\nlong before you looked up.\u201D",
        0, y, { align: "center", width: W, lineGap: 4 }
      );

      // Logo + copyright
      if (fs.existsSync(logo)) {
        doc.opacity(0.6).image(logo, CX - 12, H - 52, { width: 24 }).opacity(1);
      }
      doc.font("Helvetica").fontSize(4.5).fillColor(TD, 0.25);
      doc.text(`\u00A9 ${new Date().getFullYear()} StarNomina  \u2022  starnomina.com  \u2022  All rights reserved`, 0, H - 22, { align: "center", width: W });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}
