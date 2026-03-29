"use client";
import { useEffect, useRef, useCallback, useState } from "react";

const STARMAP_BG = "/media/starmapcoverpic.png";

/* ================================================================
   CircularStarMap — A beautiful planisphere-style star chart
   rendered on canvas.  Displays the sky as seen from a given
   location/date/time using stereographic projection.
   ================================================================ */

/* ─── Types ─── */
interface StarRecord {
  ra: number;           // hours 0-24
  dec: number;          // degrees -90 to +90
  mag: number;          // apparent magnitude
  spect: string | null;
  constellation: string | null;
  properName: string | null;
}

export type MapDesign = "midnight" | "navy" | "warm";

export interface CircularStarMapProps {
  /** Stars from the database */
  stars: StarRecord[];
  /** Observer latitude (degrees) */
  lat: number;
  /** Observer longitude (degrees) */
  lng: number;
  /** ISO date string  e.g. "2024-06-15" */
  date: string;
  /** Time string "HH:MM" in 24hr, defaults to "22:00" */
  time?: string;
  /** Top text (e.g. person name) */
  topText?: string;
  /** Bottom text (e.g. message) */
  bottomText?: string;
  /** Location label */
  locationLabel?: string;
  /** Design theme */
  design?: MapDesign;
  /** Canvas pixel size (default 800) */
  size?: number;
  /** Highlight a specific star (RA hours, Dec degrees, name) */
  highlightStar?: { ra: number; dec: number; name: string } | null;
  /** Intimate message to render beautifully on the map */
  intimateMessage?: string;
}

/* ─── Constellation stick-figure data (RA hrs, Dec deg) ─── */
type Seg = [[number, number], [number, number]];
const CL: Record<string, Seg[]> = {
  Ori: [[[5.92,7.41],[5.42,6.35]],[[5.92,7.41],[5.68,-1.94]],[[5.42,6.35],[5.53,-0.30]],
       [[5.68,-1.94],[5.60,-1.20]],[[5.60,-1.20],[5.53,-0.30]],[[5.53,-0.30],[5.24,-8.20]],
       [[5.68,-1.94],[5.80,-9.67]],[[5.59,9.93],[5.92,7.41]],[[5.59,9.93],[5.42,6.35]]],
  UMa: [[[11.06,61.75],[11.03,56.38]],[[11.03,56.38],[11.90,53.69]],[[11.90,53.69],[12.26,57.03]],
        [[12.26,57.03],[11.06,61.75]],[[12.26,57.03],[12.90,55.96]],[[12.90,55.96],[13.40,54.93]],
        [[13.40,54.93],[13.79,49.31]]],
  Cas: [[[0.15,59.15],[0.68,56.54]],[[0.68,56.54],[0.95,60.72]],[[0.95,60.72],[1.43,60.24]],
        [[1.43,60.24],[1.91,63.67]]],
  Cyg: [[[20.69,45.28],[20.37,40.26]],[[20.37,40.26],[19.51,27.96]],[[20.37,40.26],[20.77,33.97]],
        [[20.37,40.26],[20.22,46.11]],[[20.69,45.28],[20.22,46.11]]],
  Leo: [[[10.14,11.97],[10.33,19.84]],[[10.33,19.84],[11.24,20.52]],[[11.24,20.52],[11.82,14.57]],
        [[10.14,11.97],[9.76,23.77]],[[9.76,23.77],[9.88,26.01]],[[9.88,26.01],[10.28,23.42]],
        [[10.28,23.42],[10.33,19.84]]],
  Sco: [[[16.49,-26.43],[16.01,-22.62]],[[16.01,-22.62],[15.98,-19.81]],[[16.49,-26.43],[16.84,-34.29]],
        [[16.84,-34.29],[17.56,-37.10]],[[17.56,-37.10],[17.62,-43.00]],[[16.49,-26.43],[16.87,-38.05]]],
  Gem: [[[7.58,31.89],[7.76,28.03]],[[7.58,31.89],[6.75,25.13]],[[7.76,28.03],[6.63,16.40]],
        [[6.75,25.13],[6.38,22.51]],[[6.63,16.40],[6.38,22.51]]],
  Tau: [[[4.60,16.51],[4.33,15.63]],[[4.33,15.63],[3.79,24.11]],[[3.79,24.11],[3.41,19.18]],
        [[4.33,15.63],[4.48,19.18]],[[4.48,19.18],[5.63,21.14]]],
  Lyr: [[[18.62,38.78],[18.75,37.60]],[[18.75,37.60],[18.98,32.69]],[[18.98,32.69],[18.83,33.36]],
        [[18.83,33.36],[18.75,37.60]]],
  Aql: [[[19.85,8.87],[19.77,10.61]],[[19.77,10.61],[19.42,3.11]],[[19.85,8.87],[20.19,0.82]],
        [[19.85,8.87],[19.10,13.86]]],
  CMa: [[[6.75,-16.72],[6.38,-17.96]],[[6.38,-17.96],[7.14,-26.39]],[[7.14,-26.39],[7.40,-29.30]],
        [[6.75,-16.72],[7.03,-15.63]],[[7.03,-15.63],[7.14,-26.39]]],
  UMi: [[[2.53,89.26],[17.04,86.59]],[[17.04,86.59],[15.73,77.79]],[[15.73,77.79],[14.85,74.16]],
        [[14.85,74.16],[16.29,75.76]],[[16.29,75.76],[15.35,71.83]],[[15.35,71.83],[14.85,74.16]]],
  Per: [[[3.41,49.86],[3.08,53.51]],[[3.08,53.51],[3.15,57.07]],[[3.15,57.07],[3.97,40.01]],
        [[3.08,53.51],[3.97,40.01]]],
  Boo: [[[14.26,19.18],[13.91,18.40]],[[14.26,19.18],[14.53,30.37]],[[14.53,30.37],[14.69,38.31]],
        [[14.26,19.18],[14.75,27.07]]],
  Peg: [[[21.74,9.88],[23.08,15.21]],[[23.08,15.21],[23.06,28.08]],[[23.06,28.08],[0.22,15.18]],
        [[0.22,15.18],[23.08,15.21]]],
  And: [[[0.22,15.18],[0.66,29.09]],[[0.66,29.09],[1.16,35.62]],[[1.16,35.62],[0.95,38.50]]],
  Vir: [[[13.42,-11.16],[12.69,-1.45]],[[12.69,-1.45],[13.04,10.96]],[[13.04,10.96],[12.93,3.40]],
        [[12.93,3.40],[12.69,-1.45]],[[12.93,3.40],[13.17,5.47]],[[13.17,5.47],[14.77,-5.99]]],
  Ari: [[[2.12,23.46],[1.91,20.81]],[[1.91,20.81],[1.89,19.29]]],
  Lib: [[[14.85,-16.04],[15.07,-25.28]],[[14.85,-16.04],[15.28,-9.38]],[[15.28,-9.38],[15.59,-14.79]],
        [[15.59,-14.79],[15.07,-25.28]]],
  Cnc: [[[8.78,28.76],[8.72,21.47]],[[8.72,21.47],[8.27,9.19]],[[8.72,21.47],[8.74,18.15]]],
  Psc: [[[1.52,15.35],[1.69,5.49]],[[1.69,5.49],[2.03,2.76]],[[0.81,7.59],[1.05,7.89]],
        [[1.05,7.89],[1.52,15.35]],[[23.99,6.86],[0.81,7.59]]],
  Cap: [[[20.29,-12.51],[20.35,-14.78]],[[20.35,-14.78],[21.44,-22.41]],[[21.44,-22.41],[21.78,-16.13]],
        [[21.78,-16.13],[20.29,-12.51]]],
  Sgr: [[[18.10,-30.42],[18.35,-29.83]],[[18.35,-29.83],[18.40,-25.42]],[[18.40,-25.42],[19.04,-29.88]],
        [[18.35,-29.83],[19.04,-29.88]],[[19.04,-29.88],[18.92,-26.30]],[[18.92,-26.30],[18.40,-25.42]],
        [[18.92,-26.30],[19.16,-21.02]],[[18.40,-25.42],[18.47,-24.00]]],
  Aqr: [[[22.10,-0.32],[21.53,-5.57]],[[22.10,-0.32],[22.36,-1.39]],[[22.36,-1.39],[22.48,-0.02]],
        [[22.48,-0.02],[22.59,-7.58]],[[22.59,-7.58],[22.88,-15.82]]],
  Cep: [[[21.31,62.59],[23.66,77.63]],[[23.66,77.63],[0.15,59.15]],[[21.31,62.59],[22.49,58.20]],
        [[22.49,58.20],[0.15,59.15]]],
  Dra: [[[17.94,51.49],[17.15,65.71]],[[17.15,65.71],[16.40,61.51]],[[16.40,61.51],[15.42,58.97]],
        [[15.42,58.97],[14.07,64.38]],[[14.07,64.38],[12.56,69.79]],[[12.56,69.79],[11.52,69.33]],
        [[17.94,51.49],[17.54,55.18]],[[17.54,55.18],[17.51,52.30]]],
  Her: [[[16.50,31.60],[17.25,36.81]],[[17.25,36.81],[17.24,24.84]],[[17.24,24.84],[16.69,31.60]],
        [[16.50,31.60],[16.69,31.60]],[[16.50,31.60],[16.33,46.31]],[[17.25,36.81],[17.77,27.72]]],
  CrB: [[[15.58,26.71],[15.71,31.36]],[[15.71,31.36],[16.02,29.85]],[[15.58,26.71],[15.46,29.11]],
        [[15.46,29.11],[15.55,31.36]]],
};

/* ─── Constellation label positions (RA hrs, Dec deg) ─── */
const CONSTELLATION_LABELS: Record<string, [number, number]> = {
  Ori: [5.6, 2], UMa: [12.0, 56], Cas: [1.0, 60], Cyg: [20.5, 42],
  Leo: [10.5, 18], Sco: [16.8, -30], Gem: [7.1, 25], Tau: [4.4, 18],
  Lyr: [18.8, 36], Aql: [19.6, 8], CMa: [6.8, -22], UMi: [15.5, 80],
  Per: [3.3, 50], Boo: [14.5, 25], Peg: [22.5, 18], And: [0.8, 33],
  Vir: [13.2, 0], Ari: [1.9, 22], Lib: [15.1, -16], Cnc: [8.6, 20],
  Psc: [1.2, 10], Cap: [21.0, -18], Sgr: [18.7, -28], Aqr: [22.3, -5],
  Cep: [22.3, 65], Dra: [15.0, 65], Her: [17.0, 32], CrB: [15.6, 30],
};

/* ─── Astronomy helpers ─── */
const D2R = Math.PI / 180;

/** Julian Date from a JS Date object */
function dateToJD(d: Date): number {
  return 2440587.5 + d.getTime() / 86400000;
}

/** Greenwich Mean Sidereal Time in hours */
function jdToGMST(jd: number): number {
  const d = jd - 2451545.0;
  let gmst = 18.697374558 + 24.06570982441908 * d;
  return ((gmst % 24) + 24) % 24;
}

/** Local Sidereal Time in hours */
function getLST(jd: number, lngDeg: number): number {
  const gmst = jdToGMST(jd);
  return ((gmst + lngDeg / 15) % 24 + 24) % 24;
}

/** RA/Dec → Alt/Az */
function raDecToAltAz(raH: number, decDeg: number, latDeg: number, lstH: number) {
  const H = (lstH - raH) * 15 * D2R;
  const dR = decDeg * D2R;
  const lR = latDeg * D2R;
  const sinAlt = Math.sin(dR) * Math.sin(lR) + Math.cos(dR) * Math.cos(lR) * Math.cos(H);
  const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
  const cosAz = (Math.sin(dR) - Math.sin(alt) * Math.sin(lR)) /
    (Math.cos(alt) * Math.cos(lR) + 1e-12);
  let az = Math.acos(Math.max(-1, Math.min(1, cosAz)));
  if (Math.sin(H) > 0) az = 2 * Math.PI - az;
  return { alt, az }; // radians
}

/**
 * Stereographic projection  alt/az → x,y in [-1,1] circle.
 * Projects the hemisphere onto a flat disk (alt=0 is the rim, zenith is center).
 */
function stereoProject(alt: number, az: number): { x: number; y: number } | null {
  if (alt < 0) return null; // below horizon
  const r = Math.cos(alt) / (1 + Math.sin(alt)); // stereographic
  const x = r * Math.sin(az);
  const y = -r * Math.cos(az);      // N at top
  return { x, y };
}

/** Spectral type → color */
function spectColor(sp: string | null | undefined): string {
  if (!sp) return "#ffffff";
  const c = sp.charAt(0);
  switch (c) {
    case "O": return "#aaccff";
    case "B": return "#c8d8ff";
    case "A": return "#f0f0ff";
    case "F": return "#fffce8";
    case "G": return "#ffe8a0";
    case "K": return "#ffc878";
    case "M": return "#ffaa88";
    default:  return "#e0e0e0";
  }
}

/* ─── Design themes ─── */
interface ThemeColors {
  bg: string;
  skyGradientInner: string;
  skyGradientOuter: string;
  grid: string;
  horizon: string;
  constellationLine: string;
  constellationLabel: string;
  starGlow: string;
  text: string;
  accent: string;
  borderOuter: string;
  borderInner: string;
  cardinalText: string;
}

const THEMES: Record<MapDesign, ThemeColors> = {
  midnight: {
    bg: "#0a0a12",
    skyGradientInner: "#0c0c1e",
    skyGradientOuter: "#050510",
    grid: "rgba(100,140,220,0.08)",
    horizon: "rgba(100,160,255,0.25)",
    constellationLine: "rgba(120,160,255,0.25)",
    constellationLabel: "rgba(160,190,255,0.50)",
    starGlow: "rgba(180,200,255,0.3)",
    text: "#c8d0e8",
    accent: "#8aa8e0",
    borderOuter: "#1a1a30",
    borderInner: "#2a2a50",
    cardinalText: "#8090c0",
  },
  navy: {
    bg: "#060e1c",
    skyGradientInner: "#081428",
    skyGradientOuter: "#030810",
    grid: "rgba(80,140,200,0.08)",
    horizon: "rgba(60,120,200,0.25)",
    constellationLine: "rgba(100,150,220,0.30)",
    constellationLabel: "rgba(140,180,240,0.55)",
    starGlow: "rgba(150,190,255,0.3)",
    text: "#b0c4e8",
    accent: "#5a8ec0",
    borderOuter: "#0d1a30",
    borderInner: "#1a3050",
    cardinalText: "#6090c0",
  },
  warm: {
    bg: "#0e0a08",
    skyGradientInner: "#12100e",
    skyGradientOuter: "#080604",
    grid: "rgba(200,170,120,0.06)",
    horizon: "rgba(200,160,100,0.20)",
    constellationLine: "rgba(200,180,140,0.20)",
    constellationLabel: "rgba(220,200,160,0.50)",
    starGlow: "rgba(255,220,160,0.3)",
    text: "#e0d0b0",
    accent: "#c8a870",
    borderOuter: "#1a1408",
    borderInner: "#3a3020",
    cardinalText: "#a09070",
  },
};

/* Full constellation names for labels */
const CONST_NAMES: Record<string, string> = {
  Ori: "Orion", UMa: "Ursa Major", Cas: "Cassiopeia", Cyg: "Cygnus",
  Leo: "Leo", Sco: "Scorpius", Gem: "Gemini", Tau: "Taurus",
  Lyr: "Lyra", Aql: "Aquila", CMa: "Canis Major", UMi: "Ursa Minor",
  Per: "Perseus", Boo: "Boötes", Peg: "Pegasus", And: "Andromeda",
  Vir: "Virgo", Ari: "Aries", Lib: "Libra", Cnc: "Cancer",
  Psc: "Pisces", Cap: "Capricornus", Sgr: "Sagittarius", Aqr: "Aquarius",
  Cep: "Cepheus", Dra: "Draco", Her: "Hercules", CrB: "Corona Borealis",
};

/* ================================================================
   Main component
   ================================================================ */
export default function CircularStarMap({
  stars,
  lat,
  lng,
  date,
  time = "22:00",
  topText = "",
  bottomText = "",
  locationLabel = "",
  design = "midnight",
  size = 800,
  highlightStar = null,
  intimateMessage = "",
}: CircularStarMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [bgImg, setBgImg] = useState<HTMLImageElement | null>(null);

  /* Load background image once */
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => setBgImg(img);
    img.src = STARMAP_BG;
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const S = size;
    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    canvas.width = S * dpr;
    canvas.height = S * dpr;
    canvas.style.width = S + "px";
    canvas.style.height = S + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const theme = THEMES[design];
    const cx = S / 2;
    const cy = S / 2;
    const margin = S * 0.12;  // space for text/border around the circle
    const R = (S - margin * 2) / 2; // radius of the sky disk

    /* ---------- Parse date & time ---------- */
    const [y, m, d] = (date || "2024-06-15").split("-").map(Number);
    const [hh, mm] = (time || "22:00").split(":").map(Number);
    const dt = new Date(y, m - 1, d, hh, mm, 0);
    const jd = dateToJD(dt);
    const lst = getLST(jd, lng);

    /* ======== BACKGROUND ======== */
    if (bgImg) {
      // Draw background image covering the full canvas
      const imgAR = bgImg.naturalWidth / bgImg.naturalHeight;
      let drawW = S, drawH = S;
      let drawX = 0, drawY = 0;
      if (imgAR > 1) { drawH = S; drawW = S * imgAR; drawX = -(drawW - S) / 2; }
      else { drawW = S; drawH = S / imgAR; drawY = -(drawH - S) / 2; }
      ctx.drawImage(bgImg, drawX, drawY, drawW, drawH);
      // Dark overlay for readability
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.fillRect(0, 0, S, S);
    } else {
      ctx.fillStyle = theme.bg;
      ctx.fillRect(0, 0, S, S);
    }

    /* ======== OUTER DECORATIVE BORDER ======== */
    // Outer ring
    ctx.beginPath();
    ctx.arc(cx, cy, R + margin * 0.6, 0, Math.PI * 2);
    ctx.strokeStyle = theme.borderInner;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Second ring
    ctx.beginPath();
    ctx.arc(cx, cy, R + margin * 0.35, 0, Math.PI * 2);
    ctx.strokeStyle = theme.borderInner;
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Tick marks around the outer ring (degree ticks like a compass)
    for (let deg = 0; deg < 360; deg += 5) {
      const rad = deg * D2R;
      const r1 = R + margin * 0.36;
      const r2 = R + margin * (deg % 15 === 0 ? 0.55 : deg % 10 === 0 ? 0.48 : 0.42);
      ctx.beginPath();
      ctx.moveTo(cx + Math.sin(rad) * r1, cy - Math.cos(rad) * r1);
      ctx.lineTo(cx + Math.sin(rad) * r2, cy - Math.cos(rad) * r2);
      ctx.strokeStyle = theme.borderInner;
      ctx.lineWidth = deg % 15 === 0 ? 1.2 : 0.5;
      ctx.stroke();
    }

    /* ======== SKY DISK ======== */
    // Gradient fill
    const skyGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
    skyGrad.addColorStop(0, theme.skyGradientInner);
    skyGrad.addColorStop(1, theme.skyGradientOuter);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = skyGrad;
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

    // Subtle Milky Way band
    drawMilkyWay(ctx, cx, cy, R, lat, lst, theme);

    /* ======== COORDINATE GRID ======== */
    // Altitude circles (every 30°)
    ctx.strokeStyle = theme.grid;
    ctx.lineWidth = 0.6;
    for (let alt = 0; alt <= 90; alt += 30) {
      const rr = Math.cos(alt * D2R) / (1 + Math.sin(alt * D2R));
      ctx.beginPath();
      ctx.arc(cx, cy, rr * R, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Azimuth lines (every 30°)
    for (let az = 0; az < 360; az += 30) {
      const rad = az * D2R;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.sin(rad) * R, cy - Math.cos(rad) * R);
      ctx.stroke();
    }

    // Horizon ring
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.strokeStyle = theme.horizon;
    ctx.lineWidth = 2;
    ctx.stroke();

    /* ======== Project helper ======== */
    function project(raH: number, decDeg: number): { x: number; y: number } | null {
      const { alt, az } = raDecToAltAz(raH, decDeg, lat, lst);
      const p = stereoProject(alt, az);
      if (!p) return null;
      return { x: cx + p.x * R, y: cy + p.y * R };
    }

    /* ======== CONSTELLATION LINES ======== */
    ctx.strokeStyle = theme.constellationLine;
    ctx.lineWidth = 1;
    for (const [, segs] of Object.entries(CL)) {
      for (const [[r1, d1], [r2, d2]] of segs) {
        const p1 = project(r1, d1);
        const p2 = project(r2, d2);
        if (p1 && p2) {
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
      }
    }

    /* ======== CONSTELLATION LABELS ======== */
    ctx.font = `${Math.max(8, S * 0.012)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = theme.constellationLabel;
    for (const [abbr, [raH, decDeg]] of Object.entries(CONSTELLATION_LABELS)) {
      const p = project(raH, decDeg);
      if (p) {
        const name = CONST_NAMES[abbr] || abbr;
        ctx.fillText(name, p.x, p.y);
      }
    }

    /* ======== STARS ======== */
    const sortedStars = [...stars].sort((a, b) => b.mag - a.mag); // dimmer first
    for (const star of sortedStars) {
      const p = project(star.ra, star.dec);
      if (!p) continue;

      const mag = star.mag;
      // Size: brightest (mag~-1.5) → ~4px, dimmest (mag~6.5) → ~0.5px
      const radius = Math.max(0.4, (6.5 - mag) / 6.5 * (S * 0.005));
      const col = spectColor(star.spect);

      // Glow for bright stars
      if (mag < 3) {
        const glowR = radius * (3 - mag + 2);
        const glow = ctx.createRadialGradient(p.x, p.y, radius * 0.3, p.x, p.y, glowR);
        glow.addColorStop(0, col.replace(")", ",0.3)").replace("rgb(", "rgba("));
        glow.addColorStop(1, "transparent");
        ctx.beginPath();
        ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
        ctx.fillStyle = glow;
        ctx.fill();
      }

      // Star dot
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();

      // 4-point diffraction spikes for very bright stars
      if (mag < 1.5) {
        ctx.strokeStyle = col.replace(")", ",0.3)").replace("rgb(", "rgba(");
        ctx.lineWidth = 0.5;
        const spikeLen = radius * 3;
        for (let angle = 0; angle < 4; angle++) {
          const a = (angle * Math.PI) / 4 + Math.PI / 8;
          ctx.beginPath();
          ctx.moveTo(p.x - Math.cos(a) * spikeLen, p.y - Math.sin(a) * spikeLen);
          ctx.lineTo(p.x + Math.cos(a) * spikeLen, p.y + Math.sin(a) * spikeLen);
          ctx.stroke();
        }
      }
    }

    /* ======== HIGHLIGHT SELECTED STAR ======== */
    if (highlightStar) {
      const hp = project(highlightStar.ra, highlightStar.dec);
      if (hp) {
        // Outer animated-style rings (static but multi-layered for elegance)
        const ringColors = [
          { r: 18, opacity: 0.08 },
          { r: 14, opacity: 0.12 },
          { r: 10, opacity: 0.20 },
          { r: 7,  opacity: 0.35 },
        ];
        for (const ring of ringColors) {
          ctx.beginPath();
          ctx.arc(hp.x, hp.y, ring.r, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(251, 191, 36, ${ring.opacity})`;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        // Golden glow behind the star
        const glowGrad = ctx.createRadialGradient(hp.x, hp.y, 0, hp.x, hp.y, 22);
        glowGrad.addColorStop(0, "rgba(251, 191, 36, 0.5)");
        glowGrad.addColorStop(0.3, "rgba(251, 191, 36, 0.15)");
        glowGrad.addColorStop(1, "rgba(251, 191, 36, 0)");
        ctx.beginPath();
        ctx.arc(hp.x, hp.y, 22, 0, Math.PI * 2);
        ctx.fillStyle = glowGrad;
        ctx.fill();

        // Bright golden star dot
        ctx.beginPath();
        ctx.arc(hp.x, hp.y, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = "#fbbf24";
        ctx.fill();

        // 4-point diffraction spikes
        ctx.strokeStyle = "rgba(251, 191, 36, 0.5)";
        ctx.lineWidth = 0.8;
        const sLen = 16;
        for (let a = 0; a < 4; a++) {
          const angle = (a * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(hp.x - Math.cos(angle) * sLen, hp.y - Math.sin(angle) * sLen);
          ctx.lineTo(hp.x + Math.cos(angle) * sLen, hp.y + Math.sin(angle) * sLen);
          ctx.stroke();
        }

        // Star name label with elegant styling
        const starLabelFontSize = Math.max(10, S * 0.016);
        ctx.font = `italic ${starLabelFontSize}px "Playfair Display", Georgia, serif`;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";

        const labelText = `★ ${highlightStar.name}`;
        const labelW = ctx.measureText(labelText).width;
        const labelX = hp.x + 20;
        const labelY = hp.y - 2;

        // Small connecting line from star to label
        ctx.beginPath();
        ctx.moveTo(hp.x + 8, hp.y);
        ctx.lineTo(labelX - 4, labelY);
        ctx.strokeStyle = "rgba(251, 191, 36, 0.4)";
        ctx.lineWidth = 0.6;
        ctx.stroke();

        // Label background pill
        ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
        const pillPad = 6;
        const pillH = starLabelFontSize + 6;
        ctx.beginPath();
        const pillX = labelX - pillPad;
        const pillY = labelY - pillH / 2;
        const pillW = labelW + pillPad * 2;
        const pillR = pillH / 2;
        ctx.moveTo(pillX + pillR, pillY);
        ctx.lineTo(pillX + pillW - pillR, pillY);
        ctx.quadraticCurveTo(pillX + pillW, pillY, pillX + pillW, pillY + pillR);
        ctx.quadraticCurveTo(pillX + pillW, pillY + pillH, pillX + pillW - pillR, pillY + pillH);
        ctx.lineTo(pillX + pillR, pillY + pillH);
        ctx.quadraticCurveTo(pillX, pillY + pillH, pillX, pillY + pillR);
        ctx.quadraticCurveTo(pillX, pillY, pillX + pillR, pillY);
        ctx.fill();

        // Border of pill
        ctx.strokeStyle = "rgba(251, 191, 36, 0.35)";
        ctx.lineWidth = 0.8;
        ctx.stroke();

        // Label text
        ctx.fillStyle = "#fbbf24";
        ctx.fillText(labelText, labelX, labelY);
      }
    }

    /* ======== INTIMATE MESSAGE ON THE MAP ======== */
    if (intimateMessage && intimateMessage.trim()) {
      ctx.save();
      const msg = intimateMessage.trim();

      // Position: bottom-center inside the sky disk, above horizon
      const msgFontSize = Math.max(11, S * 0.018);
      const msgFont = `italic 300 ${msgFontSize}px "Playfair Display", Georgia, serif`;
      ctx.font = msgFont;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      // Word-wrap the message into lines
      const maxWidth = R * 1.2;
      const words = msg.split(" ");
      const lines: string[] = [];
      let currentLine = "";
      for (const word of words) {
        const testLine = currentLine ? currentLine + " " + word : word;
        if (ctx.measureText(testLine).width > maxWidth && currentLine) {
          lines.push(currentLine);
          currentLine = word;
        } else {
          currentLine = testLine;
        }
      }
      if (currentLine) lines.push(currentLine);

      const lineHeight = msgFontSize * 1.6;
      const totalH = lines.length * lineHeight;
      const msgY = cy + R * 0.55 - totalH / 2;

      // Semi-transparent backdrop behind the message
      const backdropW = maxWidth + 40;
      const backdropH = totalH + 24;
      const bdX = cx - backdropW / 2;
      const bdY = msgY - lineHeight * 0.5 - 8;
      const bdR = 8;

      ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
      ctx.beginPath();
      ctx.moveTo(bdX + bdR, bdY);
      ctx.lineTo(bdX + backdropW - bdR, bdY);
      ctx.quadraticCurveTo(bdX + backdropW, bdY, bdX + backdropW, bdY + bdR);
      ctx.lineTo(bdX + backdropW, bdY + backdropH - bdR);
      ctx.quadraticCurveTo(bdX + backdropW, bdY + backdropH, bdX + backdropW - bdR, bdY + backdropH);
      ctx.lineTo(bdX + bdR, bdY + backdropH);
      ctx.quadraticCurveTo(bdX, bdY + backdropH, bdX, bdY + backdropH - bdR);
      ctx.lineTo(bdX, bdY + bdR);
      ctx.quadraticCurveTo(bdX, bdY, bdX + bdR, bdY);
      ctx.closePath();
      ctx.fill();

      // Subtle golden border
      ctx.strokeStyle = `rgba(251, 191, 36, 0.15)`;
      ctx.lineWidth = 0.8;
      ctx.stroke();

      // Small decorative element: «  » quotes
      const quoteSize = Math.max(8, S * 0.012);
      ctx.font = `${quoteSize}px "Playfair Display", Georgia, serif`;
      ctx.fillStyle = "rgba(251, 191, 36, 0.4)";
      ctx.fillText("« »", cx, msgY - lineHeight * 0.6);

      // Render each line
      ctx.font = msgFont;
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], cx, msgY + i * lineHeight);
      }

      // Tiny decorative line beneath
      ctx.beginPath();
      ctx.moveTo(cx - 20, msgY + lines.length * lineHeight + 6);
      ctx.lineTo(cx + 20, msgY + lines.length * lineHeight + 6);
      ctx.strokeStyle = "rgba(251, 191, 36, 0.25)";
      ctx.lineWidth = 0.6;
      ctx.stroke();

      ctx.restore();
    }

    ctx.restore(); // un-clip

    /* ======== CARDINAL DIRECTIONS ======== */
    const cardinalFont = `bold ${Math.max(11, S * 0.018)}px sans-serif`;
    ctx.font = cardinalFont;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = theme.cardinalText;

    const cardinalR = R + margin * 0.22;
    const cardinals = [
      { label: "N", angle: 0 },
      { label: "E", angle: Math.PI / 2 },
      { label: "S", angle: Math.PI },
      { label: "W", angle: 3 * Math.PI / 2 },
    ];
    for (const { label, angle } of cardinals) {
      const x = cx + Math.sin(angle) * cardinalR;
      const y = cy - Math.cos(angle) * cardinalR;
      ctx.fillText(label, x, y);
    }

    // Intermediate directions (NE, SE, SW, NW) — smaller
    ctx.font = `${Math.max(8, S * 0.012)}px sans-serif`;
    const interCardR = R + margin * 0.20;
    const intermediates = [
      { label: "NE", angle: Math.PI / 4 },
      { label: "SE", angle: 3 * Math.PI / 4 },
      { label: "SW", angle: 5 * Math.PI / 4 },
      { label: "NW", angle: 7 * Math.PI / 4 },
    ];
    for (const { label, angle } of intermediates) {
      const x = cx + Math.sin(angle) * interCardR;
      const y = cy - Math.cos(angle) * interCardR;
      ctx.fillText(label, x, y);
    }

    /* ======== TEXT AROUND THE MAP ======== */
    // Top text — curved along the top of the circle
    if (topText) {
      ctx.save();
      ctx.fillStyle = theme.text;
      ctx.font = `bold ${Math.max(14, S * 0.028)}px "Playfair Display", Georgia, serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      drawCurvedText(ctx, topText.toUpperCase(), cx, cy, R + margin * 0.72, -Math.PI * 0.65, Math.PI * 0.65, false);
      ctx.restore();
    }

    // Bottom text — curved along the bottom
    if (bottomText) {
      ctx.save();
      ctx.fillStyle = theme.accent;
      ctx.font = `italic ${Math.max(11, S * 0.018)}px "Playfair Display", Georgia, serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      drawCurvedText(ctx, bottomText, cx, cy, R + margin * 0.72, Math.PI * 0.35, Math.PI * 0.65, true);
      ctx.restore();
    }

    // Location and date at the very bottom
    if (locationLabel || date) {
      const infoText = [locationLabel, formatDisplayDate(dt)].filter(Boolean).join("  •  ");
      ctx.save();
      ctx.fillStyle = theme.accent;
      ctx.font = `${Math.max(9, S * 0.013)}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.globalAlpha = 0.7;
      drawCurvedText(ctx, infoText, cx, cy, R + margin * 0.50, Math.PI * 0.35, Math.PI * 0.65, true);
      ctx.restore();
    }

    /* ======== Tiny star decorations in corners ======== */
    drawCornerStars(ctx, S, theme);

  }, [stars, lat, lng, date, time, topText, bottomText, locationLabel, design, size, highlightStar, intimateMessage, bgImg]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <canvas
      ref={canvasRef}
      className="rounded-lg w-full"
      style={{ maxWidth: size, aspectRatio: "1 / 1" }}
    />
  );
}

/* ================================================================
   Helper drawing functions
   ================================================================ */

/** Draw text along an arc */
function drawCurvedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number, cy: number, radius: number,
  startAngle: number, endAngle: number,
  bottom: boolean,
) {
  const chars = text.split("");
  const totalAngle = endAngle - startAngle;
  const anglePerChar = totalAngle / (chars.length + 1);

  ctx.save();
  for (let i = 0; i < chars.length; i++) {
    const angle = bottom
      ? (Math.PI / 2 + startAngle + anglePerChar * (i + 1))
      : (-Math.PI / 2 + startAngle + anglePerChar * (i + 1));

    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + (bottom ? Math.PI / 2 : -Math.PI / 2));
    if (bottom) ctx.rotate(Math.PI);
    ctx.fillText(chars[i], 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

/** Format date for display */
function formatDisplayDate(d: Date): string {
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

/** Draw a subtle Milky Way band */
function drawMilkyWay(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, R: number,
  lat: number, lst: number,
  theme: ThemeColors,
) {
  // Milky Way runs roughly along galactic equator. We approximate it
  // by drawing a broad arc through a set of RA/Dec waypoints.
  const mwPoints: [number, number][] = [
    [6.0, -28], [7.0, -15], [8.0, -5], [12.0, 62], [18.0, -24],
    [19.0, -18], [20.0, 20], [20.5, 40], [21.0, 55], [22.0, 60], [23.5, 58],
    [0.5, 60], [2.0, 58], [3.5, 50], [5.0, 30],
  ];

  const projected = mwPoints.map(([ra, dec]) => {
    const { alt, az } = raDecToAltAz(ra, dec, lat, lst);
    return stereoProject(alt, az);
  }).filter((p): p is { x: number; y: number } => p !== null);

  if (projected.length < 3) return;

  ctx.save();
  ctx.globalAlpha = 0.06;
  ctx.strokeStyle = theme.starGlow;
  ctx.lineWidth = R * 0.25;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(cx + projected[0].x * R, cy + projected[0].y * R);
  for (let i = 1; i < projected.length; i++) {
    ctx.lineTo(cx + projected[i].x * R, cy + projected[i].y * R);
  }
  ctx.stroke();
  ctx.restore();
}

/** Draw tiny decorative stars in corners */
function drawCornerStars(ctx: CanvasRenderingContext2D, S: number, theme: ThemeColors) {
  const positions = [
    [S * 0.05, S * 0.05], [S * 0.95, S * 0.05],
    [S * 0.05, S * 0.95], [S * 0.95, S * 0.95],
  ];
  ctx.fillStyle = theme.accent;
  ctx.globalAlpha = 0.3;
  for (const [x, y] of positions) {
    drawSmallStar(ctx, x, y, 4, S * 0.008, S * 0.003);
  }
  ctx.globalAlpha = 1;
}

/** Draw a small decorative n-pointed star shape */
function drawSmallStar(ctx: CanvasRenderingContext2D, x: number, y: number, points: number, outerR: number, innerR: number) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    if (i === 0) ctx.moveTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
    else ctx.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
  }
  ctx.closePath();
  ctx.fill();
}
