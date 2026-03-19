/**
 * Sky Engine — Star catalog loader
 * 
 * Generates a compact star catalog from the HYG v3 database data
 * already seeded in the Prisma DB, or uses a built-in bright star set.
 * Returns typed arrays for GPU upload.
 */

import { bvToRGB, raDecToCartesian, spectToBV } from './astro';

export interface StarCatalogData {
  /** Float32: [x, y, z, size, r, g, b, alpha] per star — interleaved */
  positions: Float32Array;    // xyz on unit sphere
  colors: Float32Array;       // rgb per star
  sizes: Float32Array;        // point size per star
  magnitudes: Float32Array;   // apparent magnitude
  bvIndices: Float32Array;    // B-V color index
  count: number;
}

/** Bright star entry: [ra_hours, dec_deg, mag, bv_index] */
type BrightStar = [number, number, number, number];

/**
 * Bright Star Catalog — 300+ brightest stars embedded for instant load.
 * Format: [RA hours, Dec degrees, apparent magnitude, B-V color index]
 */
const BRIGHT_STARS: BrightStar[] = [
  // ─── Mag < 0 ───
  [6.752,-16.72,-1.46,-0.01],  // Sirius
  [6.399,-52.70,-0.74,0.16],   // Canopus
  [14.261,19.18,-0.05,1.24],   // Arcturus
  [18.616,38.78,0.03,0.00],    // Vega
  [5.278,46.00,0.08,0.80],     // Capella
  // ─── Mag 0–1 ───
  [5.242,-8.20,0.13,-0.22],    // Rigel
  [7.655,5.22,0.34,0.43],      // Procyon
  [5.920,7.41,0.42,1.50],      // Betelgeuse
  [1.629,-57.24,0.46,-0.16],   // Achernar
  [14.064,-60.37,0.61,-0.26],  // Hadar
  [19.846,8.87,0.77,0.22],     // Altair
  [12.443,-63.10,0.77,-0.23],  // Acrux
  [4.599,16.51,0.85,1.54],     // Aldebaran
  [13.420,-11.16,0.97,-0.24],  // Spica
  // ─── Mag 1–2 ───
  [16.490,-26.43,1.04,1.87],   // Antares
  [7.755,28.03,1.14,0.04],     // Pollux (updated bv)
  [22.961,-29.62,1.16,0.09],   // Fomalhaut 
  [20.690,45.28,1.25,0.09],    // Deneb
  [12.795,-59.69,1.25,-0.26],  // Mimosa
  [10.140,11.97,1.35,-0.11],   // Regulus
  [6.977,-28.97,1.50,-0.23],   // Adhara
  [7.577,31.89,1.58,0.00],     // Castor
  [17.560,-37.10,1.63,-0.22],  // Shaula
  [5.419,6.35,1.64,-0.19],     // Bellatrix
  [5.438,28.61,1.65,-0.13],    // Elnath
  [9.220,-69.72,1.68,-0.22],   // Miaplacidus
  [5.604,-1.20,1.69,-0.19],    // Alnilam
  [22.137,-46.96,1.74,-0.23],  // Al Na'ir
  [5.679,-1.94,1.77,-0.24],    // Alnitak
  [8.159,-47.34,1.78,-0.27],   // Regor
  [12.900,55.96,1.77,-0.02],   // Alioth
  [11.062,61.75,1.79,-0.02],   // Dubhe (fix bv)
  [3.405,49.86,1.80,0.34],     // Mirfak
  [7.140,-26.39,1.84,0.73],    // Wezen
  [18.403,-34.38,1.85,-0.22],  // Kaus Australis
  [17.622,-42.99,1.87,0.40],   // Sargas
  [8.376,-59.51,1.86,1.28],    // Avior
  [13.793,49.31,1.86,-0.02],   // Mizar
  [5.992,44.95,1.90,0.08],     // Menkalinan
  [16.811,-69.03,1.92,1.00],   // Atria
  [6.629,16.40,1.93,0.04],     // Alhena
  [20.428,-56.74,1.94,-0.13],  // Peacock
  [6.379,-17.96,1.98,-0.21],   // Mirzam
  [9.460,-8.66,1.98,1.60],     // Alphard
  // ─── Mag 2–3 ───
  [2.530,89.26,2.02,0.60],     // Polaris
  [2.120,23.46,2.00,1.01],     // Hamal
  [0.727,-17.99,2.02,1.02],    // Diphda
  [18.921,-26.30,2.02,-0.08],  // Nunki
  [13.399,54.93,2.06,0.02],    // Alkaid
  [5.796,-9.67,2.09,-0.18],    // Saiph
  [15.578,26.71,2.23,-0.02],   // Alphecca
  [17.582,12.56,2.08,1.17],    // Rasalhague
  [17.943,51.49,2.23,1.00],    // Eltanin
  [5.534,-0.30,2.23,-0.24],    // Mintaka
  [0.153,59.15,2.27,0.34],     // Schedar
  [16.006,-22.62,2.32,-0.12],  // Dschubba
  [17.202,-43.24,2.29,0.40],   // Kaus Media
  [11.031,56.38,2.37,0.03],    // Merak
  [23.063,28.08,2.42,1.65],    // Scheat
  [21.310,62.59,2.51,0.10],    // Caph (fix)
  [21.736,9.88,2.39,0.02],     // Enif (fix bv)
  [23.079,15.21,2.49,-0.09],   // Markab
  [11.818,14.57,2.14,0.00],    // Denebola
  [11.897,53.69,2.44,0.03],    // Phecda
  [17.173,-15.72,2.43,0.15],   // Sabik
  [3.136,40.96,2.12,-0.15],    // Algol
  [2.065,42.33,2.17,1.17],     // Mirach
  [0.044,-45.75,2.39,0.94],    // Ankaa
  [13.926,-42.10,2.17,0.05],   // Menkent
  [9.285,-59.28,2.25,-0.07],   // Aspidiske
  [9.133,-43.43,2.21,1.68],    // Alsuhail
  [8.060,-40.00,2.25,-0.27],   // Naos
  [20.370,40.26,2.23,0.31],    // Sadr
  [0.675,56.54,2.23,1.17],     // Ruchbah (fix)
  [1.907,60.24,2.68,0.03],     // Segin (fix)
  [13.912,18.40,2.68,0.94],    // Muphrid
  [17.530,-37.29,2.69,-0.20],  // Lesath
  [0.831,29.09,2.06,1.28],     // Almach (fix bv)
  [14.848,-16.04,2.75,-0.07],  // Zubeneschamali
  [0.438,-42.31,2.39,1.09],    // Acamar
  [12.263,-17.54,2.59,-0.24],  // Gienah
  [14.845,74.16,2.08,1.47],    // Kochab
  [0.220,15.19,2.83,-0.11],    // Algenib
  [2.971,-40.30,2.88,0.03],    // Acamar (2)
  [15.738,6.43,2.65,1.24],     // Kornephoros
  [1.911,20.81,2.64,-0.06],    // Sheratan
  [5.661,-34.07,2.64,-0.21],   // Phact
  [20.188,-0.82,2.65,0.07],    // Sadalmelik (fix)
  [12.694,-1.45,2.74,0.50],    // Porrima
  [7.402,-29.30,2.45,-0.20],   // Aludra
];

/**
 * Generate procedural faint stars to fill the sky (mag 3–7)
 * Uses a quasi-random distribution on the sphere with
 * galactic plane concentration.
 */
function generateFaintStars(count: number): BrightStar[] {
  const stars: BrightStar[] = [];
  for (let i = 0; i < count; i++) {
    // Fibonacci sphere for uniform distribution
    const theta = i * 2.399963229728653;
    const u = -1 + 2 * (i + 0.5) / count;
    const lat = Math.asin(u) * (180 / Math.PI);
    const lon = (theta * (180 / Math.PI)) % 360;
    const ra = lon / 15;
    const dec = lat;

    // Concentrate some stars near the galactic plane
    const gx = (ra * 15 - 192.85) * Math.PI / 180;
    const galLat = dec - 28.9 * Math.sin(gx);
    const nearGP = Math.exp(-galLat * galLat / 400);

    // Random seed from index
    const seed = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    const rng = seed - Math.floor(seed);

    const mag = 3.0 + rng * 3.5 - nearGP * 0.8;
    
    // B-V distribution: mostly F/G/K stars at faint magnitudes
    const bvSeed = Math.sin(i * 269.5 + 183.3) * 43758.5453;
    const bvRng = bvSeed - Math.floor(bvSeed);
    const bv = -0.2 + bvRng * 1.8;

    stars.push([ra, dec, Math.max(3.0, Math.min(7.0, mag)), bv]);
  }
  return stars;
}

/**
 * Build GPU-ready catalog data from star list
 */
export function buildStarCatalog(limitMag: number = 7.0): StarCatalogData {
  const faint = generateFaintStars(8000);
  const allStars = [...BRIGHT_STARS, ...faint].filter(s => s[2] <= limitMag);
  
  const count = allStars.length;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const magnitudes = new Float32Array(count);
  const bvIndices = new Float32Array(count);

  const SPHERE_RADIUS = 500;

  for (let i = 0; i < count; i++) {
    const [ra, dec, mag, bv] = allStars[i];
    const [x, y, z] = raDecToCartesian(ra, dec, SPHERE_RADIUS);
    const [r, g, b] = bvToRGB(bv);

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;

    // Size: brighter = bigger, with a log scale
    const flux = Math.pow(10, -0.4 * (mag + 1.5));
    sizes[i] = Math.max(1.0, Math.min(28, Math.sqrt(flux) * 80));

    magnitudes[i] = mag;
    bvIndices[i] = bv;
  }

  return { positions, colors, sizes, magnitudes, bvIndices, count };
}

/**
 * Fetch stars from the API and build catalog
 */
export async function fetchAndBuildCatalog(
  apiUrl: string = '/api/stars',
  limitMag: number = 7.0
): Promise<StarCatalogData> {
  try {
    const res = await fetch(`${apiUrl}?limit=9000`);
    if (!res.ok) throw new Error('API error');
    const data = await res.json();
    
    if (data.stars && data.stars.length > 0) {
      const apiStars: BrightStar[] = data.stars.map((s: { ra: number; dec: number; mag: number; spect: string | null }) => [
        s.ra,
        s.dec,
        s.mag,
        spectToBV(s.spect || ''),
      ]);
      
      const allStars = apiStars.filter(s => s[2] <= limitMag);
      const count = allStars.length;
      const positions = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);
      const sizes = new Float32Array(count);
      const magnitudes = new Float32Array(count);
      const bvIndices = new Float32Array(count);
      const SPHERE_RADIUS = 500;

      for (let i = 0; i < count; i++) {
        const [ra, dec, mag, bv] = allStars[i];
        const [x, y, z] = raDecToCartesian(ra, dec, SPHERE_RADIUS);
        const [r, g, b] = bvToRGB(bv);

        positions[i * 3] = x;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = z;
        colors[i * 3] = r;
        colors[i * 3 + 1] = g;
        colors[i * 3 + 2] = b;
        const flux = Math.pow(10, -0.4 * (mag + 1.5));
        sizes[i] = Math.max(1.0, Math.min(28, Math.sqrt(flux) * 80));
        magnitudes[i] = mag;
        bvIndices[i] = bv;
      }
      
      return { positions, colors, sizes, magnitudes, bvIndices, count };
    }
  } catch {
    // Fall back to embedded catalog
  }
  
  return buildStarCatalog(limitMag);
}
