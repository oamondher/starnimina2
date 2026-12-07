/**
 * StarNomina star map poster — shared layout, sky chart and text content.
 *
 * The artwork (gold frame, Milky Way, ring, clouds) is one fixed background
 * image, identical for every order. Everything personal is drawn ON TOP of it,
 * never baked into the picture:
 *   - the star name (upper section),
 *   - a real sky chart centred on the customer's star (inside the ring),
 *   - the stellar coordinates, registration details, seal and QR code (lower section).
 *
 * Both renderers read this module, so the web preview (canvas) and the
 * delivered PDF (vector, print quality) always show the same certificate:
 *   - components/PremiumStarMap.tsx  (canvas)
 *   - lib/pdf.ts → generateStarMapPDF (PDFKit)
 *
 * All positions are fractions of the poster: x and sizes × width, y × height.
 * Pure module: no DOM, no fs, safe on the server and in the browser.
 */
import QRCode from "qrcode";
import { NAMED_STARS } from "@/lib/sky-engine/catalog";
import { CONSTELLATIONS } from "@/lib/sky-engine/constellations";
import { constellationFullName } from "@/lib/utils";

/* ── Palette ── */
export const GOLD = "#e3c372";
export const GOLD_LIGHT = "#f5e2a8";
export const GOLD_DEEP = "#b8893a";
export const GOLD_SOFT = "rgba(227,195,114,0.82)";
export const GOLD_LINE = "rgba(214,178,98,0.62)";
export const IVORY = "#f3ecd8";
export const IVORY_SOFT = "rgba(243,236,216,0.86)";

/* ── Models: one fixed artwork each, with the zones measured on it ── */
export type StarMapModel = "celeste" | "lac";

export interface PanelSpec {
  x0: number; x1: number; y0: number; y1: number;
  title: string;
  /** first row baseline (× H) */
  rowTop: number;
  cols: { x: number; w: number; rows: "coords" | "registry" }[];
  /** radius (× W) of a compass medallion centred in the panel, if any */
  medallion?: number;
}

export interface PosterLayout {
  id: StarMapModel;
  label: string;
  /** artwork under public/ (web path and file path) */
  bgPublic: string;
  bgFile: string;
  /** artwork height / width */
  ratio: number;
  corner: { xl: number; xr: number; y1: number; y2: number; size: number; spacing: number };
  name: { y: number; maxW: number; maxSize: number; minSize: number; spacing: number /* × font size */ };
  /** inner gold ring of the artwork */
  circle: { cx: number; cy: number; r: number };
  message: { y: number; lineH: number; size: number; maxW: number };
  panels: PanelSpec[];
  rows: { h: number; valueDy: number; labelSize: number; valueSize: number; titleSize: number };
  /** drawn seal (null when the artwork already carries an emblem) */
  seal: { cx: number; cy: number; r: number } | null;
  qr: { cx: number; cy: number; size: number };
  /** date plate (null when the date only appears in a panel) */
  date: { y: number; size: number; spacing: number } | null;
  watermarkY: number;
}

export const STARMAP_MODELS: Record<StarMapModel, PosterLayout> = {
  /* Gold double ring over the Milky Way, clouds at the bottom (1024 × 1536). */
  celeste: {
    id: "celeste",
    label: "Voûte céleste",
    bgPublic: "/media/starmap-celestial.jpg",
    bgFile: "media/starmap-celestial.jpg",
    ratio: 1536 / 1024,
    corner: { xl: 0.135, xr: 0.865, y1: 0.0655, y2: 0.0815, size: 0.0112, spacing: 0.0026 },
    name: { y: 0.1285, maxW: 0.72, maxSize: 0.056, minSize: 0.026, spacing: 0.10 },
    circle: { cx: 0.5, cy: 0.4414, r: 0.414 },
    message: { y: 0.7655, lineH: 0.0158, size: 0.0168, maxW: 0.64 },
    panels: [{
      x0: 0.228, x1: 0.772, y0: 0.796, y1: 0.894,
      title: "COORDONNÉES STELLAIRES", rowTop: 0.8165,
      cols: [{ x: 0.256, w: 0.17, rows: "coords" }, { x: 0.588, w: 0.17, rows: "registry" }],
      medallion: 0.044,
    }],
    rows: { h: 0.0198, valueDy: 0.0092, labelSize: 0.0086, valueSize: 0.0123, titleSize: 0.0108 },
    seal: { cx: 0.128, cy: 0.858, r: 0.061 },
    qr: { cx: 0.872, cy: 0.852, size: 0.066 },
    date: { y: 0.9185, size: 0.0128, spacing: 0.0032 },
    watermarkY: 0.44,
  },
  /* Gold ring over the Milky Way, mountains and a lake, wreath emblem at the bottom (1055 × 1491, A4). */
  lac: {
    id: "lac",
    label: "Lac étoilé",
    bgPublic: "/media/starmap-lac.jpg",
    bgFile: "media/starmap-lac.jpg",
    ratio: 1491 / 1055,
    corner: { xl: 0.13, xr: 0.87, y1: 0.0715, y2: 0.0875, size: 0.0112, spacing: 0.0026 },
    name: { y: 0.1435, maxW: 0.70, maxSize: 0.052, minSize: 0.026, spacing: 0.10 },
    circle: { cx: 0.4991, cy: 0.4504, r: 0.3886 },
    message: { y: 0.8075, lineH: 0.0168, size: 0.0168, maxW: 0.66 },
    panels: [
      {
        x0: 0.075, x1: 0.425, y0: 0.843, y1: 0.938,
        title: "COORDONNÉES STELLAIRES", rowTop: 0.8625,
        cols: [{ x: 0.103, w: 0.30, rows: "coords" }],
      },
      {
        x0: 0.575, x1: 0.925, y0: 0.843, y1: 0.938,
        title: "ENREGISTREMENT", rowTop: 0.8625,
        cols: [{ x: 0.600, w: 0.205, rows: "registry" }],
      },
    ],
    rows: { h: 0.0186, valueDy: 0.0097, labelSize: 0.0086, valueSize: 0.0123, titleSize: 0.0108 },
    seal: null,
    qr: { cx: 0.861, cy: 0.889, size: 0.066 },
    date: null,
    watermarkY: 0.45,
  },
};

/** Model stored on an order (Registration.starMapBg); anything else falls back to "celeste". */
export function resolveStarMapModel(value: string | null | undefined): PosterLayout {
  return value === "lac" ? STARMAP_MODELS.lac : STARMAP_MODELS.celeste;
}

/** Angular radius of sky shown inside the ring (degrees). */
export const FIELD_DEG = 62;

const D2R = Math.PI / 180;

/* ═══════════════════════════════ Sky chart ═══════════════════════════════ */

/** Azimuthal-equidistant projection around (ra0, dec0). x east, y north (radians), c = angular distance. */
function project(raH: number, decDeg: number, ra0H: number, dec0Deg: number) {
  const a = raH * 15 * D2R, d = decDeg * D2R;
  const a0 = ra0H * 15 * D2R, d0 = dec0Deg * D2R;
  const cosc = Math.sin(d0) * Math.sin(d) + Math.cos(d0) * Math.cos(d) * Math.cos(a - a0);
  const c = Math.acos(Math.max(-1, Math.min(1, cosc)));
  const k = c < 1e-6 ? 1 : c / Math.sin(c);
  const x = k * Math.cos(d) * Math.sin(a - a0);
  const y = k * (Math.cos(d0) * Math.sin(d) - Math.sin(d0) * Math.cos(d) * Math.cos(a - a0));
  return { x, y, c };
}

export interface ChartPoint { u: number; v: number }
export interface SkyChart {
  /** constellation segments, unit disk (u right, v down, |p| ≤ ~1.4 — clip to the disk) */
  lines: { a: ChartPoint; b: ChartPoint; own: boolean }[];
  vertices: ChartPoint[];
  /** catalogued bright stars; r is a fraction of the poster width */
  stars: { p: ChartPoint; r: number; mag: number }[];
  labels: { p: ChartPoint; text: string; r: number }[];
  /** name of the customer's constellation and where to write it, if visible */
  constellationLabel: { p: ChartPoint; text: string } | null;
}

/** Star radius (× poster width) from its visual magnitude. */
export function starRadius(mag: number): number {
  return Math.max(0.00095, 0.0037 - (mag + 1.5) * 0.00056);
}

/**
 * Real sky around the dedicated star: the actual constellation figures and
 * catalogued bright stars, projected with north up and east to the left (as
 * seen looking up). The star itself sits at the centre.
 */
export function buildSkyChart(ra0: number, dec0: number, ownConstellation: string | null, fieldDeg = FIELD_DEG): SkyChart {
  const RHO = fieldDeg * D2R;
  const toUV = (raH: number, decDeg: number, limit = 1.45): ChartPoint | null => {
    const p = project(raH, decDeg, ra0, dec0);
    if (p.c > RHO * limit) return null;
    return { u: -p.x / RHO, v: -p.y / RHO };
  };
  const inside = (p: ChartPoint, k = 1) => p.u * p.u + p.v * p.v <= k * k;

  const lines: SkyChart["lines"] = [];
  const vmap = new Map<string, ChartPoint>();
  let own: ChartPoint[] = [];
  let ownName = "";
  for (const con of CONSTELLATIONS) {
    const isOwn = !!ownConstellation && con.abbr === ownConstellation;
    for (const [ra1, d1, ra2, d2] of con.lines) {
      const a = toUV(ra1, d1), b = toUV(ra2, d2);
      if (!a || !b) continue;
      if (!inside(a) && !inside(b)) continue;
      lines.push({ a, b, own: isOwn });
      if (inside(a, 0.985)) vmap.set(`${ra1},${d1}`, a);
      if (inside(b, 0.985)) vmap.set(`${ra2},${d2}`, b);
      if (isOwn) { own.push(a, b); ownName = con.name; }
    }
  }

  const stars: SkyChart["stars"] = [];
  for (const s of NAMED_STARS) {
    const p = toUV(s.ra, s.dec, 1);
    if (!p || !inside(p, 0.985)) continue;
    stars.push({ p, r: starRadius(s.mag), mag: s.mag });
  }

  const labels: SkyChart["labels"] = [];
  const sorted = [...NAMED_STARS].sort((a, b) => a.mag - b.mag);
  for (const s of sorted) {
    if (labels.length >= 7 || s.mag > 1.8) break;
    const p = toUV(s.ra, s.dec, 1);
    if (!p) continue;
    const d = Math.hypot(p.u, p.v);
    if (d < 0.2 || d > 0.82) continue;
    if (labels.some(l => Math.hypot(l.p.u - p.u, l.p.v - p.v) < 0.16)) continue;
    labels.push({ p, text: s.name.toUpperCase(), r: starRadius(s.mag) });
  }

  let constellationLabel: SkyChart["constellationLabel"] = null;
  own = own.filter(p => inside(p, 0.9));
  if (own.length >= 2 && ownConstellation) {
    // write the name under the figure, away from the centre star
    const minV = Math.max(...own.map(p => p.v));
    const meanU = own.reduce((s, p) => s + p.u, 0) / own.length;
    const p = { u: Math.max(-0.55, Math.min(0.55, meanU)), v: Math.min(0.86, minV + 0.1) };
    if (Math.hypot(p.u, p.v) > 0.22) constellationLabel = { p, text: (ownName || constellationFullName(ownConstellation)).toUpperCase() };
  }

  return { lines, vertices: [...vmap.values()], stars, labels, constellationLabel };
}

/* ═══════════════════════════════ Text content ═══════════════════════════════ */

const MONTHS_FR = [
  "JANVIER", "FÉVRIER", "MARS", "AVRIL", "MAI", "JUIN",
  "JUILLET", "AOÛT", "SEPTEMBRE", "OCTOBRE", "NOVEMBRE", "DÉCEMBRE",
];

/** RA (decimal hours) → "08h 46m 41.8s". */
export function fmtRA(raH: number): string {
  const totalS = Math.round(raH * 36000) / 10; // tenths of a second
  let h = Math.floor(totalS / 3600);
  let m = Math.floor((totalS - h * 3600) / 60);
  let s = Math.round((totalS - h * 3600 - m * 60) * 10) / 10;
  if (s >= 60) { s = 0; m += 1; }
  if (m >= 60) { m = 0; h += 1; }
  return `${String(h % 24).padStart(2, "0")}h ${String(m).padStart(2, "0")}m ${s.toFixed(1).padStart(4, "0")}s`;
}

/** Dec (decimal degrees) → "+28° 45' 36\"" (ASCII marks: Cinzel has no ′ ″ glyphs). */
export function fmtDec(dec: number): string {
  const sign = dec < 0 ? "−" : "+";
  const total = Math.round(Math.abs(dec) * 3600);
  const d = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${sign}${String(d).padStart(2, "0")}° ${String(m).padStart(2, "0")}' ${String(s).padStart(2, "0")}"`;
}

/** yyyy-mm-dd → "22 JUILLET 2026". */
export function fmtDateFr(iso: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? "");
  if (!m) return "";
  return `${Number(m[3])} ${MONTHS_FR[Number(m[2]) - 1]} ${m[1]}`;
}

/** Distance in parsecs → "331 AL" (light-years), or null when unknown. */
export function fmtDistance(distPc: number | null | undefined): string | null {
  if (!distPc || distPc <= 0 || distPc >= 100000) return null;
  const ly = distPc * 3.2616;
  return `${ly >= 100 ? Math.round(ly).toLocaleString("fr-FR") : ly.toFixed(1).replace(".", ",")} AL`;
}

export interface PosterData {
  starName: string;
  ra: number | null;
  dec: number | null;
  mag: number | null;
  distPc: number | null;
  constellation: string | null; // IAU abbreviation (Ori, Cnc…)
  hipId: number | null;
  dateIso: string | null;       // dedication date
  code: string | null;          // registration code (null before the order exists)
  message: string;
  isPaid: boolean;
}

export interface PosterRow { label: string; value: string }

/** The two columns of the "Coordonnées stellaires" panel. */
export function panelRows(d: PosterData): { left: PosterRow[]; right: PosterRow[] } {
  const left: PosterRow[] = [
    { label: "ASCENSION DROITE", value: d.ra != null ? fmtRA(d.ra) : "—" },
    { label: "DÉCLINAISON", value: d.dec != null ? fmtDec(d.dec) : "—" },
    { label: "DISTANCE", value: fmtDistance(d.distPc) ?? "—" },
    { label: "CONSTELLATION", value: d.constellation ? constellationFullName(d.constellation).toUpperCase() : "—" },
  ];
  const right: PosterRow[] = [
    { label: "DATE DE DÉDICACE", value: fmtDateFr(d.dateIso) || "—" },
    { label: "N° D'ENREGISTREMENT", value: d.code ?? `SR-${new Date().getFullYear()}-••••••` },
    { label: "MAGNITUDE", value: d.mag != null ? d.mag.toFixed(2).replace(".", ",") : "—" },
    { label: "RÉFÉRENCE CATALOGUE", value: d.hipId ? `HIP ${d.hipId}` : "—" },
  ];
  return { left, right };
}

/** Corner captions (top-left / top-right). */
export function cornerLines(d: PosterData): { left: [string, string]; right: [string, string] } {
  const hemi = d.dec == null ? "" : d.dec >= 0 ? "HÉMISPHÈRE NORD" : "HÉMISPHÈRE SUD";
  return {
    left: ["CARTE CÉLESTE", hemi ? `• ${hemi} •` : "• STARNOMINA •"],
    right: ["STARNOMINA", "REGISTRE D'ÉTOILES"],
  };
}

/** Seal wording: StarNomina's own registry seal (no official/third-party claim). */
export const SEAL_TOP = "STARNOMINA";
export const SEAL_BOTTOM = "REGISTRE D'ÉTOILES";

/** URL encoded in the QR code: the public lookup page for this registration. */
export function lookupUrl(code: string | null, base = "https://starnomina.com"): string {
  return code ? `${base.replace(/\/$/, "")}/lookup?code=${encodeURIComponent(code)}` : `${base.replace(/\/$/, "")}/lookup`;
}

/** QR modules (true = dark) for the given text. */
export function qrMatrix(text: string): { size: number; dark: (x: number, y: number) => boolean } {
  const qr = QRCode.create(text, { errorCorrectionLevel: "M" });
  const { size, data } = qr.modules;
  return { size, dark: (x, y) => !!data[y * size + x] };
}

/** Split a message into at most `maxLines` lines using a width measurer. */
export function wrapLines(text: string, maxW: number, measure: (s: string) => number, maxLines = 2): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  let truncated = false;
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (measure(t) > maxW && cur) {
      lines.push(cur);
      cur = w;
      if (lines.length === maxLines) { truncated = true; break; }
    } else cur = t;
  }
  if (!truncated && cur) lines.push(cur);
  if (truncated) {
    // text left over: end the last line with an ellipsis
    let last = lines[maxLines - 1];
    while (last.length > 1 && measure(`${last}…`) > maxW) last = last.slice(0, -1);
    lines[maxLines - 1] = `${last.replace(/[\s,;.]+$/, "")}…`;
  }
  return lines;
}
