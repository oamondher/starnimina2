/**
 * Sky Engine — Astronomical math utilities
 * 
 * Coordinate conversions, sidereal time, B-V to RGB,
 * planet positions (VSOP87 simplified), Moon with phases.
 */

const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;
const TWO_PI = Math.PI * 2;

/* ══════════════════════════════════════════════════════════════
   COORDINATE CONVERSIONS
   ══════════════════════════════════════════════════════════════ */

/**
 * Convert Right Ascension (hours) and Declination (degrees)
 * to 3D cartesian on a unit sphere (OpenGL: Y-up, Z-toward viewer)
 */
export function raDecToCartesian(
  raHours: number,
  decDeg: number,
  radius: number = 1
): [number, number, number] {
  const ra = raHours * 15 * DEG;
  const dec = decDeg * DEG;
  const cosDec = Math.cos(dec);
  return [
    -radius * cosDec * Math.cos(ra),
    radius * Math.sin(dec),
    radius * cosDec * Math.sin(ra),
  ];
}

/**
 * Greenwich Mean Sidereal Time in hours
 */
export function gmst(date: Date): number {
  const JD = date.getTime() / 86400000 + 2440587.5;
  const T = (JD - 2451545.0) / 36525;
  let g = 280.46061837 + 360.98564736629 * (JD - 2451545.0)
    + 0.000387933 * T * T - T * T * T / 38710000;
  g = ((g % 360) + 360) % 360;
  return g / 15;
}

/**
 * Local Sidereal Time in hours
 */
export function lst(date: Date, lonDeg: number): number {
  const g = gmst(date);
  return ((g + lonDeg / 15) % 24 + 24) % 24;
}

/**
 * Convert equatorial (RA/Dec) to horizontal (Alt/Az) coordinates
 */
export function equatorialToHorizontal(
  raHours: number,
  decDeg: number,
  latDeg: number,
  lonDeg: number,
  date: Date
): { alt: number; az: number } {
  const lstHours = lst(date, lonDeg);
  const ha = (lstHours - raHours + 24) % 24 * 15;
  const haRad = ha * DEG;
  const decRad = decDeg * DEG;
  const latRad = latDeg * DEG;

  const sinAlt = Math.sin(decRad) * Math.sin(latRad)
    + Math.cos(decRad) * Math.cos(latRad) * Math.cos(haRad);
  const alt = Math.asin(sinAlt) * RAD;

  const cosAz = (Math.sin(decRad) - Math.sin(latRad) * sinAlt)
    / (Math.cos(latRad) * Math.cos(Math.asin(sinAlt)));
  let az = Math.acos(Math.max(-1, Math.min(1, cosAz))) * RAD;
  if (Math.sin(haRad) > 0) az = 360 - az;

  return { alt, az };
}

/**
 * Row-major 3×3 rotation from the equatorial frame of `raDecToCartesian`
 * to the horizontal scene frame (Y = zenith, North = +Z, East = −X).
 * East must be −X: it is the only proper rotation (det = +1), so the sky is not mirrored.
 */
export function equatorialToHorizonMatrix(latDeg: number, lstHours: number): number[] {
  const phi = latDeg * DEG;
  const th = lstHours * 15 * DEG;
  const sp = Math.sin(phi), cp = Math.cos(phi);
  const st = Math.sin(th), ct = Math.cos(th);
  return [
    -st, 0, -ct,
    -cp * ct, sp, cp * st,
    sp * ct, cp, -sp * st,
  ];
}

/** Unit vector in the horizontal scene frame for an altitude/azimuth (degrees, az from N through E) */
export function horizonVector(altDeg: number, azDeg: number): [number, number, number] {
  const a = altDeg * DEG, z = azDeg * DEG;
  return [-Math.sin(z) * Math.cos(a), Math.sin(a), Math.cos(z) * Math.cos(a)];
}

/** Altitude/azimuth (degrees) of a horizontal-frame direction */
export function vectorToAltAz(x: number, y: number, z: number): { alt: number; az: number } {
  const len = Math.hypot(x, y, z) || 1;
  const alt = Math.asin(Math.max(-1, Math.min(1, y / len))) * RAD;
  const az = ((Math.atan2(-x, z) * RAD) % 360 + 360) % 360;
  return { alt, az };
}

/** Julian Day from Date */
function JD(date: Date): number {
  return date.getTime() / 86400000 + 2440587.5;
}

/** Julian centuries from J2000.0 */
function T(date: Date): number {
  return (JD(date) - 2451545.0) / 36525;
}

/** Obliquity of the ecliptic in radians */
function obliquity(t: number): number {
  return (23.439291 - 0.0130042 * t) * DEG;
}

/** Ecliptic (lon, lat) → Equatorial (RA hours, Dec degrees) */
function eclipticToEquatorial(
  lonRad: number,
  latRad: number,
  eps: number
): { ra: number; dec: number } {
  const sinLon = Math.sin(lonRad);
  const cosLon = Math.cos(lonRad);
  const sinLat = Math.sin(latRad);
  const cosLat = Math.cos(latRad);
  const sinEps = Math.sin(eps);
  const cosEps = Math.cos(eps);

  const ra = Math.atan2(
    sinLon * cosEps - Math.tan(latRad) * sinEps,
    cosLon
  );
  const dec = Math.asin(
    sinLat * cosEps + cosLat * sinEps * sinLon
  );

  return {
    ra: ((ra * RAD / 15) % 24 + 24) % 24,
    dec: dec * RAD,
  };
}

/* ══════════════════════════════════════════════════════════════
   SUN POSITION
   ══════════════════════════════════════════════════════════════ */

export function sunPosition(date: Date): { ra: number; dec: number; eclLon: number } {
  const t = T(date);
  const L0 = (280.46646 + 36000.76983 * t + 0.0003032 * t * t) % 360;
  const M = (357.52911 + 35999.05029 * t - 0.0001537 * t * t) % 360;
  const Mrad = M * DEG;

  const C = (1.914602 - 0.004817 * t) * Math.sin(Mrad)
    + 0.019993 * Math.sin(2 * Mrad)
    + 0.000289 * Math.sin(3 * Mrad);

  const sunLon = (L0 + C) * DEG;
  const eps = obliquity(t);

  const ra = Math.atan2(Math.cos(eps) * Math.sin(sunLon), Math.cos(sunLon));
  const dec = Math.asin(Math.sin(eps) * Math.sin(sunLon));

  return {
    ra: ((ra * RAD / 15) % 24 + 24) % 24,
    dec: dec * RAD,
    eclLon: ((L0 + C) % 360 + 360) % 360,
  };
}

/* ══════════════════════════════════════════════════════════════
   MOON POSITION + PHASE
   ══════════════════════════════════════════════════════════════ */

export interface MoonData {
  ra: number;
  dec: number;
  phase: number;        // 0 = new, 0.5 = full, 1 = new
  illumination: number; // 0–1 fraction illuminated
  posAngle: number;     // position angle of bright limb in degrees
  angularDiam: number;  // angular diameter in degrees
}

export function moonPosition(date: Date): MoonData {
  const t = T(date);

  // Fundamental arguments (degrees)
  const Lp = (218.3165 + 481267.8813 * t) % 360;  // Moon mean longitude
  const D  = (297.8502 + 445267.1115 * t) % 360;   // Mean elongation
  const M  = (357.5291 + 35999.0503 * t) % 360;    // Sun mean anomaly
  const Mp = (134.9634 + 477198.8676 * t) % 360;   // Moon mean anomaly
  const F  = (93.2721 + 483202.0175 * t) % 360;    // Moon argument of latitude

  const Dr = D * DEG, Mr = M * DEG, Mpr = Mp * DEG, Fr = F * DEG;

  // Ecliptic longitude (major terms)
  const lon = Lp
    + 6.289 * Math.sin(Mpr)
    + 1.274 * Math.sin(2 * Dr - Mpr)
    + 0.658 * Math.sin(2 * Dr)
    + 0.214 * Math.sin(2 * Mpr)
    - 0.186 * Math.sin(Mr)
    - 0.114 * Math.sin(2 * Fr);

  // Ecliptic latitude
  const lat = 5.128 * Math.sin(Fr)
    + 0.281 * Math.sin(Mpr + Fr)
    + 0.278 * Math.sin(Mpr - Fr);

  // Distance (km) for angular size
  const dist = 385001
    - 20905 * Math.cos(Mpr)
    - 3699 * Math.cos(2 * Dr - Mpr)
    - 2956 * Math.cos(2 * Dr);

  const eps = obliquity(t);
  const { ra, dec } = eclipticToEquatorial(lon * DEG, lat * DEG, eps);

  // Angular diameter (Moon physical radius ~1737 km)
  const angularDiam = 2 * Math.atan(1737 / dist) * RAD;

  // Phase calculation
  const sun = sunPosition(date);
  const sunLon = sun.eclLon;
  const elongation = ((lon - sunLon) % 360 + 360) % 360;
  const phase = elongation / 360;   // 0 = new, ~0.5 = full
  const illumination = (1 - Math.cos(elongation * DEG)) / 2;

  // Position angle of the bright limb
  const sunRaRad = sun.ra * 15 * DEG;
  const moonRaRad = ra * 15 * DEG;
  const sunDecRad = sun.dec * DEG;
  const moonDecRad = dec * DEG;
  const posAngle = Math.atan2(
    Math.cos(sunDecRad) * Math.sin(sunRaRad - moonRaRad),
    Math.sin(sunDecRad) * Math.cos(moonDecRad)
      - Math.cos(sunDecRad) * Math.sin(moonDecRad) * Math.cos(sunRaRad - moonRaRad)
  ) * RAD;

  return { ra, dec, phase, illumination, posAngle, angularDiam };
}

/* ══════════════════════════════════════════════════════════════
   PLANET POSITIONS — VSOP87 Simplified
   ══════════════════════════════════════════════════════════════ */

export interface PlanetData {
  name: string;
  ra: number;
  dec: number;
  mag: number;
  angularDiam: number;  // arcseconds
  color: [number, number, number];
  symbol: string;
  distAU: number;       // distance from Earth in AU
  radiusKm: number;     // equatorial radius in km
  phase: number;        // illuminated fraction 0-1
  description: string;  // short description
}

// Orbital elements for planets at J2000.0 + rates per century
// [a, e, I, L, longPeri, longNode] and their rates
interface OrbitalElements {
  a: number; e: number; I: number; L: number; w: number; O: number;
  aR: number; eR: number; IR: number; LR: number; wR: number; OR: number;
}

const PLANET_ELEMENTS: Record<string, OrbitalElements> = {
  Mercury: { a: 0.38710, e: 0.20563, I: 7.005, L: 252.251, w: 77.457, O: 48.331,
             aR: 0, eR: 0.00002, IR: -0.006, LR: 149472.675, wR: 0.160, OR: -0.125 },
  Venus:   { a: 0.72333, e: 0.00677, I: 3.395, L: 181.980, w: 131.564, O: 76.680,
             aR: 0, eR: -0.00005, IR: -0.008, LR: 58517.816, wR: 0.030, OR: -0.278 },
  Mars:    { a: 1.52368, e: 0.09340, I: 1.850, L: 355.453, w: 336.061, O: 49.558,
             aR: 0, eR: 0.00008, IR: -0.013, LR: 19140.299, wR: 0.443, OR: -0.295 },
  Jupiter: { a: 5.20260, e: 0.04849, I: 1.303, L: 34.351, w: 14.331, O: 100.464,
             aR: 0, eR: 0.00016, IR: -0.019, LR: 3034.906, wR: 0.385, OR: 0.177 },
  Saturn:  { a: 9.55491, e: 0.05551, I: 2.489, L: 50.077, w: 93.057, O: 113.666,
             aR: 0, eR: -0.00035, IR: 0.003, LR: 1222.114, wR: 0.575, OR: -0.268 },
  // JPL "Approximate Positions of the Planets", Table 1 (valid 1800–2050)
  Uranus:  { a: 19.18916, e: 0.04726, I: 0.773, L: 313.238, w: 170.954, O: 74.017,
             aR: -0.00196, eR: -0.00004, IR: -0.002, LR: 428.482, wR: 0.408, OR: 0.042 },
  Neptune: { a: 30.06992, e: 0.00859, I: 1.770, L: -55.120, w: 44.965, O: 131.784,
             aR: 0.00026, eR: 0.00005, IR: 0.000, LR: 218.459, wR: -0.322, OR: -0.005 },
};

const PLANET_COLORS: Record<string, [number, number, number]> = {
  Mercury: [0.75, 0.75, 0.72],
  Venus:   [1.0, 0.95, 0.8],
  Mars:    [1.0, 0.5, 0.3],
  Jupiter: [1.0, 0.85, 0.6],
  Saturn:  [1.0, 0.9, 0.65],
  Uranus:  [0.7, 0.9, 0.95],
  Neptune: [0.45, 0.6, 1.0],
};

const PLANET_SYMBOLS: Record<string, string> = {
  Mercury: "☿", Venus: "♀", Mars: "♂", Jupiter: "♃", Saturn: "♄", Uranus: "⛢", Neptune: "♆",
};

const PLANET_RADII_KM: Record<string, number> = {
  Mercury: 2440, Venus: 6052, Mars: 3390, Jupiter: 69911, Saturn: 58232, Uranus: 25362, Neptune: 24622,
};

/** Physical data used by the true-scale planet renderer (IAU WGCCRE 2015 poles, J2000) */
export interface PlanetPhysical {
  nameFr: string;
  poleRa: number;          // hours
  poleDec: number;         // degrees
  rotationHours: number;   // sidereal rotation; negative = retrograde
  kind: string;            // short French description of the body type
}

export const PLANET_PHYSICAL: Record<string, PlanetPhysical> = {
  Mercury: { nameFr: "Mercure", poleRa: 281.01 / 15, poleDec: 61.42, rotationHours: 1407.6, kind: "Planète tellurique" },
  Venus:   { nameFr: "Vénus",   poleRa: 272.76 / 15, poleDec: 67.16, rotationHours: -5832.5, kind: "Planète tellurique" },
  Mars:    { nameFr: "Mars",    poleRa: 317.68 / 15, poleDec: 52.89, rotationHours: 24.623, kind: "Planète tellurique" },
  Jupiter: { nameFr: "Jupiter", poleRa: 268.06 / 15, poleDec: 64.50, rotationHours: 9.925, kind: "Géante gazeuse" },
  Saturn:  { nameFr: "Saturne", poleRa: 40.59 / 15,  poleDec: 83.54, rotationHours: 10.656, kind: "Géante gazeuse" },
  Uranus:  { nameFr: "Uranus",  poleRa: 257.31 / 15, poleDec: -15.18, rotationHours: -17.24, kind: "Géante de glace" },
  Neptune: { nameFr: "Neptune", poleRa: 299.36 / 15, poleDec: 43.46, rotationHours: 16.11, kind: "Géante de glace" },
};

const PLANET_DESCRIPTIONS: Record<string, string> = {
  Mercury: "Mercury is the smallest planet in the Solar System and the closest to the Sun. Its orbital period around the Sun of 87.97 Earth days is the shortest of all the planets.",
  Venus: "Venus is the second planet from the Sun. It is sometimes called Earth's 'sister planet' because of their similar size and mass. Venus has a thick, toxic atmosphere filled with carbon dioxide.",
  Mars: "Mars is the fourth planet from the Sun and the second-smallest planet in the Solar System. Mars carries the name of the Roman god of war and is often called the 'Red Planet'.",
  Jupiter: "Jupiter is the fifth planet from the Sun and the largest in the Solar System. It is a gas giant with a mass nearly 2.5 times that of all the other planets combined.",
  Saturn: "Saturn is the sixth planet from the Sun and the second-largest in the Solar System, after Jupiter. It is best known for its prominent ring system made up of ice and rock particles.",
  Uranus: "Uranus is the seventh planet from the Sun, an ice giant whose rotation axis is tilted by about 98°, so it rolls around the Sun on its side.",
  Neptune: "Neptune is the eighth and farthest known planet from the Sun, an ice giant with the strongest winds measured in the Solar System.",
};

/** Solve Kepler's equation M = E - e*sin(E) by Newton-Raphson */
function solveKepler(M: number, e: number): number {
  let E = M + e * Math.sin(M) * (1 + e * Math.cos(M));
  for (let i = 0; i < 10; i++) {
    const dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= dE;
    if (Math.abs(dE) < 1e-9) break;
  }
  return E;
}

/** Get planet heliocentric coordinates */
function heliocentricPosition(
  elem: OrbitalElements,
  t: number
): { x: number; y: number; z: number; r: number } {
  const a = elem.a + elem.aR * t;
  const e = elem.e + elem.eR * t;
  const I = (elem.I + elem.IR * t) * DEG;
  const L = (elem.L + elem.LR * t) * DEG;
  const w = (elem.w + elem.wR * t) * DEG;
  const O = (elem.O + elem.OR * t) * DEG;

  const M = L - w;  // Mean anomaly
  const E = solveKepler(M, e);

  // True anomaly + distance
  const xp = a * (Math.cos(E) - e);
  const yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const r = Math.sqrt(xp * xp + yp * yp);
  const v = Math.atan2(yp, xp);

  // Heliocentric ecliptic (J2000)
  const argPeri = w - O;
  const cosO = Math.cos(O), sinO = Math.sin(O);
  const cosI = Math.cos(I), sinI = Math.sin(I);
  const cosVW = Math.cos(v + argPeri), sinVW = Math.sin(v + argPeri);

  return {
    x: r * (cosO * cosVW - sinO * sinVW * cosI),
    y: r * (sinO * cosVW + cosO * sinVW * cosI),
    z: r * (sinVW * sinI),
    r,
  };
}

/** Earth's orbital elements */
const EARTH_ELEMENTS: OrbitalElements = {
  a: 1.00000, e: 0.01671, I: 0.000, L: 100.464, w: 102.937, O: 0,
  aR: 0, eR: -0.00004, IR: -0.013, LR: 36000.770, wR: 0.323, OR: 0,
};

/**
 * Calculate positions of all visible planets
 */
export function planetPositions(date: Date): PlanetData[] {
  const t_val = T(date);
  const eps = obliquity(t_val);

  // Earth's heliocentric position
  const earth = heliocentricPosition(EARTH_ELEMENTS, t_val);

  const planets: PlanetData[] = [];

  for (const [name, elem] of Object.entries(PLANET_ELEMENTS)) {
    const helio = heliocentricPosition(elem, t_val);

    // Geocentric ecliptic coordinates
    const dx = helio.x - earth.x;
    const dy = helio.y - earth.y;
    const dz = helio.z - earth.z;
    const geocDist = Math.sqrt(dx * dx + dy * dy + dz * dz);

    // Ecliptic longitude/latitude
    const eclLon = Math.atan2(dy, dx);
    const eclLat = Math.atan2(dz, Math.sqrt(dx * dx + dy * dy));

    // Equatorial coordinates
    const { ra, dec } = eclipticToEquatorial(eclLon, eclLat, eps);

    // Approximate apparent magnitude
    // Using simplified formula: V ≈ V(1,0) + 5*log10(r*geocDist)
    const V10: Record<string, number> = {
      Mercury: -0.36, Venus: -4.34, Mars: -1.51, Jupiter: -9.25, Saturn: -8.88, Uranus: -7.19, Neptune: -6.87,
    };
    const phaseAngle = Math.acos(
      (helio.r * helio.r + geocDist * geocDist - (earth.r ?? 1) * (earth.r ?? 1))
      / (2 * helio.r * geocDist)
    );
    const a = phaseAngle * RAD;
    // Venus: Mallama & Hilton (2018) phase curve (valid α < 163.7°); others: opposition value only
    const mag = name === "Venus"
      ? -4.384 + 5 * Math.log10(helio.r * geocDist)
        - 1.044e-3 * a + 3.687e-4 * a * a - 2.814e-6 * a ** 3 + 8.938e-9 * a ** 4
      : (V10[name] ?? 0) + 5 * Math.log10(helio.r * geocDist);

    // Angular diameter (arcseconds) — approximate equatorial radii in AU
    const radiiAU: Record<string, number> = {
      Mercury: 1.63e-5, Venus: 4.045e-5, Mars: 2.27e-5,
      Jupiter: 4.778e-4, Saturn: 4.028e-4, Uranus: 1.695e-4, Neptune: 1.646e-4,
    };
    const angDiam = 2 * (radiiAU[name] ?? 1e-5) / geocDist * 206265;

    // Phase (illuminated fraction) from phase angle
    const illuminatedFraction = (1 + Math.cos(phaseAngle)) / 2;

    planets.push({
      name,
      ra,
      dec,
      mag: Math.round(mag * 10) / 10,
      angularDiam: angDiam,
      color: PLANET_COLORS[name] ?? [1, 1, 1],
      symbol: PLANET_SYMBOLS[name] ?? "●",
      distAU: Math.round(geocDist * 100) / 100,
      radiusKm: PLANET_RADII_KM[name] ?? 0,
      phase: Math.round(illuminatedFraction * 100),
      description: PLANET_DESCRIPTIONS[name] ?? "",
    });
  }

  return planets;
}

/**
 * Convert B-V color index to RGB using Ballesteros' formula (2012)
 * https://arxiv.org/abs/1201.1809
 */
export function bvToRGB(bv: number): [number, number, number] {
  // Clamp B-V to valid range
  bv = Math.max(-0.4, Math.min(2.0, bv));
  
  // Temperature from B-V (Ballesteros formula)
  const T = 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62));
  
  // Astrophotography palette keyed on temperature: deep orange M giants,
  // warm K, cream G, white F, then ever bluer A/B/O. Never green-dominant.
  const STOPS: [number, number, number, number][] = [
    [3000, 1.0, 0.56, 0.30],
    [4000, 1.0, 0.72, 0.47],
    [5200, 1.0, 0.86, 0.70],
    [6000, 1.0, 0.95, 0.88],
    [7000, 0.95, 0.96, 1.0],
    [9000, 0.80, 0.87, 1.0],
    [15000, 0.66, 0.77, 1.0],
    [30000, 0.58, 0.70, 1.0],
  ];
  let r = STOPS[0][1], g = STOPS[0][2], b = STOPS[0][3];
  if (T >= STOPS[STOPS.length - 1][0]) {
    [, r, g, b] = STOPS[STOPS.length - 1];
  } else {
    for (let i = 1; i < STOPS.length; i++) {
      if (T < STOPS[i][0]) {
        const [t0, r0, g0, b0] = STOPS[i - 1];
        const [t1, r1, g1, b1] = STOPS[i];
        const k = Math.max(0, (T - t0) / (t1 - t0));
        r = r0 + (r1 - r0) * k; g = g0 + (g1 - g0) * k; b = b0 + (b1 - b0) * k;
        break;
      }
    }
  }

  // Normalize so brightest channel = 1
  const mx = Math.max(r, g, b, 0.001);
  return [r / mx, g / mx, b / mx];
}

/**
 * Convert spectral type string to approximate B-V
 */
export function spectToBV(spect: string): number {
  if (!spect) return 0.65; // G2 default (sun-like)
  const cls = spect[0]?.toUpperCase();
  const lookup: Record<string, number> = {
    'O': -0.33, 'B': -0.17, 'A': 0.0,
    'F': 0.35,  'G': 0.65,  'K': 1.15, 'M': 1.55,
  };
  return lookup[cls] ?? 0.65;
}

/**
 * Star apparent size in pixels from magnitude
 * Uses a logarithmic scale
 */
export function magToSize(mag: number, fov: number): number {
  const baseFov = 60;
  const zoomFactor = baseFov / Math.max(fov, 1);
  const flux = Math.pow(10, -0.4 * (mag - (-1.5))); // relative to Sirius
  return Math.max(0.5, Math.min(40, Math.sqrt(flux) * 6 * zoomFactor));
}

/**
 * Star brightness (alpha) from magnitude
 */
export function magToAlpha(mag: number, limitMag: number): number {
  if (mag > limitMag) return 0;
  const t = (limitMag - mag) / (limitMag + 1.5);
  return Math.max(0.05, Math.min(1, t * t));
}
