/**
 * Sky Engine — Astronomical math utilities
 * 
 * Coordinate conversions, sidereal time, B-V to RGB, etc.
 */

const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;

/**
 * Convert Right Ascension (hours) and Declination (degrees)
 * to 3D cartesian on a unit sphere (OpenGL: Y-up, Z-toward viewer)
 */
export function raDecToCartesian(
  raHours: number,
  decDeg: number,
  radius: number = 1
): [number, number, number] {
  const ra = raHours * 15 * DEG; // hours → degrees → radians
  const dec = decDeg * DEG;
  const cosDec = Math.cos(dec);
  return [
    -radius * cosDec * Math.cos(ra),  // X (negated for inside-sphere view)
    radius * Math.sin(dec),            // Y (up)
    radius * cosDec * Math.sin(ra),    // Z
  ];
}

/**
 * Greenwich Mean Sidereal Time in hours
 */
export function gmst(date: Date): number {
  const JD = date.getTime() / 86400000 + 2440587.5;
  const T = (JD - 2451545.0) / 36525;
  let gmst = 280.46061837 + 360.98564736629 * (JD - 2451545.0)
    + 0.000387933 * T * T - T * T * T / 38710000;
  gmst = ((gmst % 360) + 360) % 360;
  return gmst / 15; // degrees → hours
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
  const ha = (lstHours - raHours + 24) % 24 * 15; // hour angle in degrees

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
 * Sun position (approximate, good enough for atmospheric rendering)
 * Returns RA in hours, Dec in degrees
 */
export function sunPosition(date: Date): { ra: number; dec: number } {
  const JD = date.getTime() / 86400000 + 2440587.5;
  const T = (JD - 2451545.0) / 36525;
  
  // Mean longitude
  const L0 = (280.46646 + 36000.76983 * T + 0.0003032 * T * T) % 360;
  // Mean anomaly
  const M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) % 360;
  const Mrad = M * DEG;
  
  // Equation of center
  const C = (1.914602 - 0.004817 * T) * Math.sin(Mrad)
    + 0.019993 * Math.sin(2 * Mrad)
    + 0.000289 * Math.sin(3 * Mrad);
  
  // Sun's ecliptic longitude
  const sunLon = (L0 + C) * DEG;
  
  // Obliquity of ecliptic
  const eps = (23.439291 - 0.0130042 * T) * DEG;
  
  // RA / Dec
  const ra = Math.atan2(Math.cos(eps) * Math.sin(sunLon), Math.cos(sunLon));
  const dec = Math.asin(Math.sin(eps) * Math.sin(sunLon));
  
  return {
    ra: ((ra * RAD / 15) % 24 + 24) % 24,
    dec: dec * RAD,
  };
}

/**
 * Moon position (very approximate, for visual rendering only)
 */
export function moonPosition(date: Date): { ra: number; dec: number } {
  const JD = date.getTime() / 86400000 + 2440587.5;
  const T = (JD - 2451545.0) / 36525;
  
  const L = (218.3165 + 481267.8813 * T) % 360;
  const M = (134.9634 + 477198.8676 * T) % 360;
  const F = (93.2721 + 483202.0175 * T) % 360;
  
  const lon = L + 6.289 * Math.sin(M * DEG);
  const lat = 5.128 * Math.sin(F * DEG);
  const eps = (23.439291 - 0.0130042 * T) * DEG;
  
  const lonRad = lon * DEG;
  const latRad = lat * DEG;
  
  const ra = Math.atan2(
    Math.sin(lonRad) * Math.cos(eps) - Math.tan(latRad) * Math.sin(eps),
    Math.cos(lonRad)
  );
  const dec = Math.asin(
    Math.sin(latRad) * Math.cos(eps)
    + Math.cos(latRad) * Math.sin(eps) * Math.sin(lonRad)
  );
  
  return {
    ra: ((ra * RAD / 15) % 24 + 24) % 24,
    dec: dec * RAD,
  };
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
  
  let r: number, g: number, b: number;
  
  // Planckian locus approximation to CIE 1931 xy
  // Based on Hernandez-Andres et al. (1999) simplified
  if (T >= 1667 && T <= 4000) {
    r = 1.0;
    g = Math.max(0, -0.5 + 0.000457 * T - 3.4e-8 * T * T);
    b = Math.max(0, -0.8 + 0.00035 * T - 2.6e-8 * T * T);
  } else if (T > 4000 && T <= 7500) {
    r = Math.max(0, 1.5 - 0.00008 * T);
    g = Math.max(0, 0.4 + 0.00008 * T - 8e-9 * T * T);
    b = Math.max(0, -0.1 + 0.00015 * T - 8e-9 * T * T);
  } else if (T > 7500 && T <= 40000) {
    r = Math.max(0, 0.8 - 0.000015 * T);
    g = Math.max(0, 0.85 - 0.000008 * T);
    b = 1.0;
  } else {
    r = 1; g = 1; b = 1;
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
