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
  // ─── Additional IAU 88 constellations ───
  {
    name: "Aries",
    abbr: "Ari",
    lines: [
      [2.12, 23.46, 1.91, 20.81],    // Hamal → Sheratan
      [1.91, 20.81, 1.89, 19.73],    // Sheratan → Mesarthim
    ],
  },
  {
    name: "Pisces",
    abbr: "Psc",
    lines: [
      [1.52, 15.35, 1.69, 5.49],     // eta → Omega
      [1.69, 5.49, 2.03, 2.76],      // → Iota
      [2.03, 2.76, 1.76, 9.16],      // → Theta
      [1.76, 9.16, 1.52, 15.35],     // → eta (circlet)
      [23.99, 6.86, 23.67, 5.63],    // → Omega to west chain
      [23.67, 5.63, 23.29, 3.28],
    ],
  },
  {
    name: "Aquarius",
    abbr: "Aqr",
    lines: [
      [22.10, -0.32, 21.53, -5.57],  // Sadalsuud → Sadalmelik
      [21.53, -5.57, 22.36, -1.39],  // → Sadachbia
      [22.36, -1.39, 22.48, -0.02],  // → Ancha
      [22.48, -0.02, 22.88, -7.58],  // → Lambda
      [22.88, -7.58, 22.83, -13.59], // → delta
    ],
  },
  {
    name: "Capricornus",
    abbr: "Cap",
    lines: [
      [20.29, -12.51, 20.35, -14.78], // Algedi → beta
      [20.35, -14.78, 21.10, -17.23], // → Nashira
      [21.10, -17.23, 21.44, -16.66], // → Deneb Algedi
      [21.44, -16.66, 21.37, -22.41], // → zeta
      [21.37, -22.41, 20.77, -25.27], // → omega
      [20.77, -25.27, 20.29, -12.51], // → Algedi (close)
    ],
  },
  {
    name: "Libra",
    abbr: "Lib",
    lines: [
      [14.85, -16.04, 15.07, -25.28], // Zubeneschamali → Zubenelgenubi
      [15.07, -25.28, 15.28, -9.38],  // → sigma
      [15.28, -9.38, 14.85, -16.04],  // → Zubeneschamali
    ],
  },
  {
    name: "Cancer",
    abbr: "Cnc",
    lines: [
      [8.74, 18.15, 8.78, 28.76],    // delta → iota
      [8.74, 18.15, 8.28, 9.19],     // delta → Acubens
      [8.74, 18.15, 8.97, 11.86],    // delta → Asellus Australis
      [8.97, 11.86, 8.72, 21.47],    // → Asellus Borealis
    ],
  },
  {
    name: "Andromeda",
    abbr: "And",
    lines: [
      [0.14, 29.09, 0.66, 30.86],    // Alpheratz → delta
      [0.66, 30.86, 1.16, 35.62],    // → Mirach
      [1.16, 35.62, 2.07, 42.33],    // → Almach
      [0.66, 30.86, 0.95, 38.50],    // delta → mu
    ],
  },
  {
    name: "Triangulum",
    abbr: "Tri",
    lines: [
      [1.88, 29.58, 2.16, 34.99],    // alpha → beta
      [2.16, 34.99, 2.29, 33.85],    // beta → gamma
      [2.29, 33.85, 1.88, 29.58],    // gamma → alpha
    ],
  },
  {
    name: "Auriga",
    abbr: "Aur",
    lines: [
      [5.28, 46.00, 5.99, 44.95],    // Capella → Menkalinan
      [5.99, 44.95, 5.99, 37.21],    // → theta
      [5.99, 37.21, 5.44, 28.61],    // → Elnath (shared with Tau)
      [5.44, 28.61, 5.03, 43.82],    // → Iota
      [5.03, 43.82, 5.28, 46.00],    // → Capella
    ],
  },
  {
    name: "Eridanus",
    abbr: "Eri",
    lines: [
      [5.13, -5.09, 4.76, -3.25],    // Cursa → Nu
      [4.76, -3.25, 4.20, -6.84],    // → Omicron1
      [4.20, -6.84, 3.55, -9.46],    // → delta
      [3.55, -9.46, 3.04, -7.65],    // → epsilon
      [3.04, -7.65, 2.97, -8.90],    // → eta
      [2.97, -8.90, 2.75, -18.57],   // → tau4
      [2.75, -18.57, 2.27, -21.00],  // → tau3
      [2.27, -21.00, 1.63, -57.24],  // → Achernar
    ],
  },
  {
    name: "Lepus",
    abbr: "Lep",
    lines: [
      [5.55, -17.82, 5.47, -20.76],  // alpha → beta
      [5.47, -20.76, 5.22, -22.37],  // → gamma
      [5.22, -22.37, 5.09, -22.37],  // → delta
      [5.09, -22.37, 5.22, -16.21],  // → epsilon
      [5.22, -16.21, 5.55, -17.82],  // → alpha
    ],
  },
  {
    name: "Monoceros",
    abbr: "Mon",
    lines: [
      [7.69, -9.55, 6.48, -7.03],    // alpha → beta
      [6.48, -7.03, 6.25, -6.27],    // → delta
      [6.25, -6.27, 6.40, 4.59],     // → gamma
    ],
  },
  {
    name: "Hydra",
    abbr: "Hya",
    lines: [
      [9.46, -8.66, 8.92, -5.95],    // Alphard → Iota
      [8.92, -5.95, 8.63, 6.42],     // → Epsilon
      [8.63, 6.42, 8.78, -3.43],     // → head
      [9.46, -8.66, 10.18, -12.35],  // Alphard → Nu
      [10.18, -12.35, 11.55, -31.86],// → Gamma
      [11.55, -31.86, 13.31, -23.17],// → Pi
      [13.31, -23.17, 14.11, -26.68],// → Gamma Hya end
    ],
  },
  {
    name: "Corvus",
    abbr: "Crv",
    lines: [
      [12.17, -24.73, 12.50, -23.40],// gamma → delta
      [12.50, -23.40, 12.57, -16.52],// → epsilon
      [12.57, -16.52, 12.14, -22.62],// → beta
      [12.14, -22.62, 12.17, -24.73],// → gamma
    ],
  },
  {
    name: "Crater",
    abbr: "Crt",
    lines: [
      [10.99, -18.30, 11.19, -22.83],// alpha → beta
      [11.19, -22.83, 11.41, -17.68],// → gamma
      [11.41, -17.68, 11.32, -14.78],// → delta
      [11.32, -14.78, 10.99, -18.30],// → alpha
    ],
  },
  {
    name: "Cepheus",
    abbr: "Cep",
    lines: [
      [21.31, 62.59, 23.66, 77.63],  // Alderamin → Errai
      [23.66, 77.63, 22.49, 58.20],  // → Alfirk
      [22.49, 58.20, 22.18, 58.20],  // → Iota
      [22.18, 58.20, 21.31, 62.59],  // → Alderamin
      [22.83, 66.20, 23.66, 77.63],  // delta → Errai
    ],
  },
  {
    name: "Draco",
    abbr: "Dra",
    lines: [
      [17.94, 51.49, 17.15, 65.71],  // Eltanin → Rastaban
      [17.15, 65.71, 16.40, 61.51],  // → Nu
      [16.40, 61.51, 15.42, 58.97],  // → delta
      [15.42, 58.97, 14.07, 64.38],  // → Chi
      [14.07, 64.38, 12.56, 69.79],  // → Alpha
      [12.56, 69.79, 11.52, 69.33],  // → Kappa
      [11.52, 69.33, 15.42, 58.97],  // → back (zigzag)
    ],
  },
  {
    name: "Hercules",
    abbr: "Her",
    lines: [
      [17.25, 14.39, 16.50, 21.49],  // Alpha → Delta
      [16.50, 21.49, 16.69, 31.60],  // → Beta
      [16.69, 31.60, 16.72, 38.92],  // → Zeta (keystone)
      [16.72, 38.92, 17.25, 36.81],  // → Epsilon (keystone)
      [17.25, 36.81, 17.25, 24.84],  // → Pi
      [17.25, 24.84, 16.50, 21.49],  // → Delta
      [16.72, 38.92, 16.50, 21.49],  // keystone diagonal
    ],
  },
  {
    name: "Ophiuchus",
    abbr: "Oph",
    lines: [
      [17.58, 12.56, 17.17, -15.72], // Rasalhague → Sabik
      [17.17, -15.72, 16.62, -10.57],// → Eta
      [16.62, -10.57, 16.24, -3.69], // → Zeta
      [16.24, -3.69, 17.58, 12.56],  // → back to Rasalhague
      [17.17, -15.72, 17.72, -24.17],// → Theta
    ],
  },
  {
    name: "Serpens",
    abbr: "Ser",
    lines: [
      [15.74, 6.43, 15.58, 10.54],   // Alpha → Delta
      [15.58, 10.54, 15.77, 15.42],  // → Epsilon
      [15.77, 15.42, 15.94, 15.66],  // → Mu/Head
    ],
  },
  {
    name: "Sagitta",
    abbr: "Sge",
    lines: [
      [19.67, 18.01, 19.79, 18.53],  // gamma → delta
      [19.79, 18.53, 19.98, 19.49],  // → alpha
      [19.67, 18.01, 19.47, 17.48],  // gamma → beta (arrow)
    ],
  },
  {
    name: "Delphinus",
    abbr: "Del",
    lines: [
      [20.63, 15.91, 20.66, 14.60],  // alpha → beta
      [20.66, 14.60, 20.78, 16.12],  // → gamma
      [20.78, 16.12, 20.72, 15.07],  // → delta
      [20.72, 15.07, 20.63, 15.91],  // → alpha (close diamond)
    ],
  },
  {
    name: "Vulpecula",
    abbr: "Vul",
    lines: [
      [19.48, 24.66, 20.13, 23.99],  // alpha → 13 Vul
    ],
  },
  {
    name: "Lupus",
    abbr: "Lup",
    lines: [
      [14.70, -47.39, 15.20, -36.26],// alpha → beta
      [15.20, -36.26, 15.59, -41.17],// → gamma
      [15.59, -41.17, 15.38, -44.69],// → delta
      [15.38, -44.69, 14.70, -47.39],// → alpha
    ],
  },
  {
    name: "Ara",
    abbr: "Ara",
    lines: [
      [17.53, -49.88, 17.42, -55.53],// alpha → beta
      [17.42, -55.53, 16.99, -53.16],// → gamma
      [16.99, -53.16, 16.83, -59.04],// → delta
      [16.83, -59.04, 16.98, -55.99],// → zeta
    ],
  },
  {
    name: "Pavo",
    abbr: "Pav",
    lines: [
      [20.43, -56.74, 20.75, -66.20],// Peacock → beta
      [20.75, -66.20, 18.72, -71.43],// → delta
      [18.72, -71.43, 18.14, -63.67],// → eta
      [18.14, -63.67, 20.43, -56.74],// → Peacock
    ],
  },
  {
    name: "Tucana",
    abbr: "Tuc",
    lines: [
      [22.31, -60.26, 23.29, -58.24],// alpha → beta
      [23.29, -58.24, 0.33, -64.88], // → gamma
    ],
  },
  {
    name: "Grus",
    abbr: "Gru",
    lines: [
      [22.14, -46.96, 22.71, -43.50],// Al Na'ir → beta
      [22.71, -43.50, 23.01, -37.36],// → delta
      [22.14, -46.96, 21.90, -37.36],// Al Na'ir → gamma
    ],
  },
  {
    name: "Phoenix",
    abbr: "Phe",
    lines: [
      [0.44, -42.31, 1.10, -46.72],  // Ankaa → beta
      [1.10, -46.72, 1.47, -43.32],  // → gamma
      [1.47, -43.32, 0.44, -42.31],  // → Ankaa
    ],
  },
  {
    name: "Sculptor",
    abbr: "Scl",
    lines: [
      [0.98, -29.36, 23.81, -28.13], // alpha → beta
      [23.81, -28.13, 23.31, -32.53],// → gamma
    ],
  },
  {
    name: "Fornax",
    abbr: "For",
    lines: [
      [3.20, -28.99, 2.82, -32.41],  // alpha → beta
      [2.82, -32.41, 3.00, -24.89],  // → Nu
    ],
  },
  {
    name: "Columba",
    abbr: "Col",
    lines: [
      [5.66, -34.07, 5.85, -35.77],  // Phact → Wazn
      [5.85, -35.77, 6.37, -33.44],  // → delta
      [5.66, -34.07, 5.52, -35.47],  // → epsilon
    ],
  },
  {
    name: "Puppis",
    abbr: "Pup",
    lines: [
      [8.06, -40.00, 7.82, -24.86],  // Naos → sigma
      [7.82, -24.86, 7.29, -37.10],  // → rho
      [7.29, -37.10, 8.06, -40.00],  // → Naos
    ],
  },
  {
    name: "Vela",
    abbr: "Vel",
    lines: [
      [8.16, -47.34, 9.13, -43.43],  // Regor → Alsuhail
      [9.13, -43.43, 9.95, -54.57],  // → mu
      [9.95, -54.57, 8.74, -54.71],  // → delta
      [8.74, -54.71, 8.16, -47.34],  // → Regor
    ],
  },
  {
    name: "Carina",
    abbr: "Car",
    lines: [
      [6.40, -52.70, 8.38, -59.51],  // Canopus → Avior
      [8.38, -59.51, 9.22, -69.72],  // → Miaplacidus
      [9.22, -69.72, 9.28, -59.28],  // → Aspidiske
      [9.28, -59.28, 8.38, -59.51],  // → Avior
    ],
  },
  {
    name: "Volans",
    abbr: "Vol",
    lines: [
      [7.70, -72.61, 8.13, -68.62],  // gamma → delta
      [8.13, -68.62, 7.28, -67.96],  // → epsilon
      [7.28, -67.96, 7.70, -72.61],  // → gamma
    ],
  },
  {
    name: "Pictor",
    abbr: "Pic",
    lines: [
      [6.80, -61.94, 5.79, -56.17],  // alpha → beta
    ],
  },
  {
    name: "Dorado",
    abbr: "Dor",
    lines: [
      [4.27, -55.05, 5.56, -62.49],  // alpha → beta
      [5.56, -62.49, 5.75, -65.74],  // → gamma
    ],
  },
  {
    name: "Reticulum",
    abbr: "Ret",
    lines: [
      [4.24, -62.47, 3.74, -64.81],  // alpha → beta
      [3.74, -64.81, 4.01, -62.16],  // → gamma
      [4.01, -62.16, 4.24, -62.47],  // → alpha
    ],
  },
  {
    name: "Horologium",
    abbr: "Hor",
    lines: [
      [4.23, -42.29, 2.68, -52.54],  // alpha → mu
    ],
  },
  {
    name: "Caelum",
    abbr: "Cae",
    lines: [
      [4.68, -37.14, 5.07, -35.48],  // alpha → beta
    ],
  },
  {
    name: "Scutum",
    abbr: "Sct",
    lines: [
      [18.59, -8.24, 18.79, -4.75],  // alpha → beta
      [18.79, -4.75, 18.49, -14.57], // → delta
      [18.49, -14.57, 18.59, -8.24], // → alpha
    ],
  },
  {
    name: "Norma",
    abbr: "Nor",
    lines: [
      [16.33, -50.16, 16.05, -49.23],// gamma → epsilon
    ],
  },
  {
    name: "Circinus",
    abbr: "Cir",
    lines: [
      [14.71, -64.98, 15.39, -59.32],// alpha → beta
    ],
  },
  {
    name: "Musca",
    abbr: "Mus",
    lines: [
      [12.62, -69.14, 12.77, -68.11],// alpha → beta
      [12.77, -68.11, 13.04, -71.55],// → delta
      [13.04, -71.55, 12.62, -69.14],// → alpha
    ],
  },
  {
    name: "Chamaeleon",
    abbr: "Cha",
    lines: [
      [8.31, -76.92, 10.59, -78.61], // alpha → gamma
      [10.59, -78.61, 12.31, -79.31],// → delta
    ],
  },
  {
    name: "Apus",
    abbr: "Aps",
    lines: [
      [14.80, -79.04, 16.72, -77.52],// alpha → gamma
      [16.72, -77.52, 16.34, -78.90],// → delta
    ],
  },
  {
    name: "Triangulum Australe",
    abbr: "TrA",
    lines: [
      [16.81, -69.03, 15.92, -63.43],// Atria → beta
      [15.92, -63.43, 15.32, -68.68],// → gamma
      [15.32, -68.68, 16.81, -69.03],// → Atria
    ],
  },
  {
    name: "Octans",
    abbr: "Oct",
    lines: [
      [21.69, -77.39, 22.77, -81.38],// Nu → beta
    ],
  },
  {
    name: "Mensa",
    abbr: "Men",
    lines: [
      [5.05, -71.31, 4.92, -74.94],  // alpha → gamma
    ],
  },
  {
    name: "Hydrus",
    abbr: "Hyi",
    lines: [
      [1.98, -61.57, 0.43, -77.25],  // alpha → beta
      [0.43, -77.25, 3.79, -74.24],  // → gamma
      [3.79, -74.24, 1.98, -61.57],  // → alpha
    ],
  },
  {
    name: "Indus",
    abbr: "Ind",
    lines: [
      [20.63, -47.29, 20.91, -58.45],// alpha → beta
      [20.91, -58.45, 21.96, -54.99],// → delta
    ],
  },
  {
    name: "Microscopium",
    abbr: "Mic",
    lines: [
      [20.83, -33.78, 21.30, -32.17],// alpha → gamma
    ],
  },
  {
    name: "Telescopium",
    abbr: "Tel",
    lines: [
      [18.45, -45.97, 18.19, -45.95],// alpha → zeta
    ],
  },
  {
    name: "Sextans",
    abbr: "Sex",
    lines: [
      [10.13, -0.37, 10.50, -2.74],  // alpha → beta
      [10.50, -2.74, 9.88, -8.10],   // → gamma
    ],
  },
  {
    name: "Leo Minor",
    abbr: "LMi",
    lines: [
      [10.89, 34.21, 10.46, 36.71],  // 46 LMi → beta
    ],
  },
  {
    name: "Coma Berenices",
    abbr: "Com",
    lines: [
      [13.17, 17.53, 12.45, 28.27],  // alpha → beta
      [12.45, 28.27, 12.45, 26.10],  // → gamma
    ],
  },
  {
    name: "Canes Venatici",
    abbr: "CVn",
    lines: [
      [12.93, 38.32, 12.56, 41.36],  // Cor Caroli → beta
    ],
  },
  {
    name: "Ursa Minor",
    abbr: "UMi",
    lines: [
      [2.53, 89.26, 17.54, 86.59],   // Polaris → delta
      [17.54, 86.59, 16.29, 75.76],  // → epsilon
      [16.29, 75.76, 15.73, 77.79],  // → zeta
      [15.73, 77.79, 14.85, 74.16],  // → eta (Kochab)
      [14.85, 74.16, 14.85, 74.16],  //
      [14.85, 74.16, 16.29, 75.76],  // Kochab → back
    ],
  },
  {
    name: "Lynx",
    abbr: "Lyn",
    lines: [
      [9.35, 34.39, 8.38, 43.19],    // alpha → 38 Lyn
      [8.38, 43.19, 6.95, 58.42],    // → 15 Lyn
    ],
  },
  {
    name: "Lacerta",
    abbr: "Lac",
    lines: [
      [22.52, 50.28, 22.39, 46.54],  // alpha → beta
      [22.39, 46.54, 22.49, 43.12],  // → 1 Lac
    ],
  },
  {
    name: "Equuleus",
    abbr: "Equ",
    lines: [
      [21.26, 5.25, 21.24, 10.01],   // alpha → delta
    ],
  },
  {
    name: "Piscis Austrinus",
    abbr: "PsA",
    lines: [
      [22.96, -29.62, 22.68, -32.99],// Fomalhaut → delta
      [22.68, -32.99, 22.52, -32.35],// → gamma
      [22.52, -32.35, 22.93, -27.04],// → epsilon
      [22.93, -27.04, 22.96, -29.62],// → Fomalhaut
    ],
  },
  {
    name: "Cetus",
    abbr: "Cet",
    lines: [
      [3.04, 4.08, 2.66, 0.33],      // Menkar → alpha → gamma
      [2.66, 0.33, 2.32, -2.98],     // → delta
      [2.32, -2.98, 1.86, -10.18],   // → omicron (Mira)
      [1.86, -10.18, 1.73, -15.94],  // → zeta
      [1.73, -15.94, 0.73, -17.99],  // → Diphda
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
