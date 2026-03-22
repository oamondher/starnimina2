/**
 * Sky Engine — Constellation stick-figure line data
 *
 * Each constellation is defined by pairs of [RA1, Dec1, RA2, Dec2]
 * representing line segments connecting stars.
 * RA in hours, Dec in degrees.
 *
 * Based on the IAU 88 constellations — only major visible ones included.
 */

export interface ConstellationDef {
  name: string;
  abbr: string;
  lines: [number, number, number, number][]; // [ra1, dec1, ra2, dec2]
}

export const CONSTELLATIONS: ConstellationDef[] = [
  {
    name: "Orion",
    abbr: "Ori",
    lines: [
      [5.24, -8.20, 5.42, -1.94],   // Rigel → Alnitak
      [5.42, -1.94, 5.53, -1.20],   // Alnitak → Mintaka
      [5.53, -1.20, 5.60, -1.20],   // belt
      [5.42, -1.94, 5.60, -1.94],   // belt lower
      [5.92, 7.41, 5.59, 9.93],     // Betelgeuse → Meissa
      [5.92, 7.41, 5.44, 6.35],     // Betelgeuse → Bellatrix
      [5.24, -8.20, 5.80, -9.67],   // Rigel → Saiph
      [5.44, 6.35, 5.53, -1.20],    // Bellatrix → Mintaka
      [5.80, -9.67, 5.60, -1.94],   // Saiph → Alnitak
      [5.59, 9.93, 5.92, 7.41],     // Meissa → Betelgeuse
    ],
  },
  {
    name: "Ursa Major",
    abbr: "UMa",
    lines: [
      [11.06, 61.75, 11.03, 56.38],  // Dubhe → Merak
      [11.03, 56.38, 11.90, 53.69],  // Merak → Phecda
      [11.90, 53.69, 12.26, 57.03],  // Phecda → Megrez
      [12.26, 57.03, 12.90, 55.96],  // Megrez → Alioth
      [12.90, 55.96, 13.40, 54.93],  // Alioth → Mizar
      [13.40, 54.93, 13.79, 49.31],  // Mizar → Alkaid
      [12.26, 57.03, 11.06, 61.75],  // Megrez → Dubhe
    ],
  },
  {
    name: "Cassiopeia",
    abbr: "Cas",
    lines: [
      [0.15, 59.15, 0.68, 56.54],   // Schedar → Caph
      [0.68, 56.54, 0.95, 60.72],   // Caph → Tsih
      [0.95, 60.72, 1.43, 60.24],   // Tsih → Ruchbah
      [1.43, 60.24, 1.91, 63.67],   // Ruchbah → Segin
    ],
  },
  {
    name: "Leo",
    abbr: "Leo",
    lines: [
      [10.14, 11.97, 10.33, 19.84],  // Regulus → eta
      [10.33, 19.84, 11.24, 20.52],  // → Zosma
      [11.24, 20.52, 11.82, 14.57],  // Zosma → Denebola
      [10.14, 11.97, 10.12, 16.76],  // Regulus → mu
      [10.12, 16.76, 9.76, 23.77],   // → Algieba
      [9.76, 23.77, 9.88, 26.01],    // → Adhafera
      [9.88, 26.01, 10.28, 23.42],   // → epsilon
    ],
  },
  {
    name: "Scorpius",
    abbr: "Sco",
    lines: [
      [16.49, -26.43, 16.01, -22.62],  // Antares → Dschubba
      [16.01, -22.62, 15.94, -25.59],  // → beta Sco
      [15.94, -25.59, 16.49, -26.43],  // → Antares
      [16.49, -26.43, 16.84, -34.29],  // Antares → epsilon
      [16.84, -34.29, 17.21, -43.24],  // → Kaus Media
      [17.21, -43.24, 17.56, -37.10],  // → Shaula
      [17.56, -37.10, 17.53, -37.29],  // → Lesath
    ],
  },
  {
    name: "Cygnus",
    abbr: "Cyg",
    lines: [
      [20.69, 45.28, 19.51, 27.96],   // Deneb → Sadr (center)
      [19.51, 27.96, 19.75, 35.08],   // Sadr → Gienah Cygni
      [19.51, 27.96, 20.37, 40.26],   // Sadr → Sadr
      [19.51, 27.96, 18.62, 38.78],   // Sadr → Albireo side
      [20.69, 45.28, 20.37, 40.26],   // Deneb → gamma
    ],
  },
  {
    name: "Lyra",
    abbr: "Lyr",
    lines: [
      [18.62, 38.78, 18.74, 37.60],   // Vega → epsilon1
      [18.74, 37.60, 18.98, 32.69],   // → Sulafat
      [18.98, 32.69, 18.83, 33.36],   // → Sheliak
      [18.83, 33.36, 18.62, 38.78],   // → Vega
    ],
  },
  {
    name: "Aquila",
    abbr: "Aql",
    lines: [
      [19.85, 8.87, 19.77, 10.61],    // Altair → Tarazed
      [19.85, 8.87, 20.19, 0.82],     // Altair → Deneb el Okab
      [19.77, 10.61, 19.10, 13.86],   // Tarazed → delta
    ],
  },
  {
    name: "Gemini",
    abbr: "Gem",
    lines: [
      [7.76, 28.03, 7.58, 31.89],    // Pollux → Castor
      [7.76, 28.03, 7.07, 20.57],    // Pollux → kappa
      [7.58, 31.89, 6.63, 16.40],    // Castor → Alhena
      [7.07, 20.57, 6.75, 12.90],    // → Mebsuta
    ],
  },
  {
    name: "Taurus",
    abbr: "Tau",
    lines: [
      [4.60, 16.51, 5.44, 28.61],    // Aldebaran → Elnath
      [4.60, 16.51, 4.33, 15.96],    // Aldebaran → theta2
      [4.33, 15.96, 4.48, 19.18],    // → Ain
      [4.48, 19.18, 4.38, 17.54],    // → epsilon
    ],
  },
  {
    name: "Canis Major",
    abbr: "CMa",
    lines: [
      [6.75, -16.72, 6.38, -17.96],  // Sirius → Mirzam
      [6.75, -16.72, 7.40, -29.30],  // Sirius → Aludra
      [6.75, -16.72, 6.98, -28.97],  // Sirius → Adhara
      [6.98, -28.97, 7.14, -26.39],  // Adhara → Wezen
      [7.14, -26.39, 7.40, -29.30],  // Wezen → Aludra
    ],
  },
  {
    name: "Canis Minor",
    abbr: "CMi",
    lines: [
      [7.66, 5.22, 7.45, 8.29],      // Procyon → Gomeisa
    ],
  },
  {
    name: "Perseus",
    abbr: "Per",
    lines: [
      [3.41, 49.86, 3.14, 40.96],    // Mirfak → Algol
      [3.41, 49.86, 3.08, 53.51],    // Mirfak → delta
      [3.08, 53.51, 3.72, 47.79],    // delta → epsilon
      [3.41, 49.86, 3.90, 31.88],    // Mirfak → zeta
    ],
  },
  {
    name: "Pegasus",
    abbr: "Peg",
    lines: [
      [23.08, 15.21, 23.06, 28.08],  // Markab → Scheat
      [23.06, 28.08, 0.22, 15.19],   // Scheat → Algenib
      [0.22, 15.19, 0.14, 29.09],    // Algenib → Alpheratz
      [0.14, 29.09, 23.06, 28.08],   // Alpheratz → Scheat (close square)
    ],
  },
  {
    name: "Crux",
    abbr: "Cru",
    lines: [
      [12.44, -63.10, 12.25, -58.75],  // Acrux → Gacrux
      [12.79, -59.69, 12.35, -60.40],  // Mimosa → delta
    ],
  },
  {
    name: "Centaurus",
    abbr: "Cen",
    lines: [
      [14.06, -60.37, 14.66, -60.84],  // Rigil Kent → Hadar
      [14.66, -60.84, 14.11, -36.37],  // Hadar → Menkent
      [14.11, -36.37, 13.93, -42.10],  // Menkent → theta
    ],
  },
  {
    name: "Sagittarius",
    abbr: "Sgr",
    lines: [
      [18.40, -34.38, 18.92, -26.30],  // Kaus Australis → Nunki
      [18.92, -26.30, 19.04, -29.88],  // Nunki → Ascella
      [19.04, -29.88, 18.40, -34.38],  // Ascella → Kaus Australis
      [18.40, -34.38, 18.35, -29.83],  // → Kaus Media
      [18.35, -29.83, 18.10, -30.42],  // → Kaus Borealis
    ],
  },
  {
    name: "Virgo",
    abbr: "Vir",
    lines: [
      [13.42, -11.16, 12.69, -1.45],  // Spica → Porrima
      [12.69, -1.45, 13.04, 10.96],   // Porrima → Vindemiatrix
      [13.04, 10.96, 12.33, -0.67],   // → Zaniah
    ],
  },
  {
    name: "Boötes",
    abbr: "Boo",
    lines: [
      [14.26, 19.18, 14.53, 30.37],   // Arcturus → eta
      [14.53, 30.37, 15.03, 26.96],   // → gamma
      [15.03, 26.96, 14.75, 27.07],   // → rho
      [14.26, 19.18, 13.91, 18.40],   // Arcturus → Muphrid
    ],
  },
  {
    name: "Corona Borealis",
    abbr: "CrB",
    lines: [
      [15.58, 26.71, 15.46, 29.11],   // Alphecca → beta
      [15.46, 29.11, 15.71, 31.36],   // → gamma
      [15.71, 31.36, 15.83, 29.25],   // → delta
      [15.83, 29.25, 15.96, 26.88],   // → epsilon
    ],
  },
];

/**
 * Build Float32Array of line segment positions for GPU rendering.
 * Each segment = 2 vertices × 3 components = 6 floats.
 */
export function buildConstellationLines(
  radius: number = 498
): { positions: Float32Array; count: number } {
  let totalSegments = 0;
  for (const c of CONSTELLATIONS) {
    totalSegments += c.lines.length;
  }

  const positions = new Float32Array(totalSegments * 6);
  let idx = 0;

  // Import locally to avoid circular dependency
  const DEG = Math.PI / 180;

  for (const c of CONSTELLATIONS) {
    for (const [ra1, dec1, ra2, dec2] of c.lines) {
      // Convert RA/Dec to 3D positions on sphere
      const ra1Rad = ra1 * 15 * DEG;
      const dec1Rad = dec1 * DEG;
      const ra2Rad = ra2 * 15 * DEG;
      const dec2Rad = dec2 * DEG;

      positions[idx++] = -radius * Math.cos(dec1Rad) * Math.cos(ra1Rad);
      positions[idx++] = radius * Math.sin(dec1Rad);
      positions[idx++] = radius * Math.cos(dec1Rad) * Math.sin(ra1Rad);

      positions[idx++] = -radius * Math.cos(dec2Rad) * Math.cos(ra2Rad);
      positions[idx++] = radius * Math.sin(dec2Rad);
      positions[idx++] = radius * Math.cos(dec2Rad) * Math.sin(ra2Rad);
    }
  }

  return { positions, count: totalSegments };
}
