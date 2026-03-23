/**
 * Sky Engine — Stellarium-quality Constellation Art
 *
 * Each constellation figure is anchored to real star positions via reference
 * points that map star RA/Dec to UV coordinates on the art texture.
 * This ensures the artwork perfectly overlays the actual stars.
 *
 * Technique (matches Stellarium):
 *  1. Each constellation defines 3–6 anchor stars: { ra, dec, u, v }
 *  2. The anchor stars are projected onto the celestial sphere (3D positions)
 *  3. A mesh is built from those anchors using triangulation
 *  4. UV coordinates place the correct part of the art texture on each triangle
 *  5. The figure art is drawn procedurally on Canvas2D and mapped as texture
 *  6. Opacity fades with FOV (visible at mid-range, fades when zoomed deep)
 */

import * as THREE from 'three';
import { raDecToCartesian } from './astro';

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

/** A reference star that anchors the art to the sky */
export interface AnchorStar {
  /** Right Ascension in hours */
  ra: number;
  /** Declination in degrees */
  dec: number;
  /** U coordinate on the art texture [0–1] */
  u: number;
  /** V coordinate on the art texture [0–1] */
  v: number;
  /** Optional star name for debugging */
  name?: string;
}

/** Triangle index triplet referencing anchor stars */
type Tri = [number, number, number];

export interface ConstellationArtDef {
  name: string;
  /** Anchor stars that pin the art to real star positions */
  anchors: AnchorStar[];
  /** Triangulation indices — which anchors form each triangle */
  triangles: Tri[];
  /** Polyline paths for figure outlines in [0–1] normalised UV coords */
  outlines: [number, number][][];
  /** Closed filled regions */
  fills?: [number, number][][];
  /** Accent dots (eyes, joints): [u, v, radius] */
  dots?: [number, number, number][];
  /** Primary color tint [r, g, b] 0-255 */
  tint?: [number, number, number];
}

// ═══════════════════════════════════════════════════════════════
// CONSTELLATION FIGURE DATA — 15 Constellations with anchor stars
// ═══════════════════════════════════════════════════════════════
//
// Anchor stars use REAL coordinates from the bright star catalog.
// UV coordinates place each star at the correct position on the art texture.
// Triangles cover the full figure area.

export const CONSTELLATION_ART: ConstellationArtDef[] = [

  // ────────────────────────────────────────
  // ORION — The Hunter
  // ────────────────────────────────────────
  {
    name: 'Orion',
    anchors: [
      { ra: 5.920, dec:  7.41, u: 0.50, v: 0.15, name: 'Betelgeuse' },   // 0
      { ra: 5.242, dec: -8.20, u: 0.30, v: 0.88, name: 'Rigel' },        // 1
      { ra: 5.419, dec:  6.35, u: 0.65, v: 0.20, name: 'Bellatrix' },    // 2
      { ra: 5.796, dec: -9.67, u: 0.72, v: 0.90, name: 'Saiph' },        // 3
      { ra: 5.604, dec: -1.20, u: 0.50, v: 0.50, name: 'Alnilam' },      // 4
      { ra: 5.534, dec: -0.30, u: 0.55, v: 0.48, name: 'Mintaka' },      // 5
    ],
    triangles: [[0, 2, 4], [0, 4, 1], [2, 5, 3], [2, 4, 5], [4, 1, 3], [2, 3, 5]],
    tint: [180, 160, 120],
    outlines: [
      [[0.50, 0.07], [0.53, 0.08], [0.55, 0.10], [0.54, 0.13], [0.50, 0.14], [0.46, 0.13], [0.45, 0.10], [0.47, 0.08], [0.50, 0.07]],
      [[0.42, 0.18], [0.38, 0.30], [0.36, 0.42], [0.40, 0.52]],
      [[0.58, 0.18], [0.62, 0.30], [0.64, 0.42], [0.60, 0.52]],
      [[0.42, 0.48], [0.58, 0.52]],
      [[0.42, 0.18], [0.32, 0.14], [0.24, 0.08], [0.18, 0.03]],
      [[0.58, 0.18], [0.70, 0.16], [0.78, 0.22], [0.82, 0.30]],
      [[0.40, 0.52], [0.36, 0.64], [0.32, 0.76], [0.30, 0.88]],
      [[0.60, 0.52], [0.64, 0.64], [0.68, 0.76], [0.72, 0.90]],
      [[0.82, 0.30], [0.85, 0.38], [0.84, 0.46], [0.80, 0.52]],
    ],
    fills: [
      [[0.42, 0.18], [0.58, 0.18], [0.64, 0.42], [0.60, 0.52], [0.40, 0.52], [0.36, 0.42]],
    ],
    dots: [[0.50, 0.10, 0.012]],
  },

  // ────────────────────────────────────────
  // URSA MAJOR — The Great Bear
  // ────────────────────────────────────────
  {
    name: 'Ursa Major',
    anchors: [
      { ra: 11.062, dec: 61.75, u: 0.22, v: 0.28, name: 'Dubhe' },
      { ra: 11.031, dec: 56.38, u: 0.24, v: 0.48, name: 'Merak' },
      { ra: 11.897, dec: 53.69, u: 0.38, v: 0.54, name: 'Phecda' },
      { ra: 12.257, dec: 57.03, u: 0.42, v: 0.38, name: 'Megrez' },
      { ra: 12.900, dec: 55.96, u: 0.56, v: 0.34, name: 'Alioth' },
      { ra: 13.399, dec: 54.93, u: 0.68, v: 0.30, name: 'Mizar' },
      { ra: 13.793, dec: 49.31, u: 0.82, v: 0.26, name: 'Alkaid' },
    ],
    triangles: [[0, 1, 3], [1, 2, 3], [3, 4, 0], [3, 2, 4], [4, 5, 3], [5, 6, 4]],
    tint: [140, 130, 100],
    outlines: [
      [[0.18, 0.32], [0.22, 0.22], [0.34, 0.16], [0.48, 0.18], [0.56, 0.26], [0.58, 0.38], [0.52, 0.50], [0.40, 0.58], [0.26, 0.56], [0.18, 0.44], [0.18, 0.32]],
      [[0.18, 0.32], [0.12, 0.26], [0.08, 0.24], [0.06, 0.28], [0.08, 0.34], [0.14, 0.36]],
      [[0.06, 0.28], [0.03, 0.30]],
      [[0.10, 0.24], [0.08, 0.20], [0.12, 0.22]],
      [[0.58, 0.38], [0.65, 0.34], [0.72, 0.30], [0.78, 0.26], [0.84, 0.24]],
      [[0.26, 0.56], [0.24, 0.68], [0.22, 0.78]],
      [[0.34, 0.58], [0.32, 0.68], [0.30, 0.78]],
      [[0.44, 0.56], [0.42, 0.68], [0.40, 0.78]],
      [[0.52, 0.52], [0.54, 0.64], [0.56, 0.76]],
    ],
    fills: [
      [[0.18, 0.32], [0.22, 0.22], [0.34, 0.16], [0.48, 0.18], [0.56, 0.26], [0.58, 0.38], [0.52, 0.50], [0.40, 0.58], [0.26, 0.56], [0.18, 0.44]],
    ],
    dots: [[0.06, 0.28, 0.010]],
  },

  // ────────────────────────────────────────
  // SCORPIUS — The Scorpion
  // ────────────────────────────────────────
  {
    name: 'Scorpius',
    anchors: [
      { ra: 16.490, dec: -26.43, u: 0.50, v: 0.18, name: 'Antares' },
      { ra: 16.006, dec: -22.62, u: 0.40, v: 0.12, name: 'Dschubba' },
      { ra: 17.560, dec: -37.10, u: 0.58, v: 0.65, name: 'Shaula' },
      { ra: 17.622, dec: -42.99, u: 0.62, v: 0.78, name: 'Sargas' },
      { ra: 17.202, dec: -43.24, u: 0.55, v: 0.55, name: 'Kaus Media' },
    ],
    triangles: [[0, 1, 4], [0, 4, 2], [2, 4, 3], [1, 0, 2]],
    tint: [200, 100, 80],
    outlines: [
      [[0.30, 0.06], [0.36, 0.08], [0.42, 0.10], [0.50, 0.12]],
      [[0.50, 0.12], [0.52, 0.20], [0.50, 0.30], [0.48, 0.40], [0.50, 0.50], [0.55, 0.60], [0.58, 0.68]],
      [[0.58, 0.68], [0.64, 0.76], [0.68, 0.80], [0.66, 0.74]],
      [[0.30, 0.06], [0.22, 0.02], [0.18, 0.06]],
      [[0.22, 0.02], [0.16, 0.00]],
      [[0.50, 0.12], [0.60, 0.06], [0.68, 0.02], [0.72, 0.06]],
      [[0.48, 0.24], [0.38, 0.28]], [[0.50, 0.34], [0.40, 0.38]],
      [[0.48, 0.44], [0.38, 0.48]], [[0.52, 0.54], [0.60, 0.50]],
    ],
    dots: [[0.50, 0.18, 0.014]],
  },

  // ────────────────────────────────────────
  // LEO — The Lion
  // ────────────────────────────────────────
  {
    name: 'Leo',
    anchors: [
      { ra: 10.140, dec: 11.97, u: 0.28, v: 0.30, name: 'Regulus' },
      { ra: 11.818, dec: 14.57, u: 0.78, v: 0.34, name: 'Denebola' },
      { ra: 10.333, dec: 19.84, u: 0.34, v: 0.14, name: 'Algieba' },
      { ra: 11.237, dec: 20.52, u: 0.58, v: 0.16, name: 'Zosma' },
      { ra: 11.817, dec: 15.43, u: 0.76, v: 0.32, name: 'Chertan' },
    ],
    triangles: [[0, 2, 3], [0, 3, 4], [0, 4, 1], [3, 4, 1]],
    tint: [200, 170, 90],
    outlines: [
      [[0.18, 0.22], [0.22, 0.14], [0.30, 0.08], [0.40, 0.10], [0.46, 0.16], [0.44, 0.26], [0.38, 0.30], [0.28, 0.30], [0.22, 0.26], [0.18, 0.22]],
      [[0.26, 0.18], [0.30, 0.16], [0.36, 0.16], [0.38, 0.20], [0.36, 0.24], [0.30, 0.24], [0.26, 0.22]],
      [[0.44, 0.26], [0.54, 0.22], [0.64, 0.22], [0.74, 0.28], [0.80, 0.34]],
      [[0.38, 0.30], [0.48, 0.36], [0.60, 0.38], [0.70, 0.36], [0.80, 0.34]],
      [[0.80, 0.34], [0.86, 0.28], [0.90, 0.22], [0.88, 0.18]],
      [[0.28, 0.30], [0.24, 0.48], [0.22, 0.62], [0.20, 0.72]],
      [[0.38, 0.34], [0.36, 0.48], [0.34, 0.62], [0.33, 0.72]],
      [[0.64, 0.38], [0.62, 0.52], [0.60, 0.66], [0.59, 0.76]],
      [[0.72, 0.36], [0.74, 0.50], [0.76, 0.64], [0.76, 0.74]],
    ],
    fills: [
      [[0.18, 0.22], [0.22, 0.14], [0.30, 0.08], [0.40, 0.10], [0.46, 0.16], [0.44, 0.26], [0.38, 0.30], [0.28, 0.30], [0.22, 0.26]],
    ],
    dots: [[0.30, 0.18, 0.008], [0.36, 0.18, 0.008]],
  },

  // ────────────────────────────────────────
  // CASSIOPEIA — The Queen
  // ────────────────────────────────────────
  {
    name: 'Cassiopeia',
    anchors: [
      { ra: 0.153, dec: 59.15, u: 0.15, v: 0.42, name: 'Schedar' },
      { ra: 0.675, dec: 56.54, u: 0.32, v: 0.30, name: 'Caph' },
      { ra: 0.945, dec: 60.72, u: 0.50, v: 0.50, name: 'Tsih' },
      { ra: 1.430, dec: 60.24, u: 0.68, v: 0.40, name: 'Ruchbah' },
      { ra: 1.907, dec: 63.67, u: 0.85, v: 0.55, name: 'Segin' },
    ],
    triangles: [[0, 1, 2], [1, 2, 3], [2, 3, 4]],
    tint: [170, 150, 200],
    outlines: [
      [[0.48, 0.18], [0.52, 0.16], [0.55, 0.18], [0.54, 0.22], [0.50, 0.24], [0.47, 0.21], [0.48, 0.18]],
      [[0.47, 0.18], [0.45, 0.12], [0.48, 0.10], [0.50, 0.14], [0.52, 0.10], [0.55, 0.12], [0.55, 0.18]],
      [[0.47, 0.24], [0.42, 0.34], [0.40, 0.44]],
      [[0.54, 0.24], [0.58, 0.34], [0.60, 0.44]],
      [[0.30, 0.46], [0.70, 0.46]],
      [[0.70, 0.46], [0.75, 0.36], [0.78, 0.28]],
      [[0.42, 0.34], [0.34, 0.30], [0.28, 0.34]],
      [[0.58, 0.34], [0.64, 0.38]],
      [[0.42, 0.46], [0.38, 0.60], [0.36, 0.72]],
      [[0.58, 0.46], [0.55, 0.60], [0.54, 0.72]],
    ],
    dots: [[0.50, 0.20, 0.008]],
  },

  // ────────────────────────────────────────
  // CYGNUS — The Swan
  // ────────────────────────────────────────
  {
    name: 'Cygnus',
    anchors: [
      { ra: 20.690, dec: 45.28, u: 0.50, v: 0.70, name: 'Deneb' },
      { ra: 19.512, dec: 27.96, u: 0.50, v: 0.12, name: 'Albireo' },
      { ra: 20.370, dec: 40.26, u: 0.50, v: 0.50, name: 'Sadr' },
      { ra: 20.770, dec: 33.97, u: 0.18, v: 0.32, name: 'Gienah Cyg' },
      { ra: 19.749, dec: 45.13, u: 0.82, v: 0.32, name: 'Delta Cyg' },
    ],
    triangles: [[0, 2, 3], [0, 2, 4], [2, 1, 3], [2, 1, 4]],
    tint: [180, 200, 220],
    outlines: [
      [[0.50, 0.12], [0.50, 0.22], [0.50, 0.32], [0.50, 0.42]],
      [[0.50, 0.12], [0.48, 0.06], [0.46, 0.08]],
      [[0.50, 0.42], [0.50, 0.55], [0.50, 0.65], [0.50, 0.72]],
      [[0.50, 0.42], [0.40, 0.38], [0.30, 0.34], [0.20, 0.32], [0.12, 0.30]],
      [[0.12, 0.30], [0.10, 0.34]],
      [[0.50, 0.42], [0.60, 0.38], [0.70, 0.34], [0.80, 0.32], [0.88, 0.30]],
      [[0.88, 0.30], [0.90, 0.34]],
      [[0.30, 0.34], [0.28, 0.40]], [[0.20, 0.32], [0.18, 0.38]],
      [[0.70, 0.34], [0.72, 0.40]], [[0.80, 0.32], [0.82, 0.38]],
      [[0.50, 0.72], [0.46, 0.80], [0.44, 0.88]],
      [[0.50, 0.72], [0.50, 0.82], [0.50, 0.90]],
      [[0.50, 0.72], [0.54, 0.80], [0.56, 0.88]],
    ],
    dots: [[0.48, 0.08, 0.008]],
  },

  // ────────────────────────────────────────
  // TAURUS — The Bull
  // ────────────────────────────────────────
  {
    name: 'Taurus',
    anchors: [
      { ra: 4.599, dec: 16.51, u: 0.48, v: 0.34, name: 'Aldebaran' },
      { ra: 5.438, dec: 28.61, u: 0.28, v: 0.10, name: 'Elnath' },
      { ra: 5.627, dec: 21.14, u: 0.72, v: 0.14, name: 'Zeta Tau' },
      { ra: 3.791, dec: 24.11, u: 0.36, v: 0.36, name: 'Pleiades' },
      { ra: 4.477, dec: 15.87, u: 0.52, v: 0.38, name: 'Theta Tau' },
    ],
    triangles: [[0, 1, 2], [0, 3, 1], [0, 4, 2], [0, 3, 4]],
    tint: [200, 150, 100],
    outlines: [
      [[0.35, 0.28], [0.40, 0.22], [0.50, 0.20], [0.60, 0.22], [0.65, 0.28], [0.62, 0.38], [0.55, 0.42], [0.45, 0.42], [0.38, 0.38], [0.35, 0.28]],
      [[0.38, 0.24], [0.32, 0.16], [0.28, 0.10]],
      [[0.62, 0.24], [0.68, 0.16], [0.72, 0.10]],
      [[0.46, 0.38], [0.50, 0.40], [0.54, 0.38]],
      [[0.45, 0.42], [0.40, 0.52], [0.38, 0.64], [0.40, 0.74]],
      [[0.55, 0.42], [0.60, 0.52], [0.62, 0.64], [0.60, 0.74]],
      [[0.40, 0.74], [0.36, 0.84], [0.34, 0.92]],
      [[0.60, 0.74], [0.64, 0.84], [0.66, 0.92]],
    ],
    fills: [
      [[0.35, 0.28], [0.40, 0.22], [0.50, 0.20], [0.60, 0.22], [0.65, 0.28], [0.62, 0.38], [0.55, 0.42], [0.45, 0.42], [0.38, 0.38]],
    ],
    dots: [[0.44, 0.30, 0.010], [0.56, 0.30, 0.010]],
  },

  // ────────────────────────────────────────
  // GEMINI — The Twins
  // ────────────────────────────────────────
  {
    name: 'Gemini',
    anchors: [
      { ra: 7.577, dec: 31.89, u: 0.35, v: 0.10, name: 'Castor' },
      { ra: 7.755, dec: 28.03, u: 0.65, v: 0.10, name: 'Pollux' },
      { ra: 6.629, dec: 16.40, u: 0.35, v: 0.80, name: 'Alhena' },
      { ra: 6.383, dec: 22.51, u: 0.65, v: 0.80, name: 'Tejat' },
      { ra: 7.185, dec: 21.98, u: 0.50, v: 0.45, name: 'Wasat' },
    ],
    triangles: [[0, 1, 4], [0, 4, 2], [1, 4, 3], [2, 4, 3]],
    tint: [170, 180, 200],
    outlines: [
      [[0.30, 0.08], [0.33, 0.05], [0.38, 0.08], [0.37, 0.12], [0.33, 0.14], [0.30, 0.11], [0.30, 0.08]],
      [[0.62, 0.08], [0.65, 0.05], [0.70, 0.08], [0.69, 0.12], [0.65, 0.14], [0.62, 0.11], [0.62, 0.08]],
      [[0.33, 0.14], [0.30, 0.26], [0.28, 0.38], [0.30, 0.48]],
      [[0.37, 0.14], [0.40, 0.26], [0.42, 0.38], [0.40, 0.48]],
      [[0.65, 0.14], [0.62, 0.26], [0.60, 0.38], [0.62, 0.48]],
      [[0.69, 0.14], [0.72, 0.26], [0.74, 0.38], [0.72, 0.48]],
      [[0.40, 0.30], [0.50, 0.28], [0.60, 0.30]],
      [[0.30, 0.26], [0.22, 0.22], [0.18, 0.28]],
      [[0.72, 0.26], [0.80, 0.22], [0.84, 0.28]],
      [[0.30, 0.48], [0.28, 0.62], [0.26, 0.78]],
      [[0.40, 0.48], [0.38, 0.62], [0.36, 0.78]],
      [[0.62, 0.48], [0.60, 0.62], [0.58, 0.78]],
      [[0.72, 0.48], [0.74, 0.62], [0.76, 0.78]],
    ],
    dots: [[0.34, 0.09, 0.006], [0.66, 0.09, 0.006]],
  },

  // ────────────────────────────────────────
  // AQUILA — The Eagle
  // ────────────────────────────────────────
  {
    name: 'Aquila',
    anchors: [
      { ra: 19.846, dec:  8.87, u: 0.50, v: 0.30, name: 'Altair' },
      { ra: 19.090, dec: 13.86, u: 0.70, v: 0.18, name: 'Tarazed' },
      { ra: 20.188, dec: -0.82, u: 0.50, v: 0.72, name: 'Al Thalimain' },
      { ra: 19.425, dec:  3.11, u: 0.30, v: 0.52, name: 'Theta Aql' },
      { ra: 20.625, dec:  1.01, u: 0.80, v: 0.52, name: 'Delta Aql' },
    ],
    triangles: [[0, 1, 3], [0, 1, 4], [0, 3, 2], [0, 4, 2]],
    tint: [180, 160, 120],
    outlines: [
      [[0.48, 0.10], [0.50, 0.06], [0.52, 0.10], [0.50, 0.14], [0.48, 0.10]],
      [[0.50, 0.06], [0.50, 0.02]],
      [[0.50, 0.14], [0.50, 0.22], [0.50, 0.30]],
      [[0.50, 0.30], [0.46, 0.42], [0.44, 0.54], [0.46, 0.64], [0.50, 0.70]],
      [[0.50, 0.30], [0.54, 0.42], [0.56, 0.54], [0.54, 0.64], [0.50, 0.70]],
      [[0.46, 0.30], [0.36, 0.24], [0.24, 0.20], [0.14, 0.18], [0.08, 0.20]],
      [[0.54, 0.30], [0.64, 0.24], [0.76, 0.20], [0.86, 0.18], [0.92, 0.20]],
      [[0.24, 0.20], [0.22, 0.26]], [[0.14, 0.18], [0.12, 0.24]],
      [[0.76, 0.20], [0.78, 0.26]], [[0.86, 0.18], [0.88, 0.24]],
      [[0.50, 0.70], [0.46, 0.80], [0.44, 0.88]],
      [[0.50, 0.70], [0.50, 0.82], [0.50, 0.90]],
      [[0.50, 0.70], [0.54, 0.80], [0.56, 0.88]],
    ],
    dots: [[0.50, 0.08, 0.008]],
  },

  // ────────────────────────────────────────
  // PEGASUS — The Winged Horse
  // ────────────────────────────────────────
  {
    name: 'Pegasus',
    anchors: [
      { ra: 23.079, dec: 15.21, u: 0.20, v: 0.40, name: 'Markab' },
      { ra: 23.063, dec: 28.08, u: 0.20, v: 0.20, name: 'Scheat' },
      { ra: 0.220, dec: 15.19, u: 0.80, v: 0.40, name: 'Algenib' },
      { ra: 0.139, dec: 29.09, u: 0.80, v: 0.20, name: 'Alpheratz' },
      { ra: 21.736, dec:  9.88, u: 0.10, v: 0.60, name: 'Enif' },
    ],
    triangles: [[0, 1, 2], [1, 2, 3], [0, 4, 1], [0, 4, 2]],
    tint: [160, 170, 200],
    outlines: [
      [[0.10, 0.56], [0.08, 0.50], [0.06, 0.46]],
      [[0.10, 0.56], [0.16, 0.50], [0.22, 0.44]],
      [[0.22, 0.38], [0.40, 0.36], [0.60, 0.36], [0.78, 0.38]],
      [[0.22, 0.22], [0.40, 0.20], [0.60, 0.20], [0.78, 0.22]],
      [[0.22, 0.22], [0.22, 0.38]],
      [[0.78, 0.22], [0.78, 0.38]],
      [[0.40, 0.20], [0.38, 0.12], [0.36, 0.06]],
      [[0.60, 0.20], [0.62, 0.12], [0.64, 0.06]],
      [[0.38, 0.12], [0.50, 0.08], [0.62, 0.12]],
      [[0.24, 0.38], [0.22, 0.54], [0.20, 0.68], [0.18, 0.78]],
      [[0.34, 0.38], [0.32, 0.54], [0.30, 0.68], [0.28, 0.78]],
      [[0.66, 0.38], [0.68, 0.54], [0.70, 0.68], [0.72, 0.78]],
      [[0.76, 0.38], [0.78, 0.54], [0.80, 0.68], [0.82, 0.78]],
    ],
    dots: [[0.06, 0.46, 0.008]],
  },

  // ────────────────────────────────────────
  // SAGITTARIUS — The Archer
  // ────────────────────────────────────────
  {
    name: 'Sagittarius',
    anchors: [
      { ra: 18.403, dec: -34.38, u: 0.40, v: 0.22, name: 'Kaus Australis' },
      { ra: 18.921, dec: -26.30, u: 0.65, v: 0.14, name: 'Nunki' },
      { ra: 17.202, dec: -43.24, u: 0.32, v: 0.60, name: 'Kaus Media' },
      { ra: 19.043, dec: -29.88, u: 0.58, v: 0.30, name: 'Ascella' },
      { ra: 18.350, dec: -29.83, u: 0.45, v: 0.38, name: 'Kaus Borealis' },
    ],
    triangles: [[0, 1, 4], [0, 4, 2], [1, 3, 4], [2, 3, 4]],
    tint: [180, 140, 100],
    outlines: [
      [[0.58, 0.06], [0.60, 0.04], [0.63, 0.06], [0.62, 0.10], [0.59, 0.10], [0.58, 0.06]],
      [[0.59, 0.10], [0.56, 0.18], [0.54, 0.28]],
      [[0.62, 0.10], [0.66, 0.18], [0.64, 0.28]],
      [[0.56, 0.18], [0.48, 0.14], [0.40, 0.10]],
      [[0.66, 0.18], [0.72, 0.12], [0.78, 0.08]],
      [[0.40, 0.10], [0.38, 0.18], [0.40, 0.28]],
      [[0.40, 0.10], [0.78, 0.08], [0.86, 0.06]],
      [[0.54, 0.28], [0.50, 0.38], [0.44, 0.48], [0.38, 0.52], [0.30, 0.56]],
      [[0.64, 0.28], [0.62, 0.38]],
      [[0.38, 0.52], [0.36, 0.66], [0.34, 0.78]],
      [[0.44, 0.48], [0.42, 0.62], [0.40, 0.76]],
      [[0.54, 0.42], [0.56, 0.56], [0.58, 0.70]],
      [[0.30, 0.56], [0.28, 0.68], [0.26, 0.78]],
      [[0.30, 0.56], [0.24, 0.50], [0.20, 0.48]],
    ],
    dots: [[0.60, 0.07, 0.006]],
  },

  // ────────────────────────────────────────
  // LYRA — The Lyre
  // ────────────────────────────────────────
  {
    name: 'Lyra',
    anchors: [
      { ra: 18.616, dec: 38.78, u: 0.50, v: 0.15, name: 'Vega' },
      { ra: 18.983, dec: 32.69, u: 0.65, v: 0.55, name: 'Sheliak' },
      { ra: 18.746, dec: 33.36, u: 0.35, v: 0.55, name: 'Sulafat' },
      { ra: 18.908, dec: 36.90, u: 0.60, v: 0.30, name: 'Delta Lyr' },
    ],
    triangles: [[0, 1, 2], [0, 3, 1], [0, 2, 3]],
    tint: [200, 190, 160],
    outlines: [
      [[0.35, 0.20], [0.50, 0.12], [0.65, 0.20]],
      [[0.35, 0.20], [0.30, 0.38], [0.32, 0.55], [0.38, 0.68]],
      [[0.65, 0.20], [0.70, 0.38], [0.68, 0.55], [0.62, 0.68]],
      [[0.32, 0.55], [0.68, 0.55]],
      [[0.38, 0.68], [0.50, 0.75], [0.62, 0.68]],
      [[0.50, 0.12], [0.50, 0.75]],
      [[0.40, 0.18], [0.42, 0.70]],
      [[0.60, 0.18], [0.58, 0.70]],
      [[0.35, 0.20], [0.32, 0.14], [0.34, 0.10], [0.38, 0.14]],
      [[0.65, 0.20], [0.68, 0.14], [0.66, 0.10], [0.62, 0.14]],
    ],
  },

  // ────────────────────────────────────────
  // CANIS MAJOR — The Great Dog
  // ────────────────────────────────────────
  {
    name: 'Canis Major',
    anchors: [
      { ra: 6.752, dec: -16.72, u: 0.48, v: 0.14, name: 'Sirius' },
      { ra: 6.977, dec: -28.97, u: 0.44, v: 0.50, name: 'Adhara' },
      { ra: 6.379, dec: -17.96, u: 0.32, v: 0.20, name: 'Mirzam' },
      { ra: 7.140, dec: -26.39, u: 0.60, v: 0.46, name: 'Wezen' },
      { ra: 7.402, dec: -29.30, u: 0.72, v: 0.56, name: 'Aludra' },
    ],
    triangles: [[0, 2, 1], [0, 1, 3], [0, 3, 4], [1, 3, 4]],
    tint: [180, 180, 210],
    outlines: [
      [[0.42, 0.08], [0.46, 0.04], [0.52, 0.04], [0.56, 0.08], [0.54, 0.14], [0.50, 0.16], [0.44, 0.14], [0.42, 0.08]],
      [[0.44, 0.06], [0.40, 0.00], [0.42, 0.04]],
      [[0.54, 0.06], [0.58, 0.00], [0.56, 0.04]],
      [[0.44, 0.14], [0.38, 0.22]],
      [[0.54, 0.14], [0.56, 0.22]],
      [[0.38, 0.22], [0.36, 0.32], [0.38, 0.44], [0.42, 0.50]],
      [[0.56, 0.22], [0.58, 0.30], [0.60, 0.42], [0.58, 0.48]],
      [[0.38, 0.44], [0.34, 0.58], [0.30, 0.72], [0.28, 0.82]],
      [[0.42, 0.50], [0.40, 0.62], [0.38, 0.74], [0.37, 0.84]],
      [[0.58, 0.48], [0.60, 0.60], [0.58, 0.74], [0.56, 0.84]],
      [[0.60, 0.42], [0.66, 0.52], [0.68, 0.66], [0.68, 0.78]],
      [[0.60, 0.42], [0.66, 0.38], [0.72, 0.34], [0.78, 0.28]],
    ],
    dots: [[0.48, 0.10, 0.010]],
  },

  // ────────────────────────────────────────
  // PERSEUS — The Hero
  // ────────────────────────────────────────
  {
    name: 'Perseus',
    anchors: [
      { ra: 3.405, dec: 49.86, u: 0.50, v: 0.12, name: 'Mirfak' },
      { ra: 3.136, dec: 40.96, u: 0.25, v: 0.36, name: 'Algol' },
      { ra: 3.079, dec: 53.51, u: 0.60, v: 0.08, name: 'Delta Per' },
      { ra: 3.715, dec: 47.79, u: 0.45, v: 0.26, name: 'Epsilon Per' },
      { ra: 3.964, dec: 40.01, u: 0.55, v: 0.65, name: 'Zeta Per' },
    ],
    triangles: [[0, 1, 3], [0, 2, 3], [1, 3, 4], [0, 2, 1]],
    tint: [180, 170, 150],
    outlines: [
      [[0.48, 0.04], [0.50, 0.02], [0.53, 0.04], [0.52, 0.08], [0.49, 0.10], [0.47, 0.07], [0.48, 0.04]],
      [[0.47, 0.10], [0.42, 0.20], [0.40, 0.32], [0.42, 0.42]],
      [[0.53, 0.10], [0.58, 0.20], [0.60, 0.32], [0.58, 0.42]],
      [[0.58, 0.18], [0.66, 0.12], [0.72, 0.06], [0.78, 0.02]],
      [[0.42, 0.20], [0.34, 0.24], [0.28, 0.30], [0.24, 0.36]],
      [[0.24, 0.36], [0.22, 0.34], [0.20, 0.36], [0.21, 0.39], [0.24, 0.40], [0.27, 0.38]],
      [[0.20, 0.36], [0.16, 0.34]], [[0.21, 0.34], [0.18, 0.30]], [[0.22, 0.40], [0.18, 0.42]],
      [[0.42, 0.42], [0.38, 0.56], [0.34, 0.70], [0.30, 0.82]],
      [[0.58, 0.42], [0.62, 0.56], [0.66, 0.70], [0.70, 0.82]],
      [[0.53, 0.10], [0.62, 0.16], [0.66, 0.26], [0.64, 0.38]],
    ],
    dots: [[0.50, 0.06, 0.006], [0.22, 0.37, 0.006]],
  },

  // ────────────────────────────────────────
  // VIRGO — The Maiden
  // ────────────────────────────────────────
  {
    name: 'Virgo',
    anchors: [
      { ra: 13.420, dec: -11.16, u: 0.50, v: 0.36, name: 'Spica' },
      { ra: 12.694, dec:  -1.45, u: 0.36, v: 0.14, name: 'Porrima' },
      { ra: 13.578, dec:  -0.60, u: 0.60, v: 0.18, name: 'Heze' },
      { ra: 12.332, dec:  -0.67, u: 0.28, v: 0.10, name: 'Auva' },
      { ra: 14.177, dec: -10.27, u: 0.72, v: 0.65, name: 'Mu Vir' },
    ],
    triangles: [[0, 1, 2], [0, 1, 3], [0, 2, 4], [1, 2, 3]],
    tint: [180, 190, 170],
    outlines: [
      [[0.36, 0.06], [0.38, 0.04], [0.41, 0.06], [0.40, 0.10], [0.37, 0.11], [0.36, 0.08], [0.36, 0.06]],
      [[0.36, 0.11], [0.34, 0.22], [0.32, 0.34], [0.34, 0.44]],
      [[0.41, 0.11], [0.46, 0.22], [0.52, 0.34], [0.56, 0.44]],
      [[0.34, 0.44], [0.30, 0.58], [0.26, 0.72], [0.22, 0.86]],
      [[0.56, 0.44], [0.62, 0.58], [0.68, 0.72], [0.74, 0.86]],
      [[0.45, 0.44], [0.45, 0.60], [0.45, 0.78], [0.45, 0.90]],
      [[0.34, 0.22], [0.28, 0.20], [0.24, 0.24]],
      [[0.24, 0.24], [0.22, 0.16], [0.20, 0.10]],
      [[0.24, 0.24], [0.26, 0.16], [0.28, 0.10]],
      [[0.24, 0.24], [0.24, 0.14]],
      [[0.46, 0.22], [0.56, 0.26], [0.64, 0.32]],
    ],
    dots: [[0.38, 0.08, 0.006]],
  },

  // ────────────────────────────────────────
  // CENTAURUS — The Centaur
  // ────────────────────────────────────────
  {
    name: 'Centaurus',
    anchors: [
      { ra: 14.064, dec: -60.37, u: 0.40, v: 0.48, name: 'Hadar' },
      { ra: 14.661, dec: -60.84, u: 0.50, v: 0.52, name: 'Alpha Cen' },
      { ra: 13.926, dec: -42.10, u: 0.35, v: 0.12, name: 'Menkent' },
      { ra: 12.139, dec: -50.72, u: 0.68, v: 0.38, name: 'Epsilon Cen' },
      { ra: 13.665, dec: -53.47, u: 0.55, v: 0.40, name: 'Eta Cen' },
    ],
    triangles: [[0, 2, 4], [0, 4, 1], [2, 3, 4], [3, 4, 1]],
    tint: [170, 140, 110],
    outlines: [
      [[0.32, 0.06], [0.35, 0.04], [0.38, 0.06], [0.37, 0.10], [0.34, 0.12], [0.32, 0.08], [0.32, 0.06]],
      [[0.34, 0.12], [0.32, 0.22], [0.34, 0.32]],
      [[0.37, 0.12], [0.40, 0.22], [0.38, 0.32]],
      [[0.32, 0.20], [0.24, 0.16], [0.18, 0.14]],
      [[0.40, 0.20], [0.46, 0.18], [0.50, 0.14]],
      [[0.18, 0.14], [0.12, 0.08], [0.08, 0.02]],
      [[0.34, 0.32], [0.40, 0.38], [0.50, 0.42], [0.62, 0.40], [0.70, 0.36]],
      [[0.40, 0.38], [0.38, 0.54], [0.36, 0.68], [0.34, 0.78]],
      [[0.50, 0.42], [0.48, 0.56], [0.46, 0.70], [0.44, 0.80]],
      [[0.62, 0.40], [0.60, 0.56], [0.58, 0.70], [0.56, 0.80]],
      [[0.70, 0.36], [0.72, 0.50], [0.74, 0.64], [0.74, 0.78]],
      [[0.70, 0.36], [0.76, 0.30], [0.82, 0.28]],
    ],
    dots: [[0.35, 0.08, 0.006]],
  },
];

// ═══════════════════════════════════════════════════════════════
// RENDER — Draw figure art onto Canvas2D → CanvasTexture
// ═══════════════════════════════════════════════════════════════

const ART_TEXTURE_SIZE = 512;

export function renderConstellationArt(def: ConstellationArtDef): THREE.CanvasTexture {
  const size = ART_TEXTURE_SIZE;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);

  const [tr, tg, tb] = def.tint ?? [180, 170, 140];

  // ── Filled regions ──
  if (def.fills) {
    for (const fill of def.fills) {
      ctx.beginPath();
      ctx.moveTo(fill[0][0] * size, fill[0][1] * size);
      for (let i = 1; i < fill.length; i++) {
        ctx.lineTo(fill[i][0] * size, fill[i][1] * size);
      }
      ctx.closePath();
      const grad = ctx.createRadialGradient(size * 0.5, size * 0.5, 0, size * 0.5, size * 0.5, size * 0.45);
      grad.addColorStop(0, `rgba(${tr}, ${tg}, ${tb}, 0.10)`);
      grad.addColorStop(1, `rgba(${tr}, ${tg}, ${tb}, 0.03)`);
      ctx.fillStyle = grad;
      ctx.fill();
    }
  }

  // ── Outlines — multi-pass for painted look ──

  // Pass 1: Wide glow
  ctx.save();
  ctx.shadowColor = `rgba(${tr}, ${tg}, ${tb}, 0.4)`;
  ctx.shadowBlur = 12;
  ctx.strokeStyle = `rgba(${tr}, ${tg}, ${tb}, 0.15)`;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const path of def.outlines) { drawPath(ctx, path, size); }
  ctx.restore();

  // Pass 2: Medium stroke
  ctx.strokeStyle = `rgba(${tr}, ${tg}, ${tb}, 0.3)`;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const path of def.outlines) { drawPath(ctx, path, size); }

  // Pass 3: Fine detail
  ctx.strokeStyle = `rgba(${tr}, ${tg}, ${tb}, 0.5)`;
  ctx.lineWidth = 1.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const path of def.outlines) { drawPath(ctx, path, size); }

  // ── Dots (eyes, joints) ──
  if (def.dots) {
    for (const [dx, dy, dr] of def.dots) {
      ctx.beginPath();
      ctx.arc(dx * size, dy * size, dr * size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${tr}, ${tg}, ${tb}, 0.5)`;
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.premultiplyAlpha = true;
  texture.needsUpdate = true;
  return texture;
}

function drawPath(ctx: CanvasRenderingContext2D, path: [number, number][], size: number): void {
  if (path.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(path[0][0] * size, path[0][1] * size);
  for (let i = 1; i < path.length; i++) {
    ctx.lineTo(path[i][0] * size, path[i][1] * size);
  }
  ctx.stroke();
}

// ═══════════════════════════════════════════════════════════════
// BUILD — Anchor-point based mesh (Stellarium method)
// ═══════════════════════════════════════════════════════════════

/**
 * Build a single constellation art mesh from anchor points.
 *
 * Each anchor has (RA, Dec) → 3D position on the celestial sphere
 * and (u, v) → position on the art texture.
 * Triangles connect anchors to form a mesh that stretches the texture
 * correctly across the star field.
 */
function buildAnchoredMesh(
  def: ConstellationArtDef,
  sphereRadius: number
): THREE.Mesh {
  const texture = renderConstellationArt(def);

  const vertexCount = def.anchors.length;
  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);

  for (let i = 0; i < vertexCount; i++) {
    const a = def.anchors[i];
    const [x, y, z] = raDecToCartesian(a.ra, a.dec, sphereRadius);
    positions[i * 3]     = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    uvs[i * 2]     = a.u;
    uvs[i * 2 + 1] = 1 - a.v; // Flip V: canvas Y=0 is top, UV V=0 is bottom
  }

  // ── Expand mesh beyond anchors so art isn't clipped ──
  // Add 4 corner extension vertices from the bounding box of anchors
  const raBounds = { min: Infinity, max: -Infinity };
  const decBounds = { min: Infinity, max: -Infinity };

  for (const a of def.anchors) {
    raBounds.min = Math.min(raBounds.min, a.ra);
    raBounds.max = Math.max(raBounds.max, a.ra);
    decBounds.min = Math.min(decBounds.min, a.dec);
    decBounds.max = Math.max(decBounds.max, a.dec);
  }

  const raSpan = raBounds.max - raBounds.min;
  const decSpan = decBounds.max - decBounds.min;
  const expand = 0.6;

  const corners = [
    { ra: raBounds.min - raSpan * expand, dec: decBounds.max + decSpan * expand, u: 0, v: 0 },
    { ra: raBounds.max + raSpan * expand, dec: decBounds.max + decSpan * expand, u: 1, v: 0 },
    { ra: raBounds.min - raSpan * expand, dec: decBounds.min - decSpan * expand, u: 0, v: 1 },
    { ra: raBounds.max + raSpan * expand, dec: decBounds.min - decSpan * expand, u: 1, v: 1 },
  ];

  const totalVerts = vertexCount + 4;
  const extPositions = new Float32Array(totalVerts * 3);
  const extUvs = new Float32Array(totalVerts * 2);
  extPositions.set(positions);
  extUvs.set(uvs);

  for (let i = 0; i < 4; i++) {
    const c = corners[i];
    const [x, y, z] = raDecToCartesian(c.ra, c.dec, sphereRadius);
    const idx = vertexCount + i;
    extPositions[idx * 3]     = x;
    extPositions[idx * 3 + 1] = y;
    extPositions[idx * 3 + 2] = z;
    extUvs[idx * 2]     = c.u;
    extUvs[idx * 2 + 1] = 1 - c.v;
  }

  const cTL = vertexCount;
  const cTR = vertexCount + 1;
  const cBL = vertexCount + 2;
  const cBR = vertexCount + 3;

  const indices: number[] = [];

  // Original triangles
  for (const tri of def.triangles) {
    indices.push(tri[0], tri[1], tri[2]);
  }

  // Find edge anchors for extension triangles
  const anchorMeta = def.anchors.map((a, i) => ({ i, u: a.u, v: a.v }));
  const topLeft  = anchorMeta.reduce((b, a) => (a.u + a.v < b.u + b.v) ? a : b);
  const topRight = anchorMeta.reduce((b, a) => ((1 - a.u) + a.v < (1 - b.u) + b.v) ? a : b);
  const botLeft  = anchorMeta.reduce((b, a) => (a.u + (1 - a.v) < b.u + (1 - b.v)) ? a : b);
  const botRight = anchorMeta.reduce((b, a) => ((1 - a.u) + (1 - a.v) < (1 - b.u) + (1 - b.v)) ? a : b);
  const topAnc   = anchorMeta.reduce((b, a) => a.v < b.v ? a : b);
  const botAnc   = anchorMeta.reduce((b, a) => a.v > b.v ? a : b);
  const leftAnc  = anchorMeta.reduce((b, a) => a.u < b.u ? a : b);
  const rightAnc = anchorMeta.reduce((b, a) => a.u > b.u ? a : b);

  // Extension triangles
  indices.push(cTL, topLeft.i,  leftAnc.i);
  indices.push(cTL, topLeft.i,  topAnc.i);
  indices.push(cTR, topRight.i, topAnc.i);
  indices.push(cTR, topRight.i, rightAnc.i);
  indices.push(cBL, botLeft.i,  leftAnc.i);
  indices.push(cBL, botLeft.i,  botAnc.i);
  indices.push(cBR, botRight.i, rightAnc.i);
  indices.push(cBR, botRight.i, botAnc.i);
  indices.push(cTL, cTR, topAnc.i);
  indices.push(cBL, cBR, botAnc.i);
  indices.push(cTL, cBL, leftAnc.i);
  indices.push(cTR, cBR, rightAnc.i);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(extPositions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(extUvs, 2));
  geometry.setIndex(indices);

  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    opacity: 0.65,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.userData.constellationName = def.name;
  return mesh;
}

/**
 * Build all constellation art as anchor-pinned meshes.
 */
export function buildConstellationArtGroup(sphereRadius: number = 494): THREE.Group {
  const group = new THREE.Group();
  for (const def of CONSTELLATION_ART) {
    const mesh = buildAnchoredMesh(def, sphereRadius);
    group.add(mesh);
  }
  return group;
}

/**
 * Update constellation art opacity based on FOV.
 * Art is most visible at mid-range FOV (30–80°),
 * fades when zoomed in deep or at extreme wide angles.
 */
export function updateConstellationArtOpacity(group: THREE.Group, fov: number): void {
  let opacity: number;
  if (fov < 8) {
    opacity = 0;
  } else if (fov < 25) {
    opacity = (fov - 8) / 17 * 0.5;
  } else if (fov <= 80) {
    opacity = 0.5 + (fov - 25) / 55 * 0.15;
  } else if (fov <= 110) {
    opacity = 0.65 - (fov - 80) / 30 * 0.35;
  } else {
    opacity = 0.3;
  }

  for (const child of group.children) {
    if (child instanceof THREE.Mesh) {
      (child.material as THREE.MeshBasicMaterial).opacity = opacity;
    }
  }
}
