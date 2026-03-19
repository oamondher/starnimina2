/**
 * Bright-star catalog for the mobile sky view.
 * ~110 stars brighter than mag ~3.2, sourced from the HYG v3 database.
 * Provides enough coverage for a beautiful, recognizable sky from any location.
 */

export interface CatalogStar {
  id: number;
  name: string;          // proper name or Bayer designation
  constellation: string; // full constellation name
  conAbbr: string;       // IAU 3-letter abbreviation
  ra: number;            // right ascension in hours
  dec: number;           // declination in degrees
  mag: number;           // apparent visual magnitude
  spect: string;         // spectral type
  dist: number;          // distance in parsecs (-1 if unknown)
  color: string;         // hex colour for rendering
}

/** Map spectral class letter → approximate star colour */
function spectColor(spect: string): string {
  const s = (spect || "G")[0].toUpperCase();
  switch (s) {
    case "O": return "#9bb0ff";
    case "B": return "#aabfff";
    case "A": return "#cad7ff";
    case "F": return "#f8f7ff";
    case "G": return "#fff4e8";
    case "K": return "#ffddb4";
    case "M": return "#ffbd6f";
    default:  return "#ffffff";
  }
}

function S(
  id: number, name: string, con: string, abbr: string,
  ra: number, dec: number, mag: number, spect: string, dist: number
): CatalogStar {
  return { id, name, constellation: con, conAbbr: abbr, ra, dec, mag, spect, dist, color: spectColor(spect) };
}

export const SKY_CATALOG: CatalogStar[] = [
  // ─── Magnitude < 0 ───
  S(1,  "Sirius",       "Canis Major",   "CMa", 6.752, -16.716, -1.46, "A1V",   2.64),
  S(2,  "Canopus",      "Carina",        "Car", 6.399, -52.696, -0.74, "F0II",  95.9),
  S(3,  "Arcturus",     "Boötes",        "Boo", 14.261, 19.182, -0.05, "K1.5III", 11.3),
  S(4,  "Rigil Kent",   "Centaurus",     "Cen", 14.660, -60.835, -0.01, "G2V",   1.34),

  // ─── Magnitude 0–0.5 ───
  S(5,  "Vega",         "Lyra",          "Lyr", 18.616, 38.784,  0.03, "A0V",    7.68),
  S(6,  "Capella",      "Auriga",        "Aur", 5.278,  45.998,  0.08, "G5III", 13.1),
  S(7,  "Rigel",        "Orion",         "Ori", 5.242,  -8.202,  0.13, "B8Ia",  264),
  S(8,  "Procyon",      "Canis Minor",   "CMi", 7.655,   5.225,  0.34, "F5IV",   3.51),
  S(9,  "Achernar",     "Eridanus",      "Eri", 1.629, -57.237,  0.46, "B3V",   42.7),
  S(10, "Betelgeuse",   "Orion",         "Ori", 5.919,   7.407,  0.42, "M2Iab", 197),
  S(11, "Hadar",        "Centaurus",     "Cen", 14.064, -60.373, 0.58, "B1III", 161),

  // ─── Magnitude 0.5–1.0 ───
  S(12, "Altair",       "Aquila",        "Aql", 19.846,  8.868,  0.77, "A7V",    5.14),
  S(13, "Acrux",        "Crux",          "Cru", 12.443, -63.099, 0.76, "B0.5IV", 98.5),
  S(14, "Aldebaran",    "Taurus",        "Tau", 4.599,  16.509,  0.86, "K5III", 20.4),
  S(15, "Antares",      "Scorpius",      "Sco", 16.490, -26.432, 1.09, "M1Ib",  170),
  S(16, "Spica",        "Virgo",         "Vir", 13.420, -11.161, 0.97, "B1III", 77.0),
  S(17, "Pollux",       "Gemini",        "Gem", 7.755,  28.026,  1.14, "K0III", 10.4),
  S(18, "Fomalhaut",    "Piscis Austrinus","PsA",22.961,-29.622, 1.16, "A3V",    7.70),
  S(19, "Deneb",        "Cygnus",        "Cyg", 20.690, 45.280,  1.25, "A2Ia",  802),
  S(20, "Mimosa",       "Crux",          "Cru", 12.795, -59.689, 1.25, "B0.5III",108),

  // ─── Magnitude 1.0–1.5 ───
  S(21, "Regulus",      "Leo",           "Leo", 10.140, 11.967,  1.36, "B8IVn", 24.3),
  S(22, "Adhara",       "Canis Major",   "CMa", 6.977, -28.972,  1.50, "B2II",  132),
  S(23, "Castor",       "Gemini",        "Gem", 7.577,  31.888,  1.58, "A1V",   15.8),
  S(24, "Gacrux",       "Crux",          "Cru", 12.519, -57.113, 1.63, "M3.5III",27.2),
  S(25, "Shaula",       "Scorpius",      "Sco", 17.560, -37.104, 1.62, "B2IV",  216),
  S(26, "Bellatrix",    "Orion",         "Ori", 5.419,   6.350,  1.64, "B2III", 77.3),
  S(27, "Elnath",       "Taurus",        "Tau", 5.438,  28.608,  1.65, "B7III", 40.2),
  S(28, "Miaplacidus", "Carina",         "Car", 9.220, -69.717,  1.68, "A2IV",  34.1),
  S(29, "Alnilam",      "Orion",         "Ori", 5.604,  -1.202,  1.70, "B0Ia",  411),
  S(30, "Alnair",       "Grus",          "Gru", 22.137, -46.961, 1.74, "B6V",   31.1),

  // ─── Magnitude 1.5–2.0 ───
  S(31, "Alnitak",      "Orion",         "Ori", 5.680,  -1.943,  1.77, "O9.5Ib",225),
  S(32, "Alioth",       "Ursa Major",    "UMa", 12.900, 55.960,  1.77, "A1III", 24.7),
  S(33, "Dubhe",        "Ursa Major",    "UMa", 11.062, 61.751,  1.79, "K0III", 37.7),
  S(34, "Mirfak",       "Perseus",       "Per", 3.405,  49.861,  1.79, "F5Ib",  180),
  S(35, "Wezen",        "Canis Major",   "CMa", 7.140, -26.393,  1.83, "F8Ia",  550),
  S(36, "Sargas",       "Scorpius",      "Sco", 17.622, -42.998, 1.86, "F1II",  82.0),
  S(37, "Kaus Austr.",  "Sagittarius",   "Sgr", 18.403, -34.384, 1.85, "B9.5III",44),
  S(38, "Avior",        "Carina",        "Car", 8.376, -59.510,  1.86, "K3III",  192),
  S(39, "Alkaid",       "Ursa Major",    "UMa", 13.792, 49.313,  1.86, "B3V",   32.4),
  S(40, "Menkalinan",   "Auriga",        "Aur", 5.992,  44.947,  1.90, "A2IV",  25.2),
  S(41, "Atria",        "Triangulum Australe","TrA",16.811,-69.028,1.92,"K2IIb", 127),
  S(42, "Alhena",       "Gemini",        "Gem", 6.629,  16.399,  1.93, "A1IV",  32.6),
  S(43, "Peacock",      "Pavo",          "Pav", 20.427, -56.735, 1.94, "B2IV",  55.6),
  S(44, "Polaris",      "Ursa Minor",    "UMi", 2.530,  89.264,  1.98, "F7Ib",  133),
  S(45, "Mirzam",       "Canis Major",   "CMa", 6.378, -17.956,  1.98, "B1II",  152),
  S(46, "Alphard",      "Hydra",         "Hya", 9.460,  -8.659,  1.99, "K3IIb", 54.8),

  // ─── Magnitude 2.0–2.5 ───
  S(47, "Hamal",        "Aries",         "Ari", 2.120,  23.462,  2.00, "K2III", 20.2),
  S(48, "Diphda",       "Cetus",         "Cet", 0.726, -17.987,  2.02, "K0III", 29.4),
  S(49, "Nunki",        "Sagittarius",   "Sgr", 18.921, -26.297, 2.02, "B2.5V", 69.1),
  S(50, "Menkent",      "Centaurus",     "Cen", 14.111, -36.370, 2.06, "K0III", 18.4),
  S(51, "Saiph",        "Orion",         "Ori", 5.796,  -9.670,  2.09, "B0.5Ia",198),
  S(52, "Alpheratz",    "Andromeda",     "And", 0.140,  29.091,  2.06, "B8IV",  29.7),
  S(53, "Tiaki",        "Grus",          "Gru", 22.711, -46.885, 2.10, "M5III", 52.8),
  S(54, "Kochab",       "Ursa Minor",    "UMi", 14.845, 74.156,  2.08, "K4III", 39.0),
  S(55, "Rasalhague",   "Ophiuchus",     "Oph", 17.582, 12.560,  2.07, "A5III", 14.8),
  S(56, "Algol",        "Perseus",       "Per", 3.136,  40.957,  2.12, "B8V",   28.5),
  S(57, "Almach",       "Andromeda",     "And", 2.065,  42.330,  2.17, "K3IIb", 107),
  S(58, "Denebola",     "Leo",           "Leo", 11.818, 14.572,  2.14, "A3V",   11.0),
  S(59, "Tiaki",        "Phoenix",       "Phe", 0.438, -42.306,  2.37, "K0III", 24.5),
  S(60, "Naos",         "Puppis",        "Pup", 8.059, -40.003,  2.25, "O5Iaf", 460),
  S(61, "Schedar",      "Cassiopeia",    "Cas", 0.675,  56.537,  2.24, "K0IIIa",70),
  S(62, "Caph",         "Cassiopeia",    "Cas", 0.153,  59.150,  2.27, "F2III", 16.8),
  S(63, "Eltanin",      "Draco",         "Dra", 17.943, 51.489,  2.24, "K5III", 45.0),
  S(64, "Mintaka",      "Orion",         "Ori", 5.533,  -0.299,  2.23, "O9.5II",280),
  S(65, "Sadr",         "Cygnus",        "Cyg", 20.370, 40.257,  2.23, "F8Ib",  560),
  S(66, "Dschubba",     "Scorpius",      "Sco", 16.006, -22.622, 2.32, "B0.2IV",123),
  S(67, "Larawag",      "Scorpius",      "Sco", 17.202, -43.239, 2.29, "K2IIIb",19.8),
  S(68, "Merak",        "Ursa Major",    "UMa", 11.031, 56.382,  2.37, "A1V",   24.4),
  S(69, "Enif",         "Pegasus",       "Peg", 21.736,  9.875,  2.39, "K2Ib",  211),
  S(70, "Phecda",       "Ursa Major",    "UMa", 11.897, 53.695,  2.44, "A0V",   26.1),

  // ─── Magnitude 2.5–3.2 ───
  S(71, "Scheat",       "Pegasus",       "Peg", 23.063, 28.083,  2.42, "M2III", 60.1),
  S(72, "Markab",       "Pegasus",       "Peg", 23.079, 15.205,  2.49, "B9III", 42.1),
  S(73, "Alderamin",    "Cepheus",       "Cep", 21.310, 62.585,  2.51, "A8V",   14.9),
  S(74, "Deneb Kaitos", "Cetus",         "Cet", 0.726, -17.987,  2.04, "G9III", 29.4),
  S(75, "Vindemiatrix", "Virgo",         "Vir", 13.036, 10.959,  2.83, "G8III", 31.0),
  S(76, "Zubenescham.", "Libra",         "Lib", 14.848, -16.042, 2.61, "B8V",   56.7),
  S(77, "Zubenel.",     "Libra",         "Lib", 15.284, -9.383,  2.75, "A3IV",  23.2),
  S(78, "Unukalhai",    "Serpens",       "Ser", 15.738,  6.426,  2.65, "K2III", 22.7),
  S(79, "Gienah",       "Corvus",        "Crv", 12.263, -17.542, 2.59, "B8IIIn",50.7),
  S(80, "Mizar",        "Ursa Major",    "UMa", 13.399, 54.925,  2.27, "A1V",   26.3),
  S(81, "Cor Caroli",   "Canes Venatici","CVn", 12.934, 38.318,  2.90, "A0V",   33.8),
  S(82, "Thuban",       "Draco",         "Dra", 14.073, 64.376,  3.67, "A0III", 93.4), // included as historic pole star
  S(83, "Megrez",       "Ursa Major",    "UMa", 12.257, 57.033,  3.31, "A3V",   25.0),
  S(84, "Algenib",      "Pegasus",       "Peg", 0.220,  15.184,  2.83, "B2IV",  116),
  S(85, "Algedi",       "Capricornus",   "Cap", 20.294, -12.508, 3.57, "G2Ib",  33.0),
  S(86, "Deneb Algedi", "Capricornus",   "Cap", 21.784, -16.127, 2.85, "A7III", 11.8),
  S(87, "Izar",         "Boötes",        "Boo", 14.750, 27.074,  2.70, "K0II",  64.8),
  S(88, "Sadalmelik",   "Aquarius",      "Aqr", 22.096, -0.320,  2.95, "G2Ib",  245),
  S(89, "Sadalsuud",    "Aquarius",      "Aqr", 21.526, -5.571,  2.87, "G0Ib",  186),
  S(90, "Mirach",       "Andromeda",     "And", 1.163,  35.621,  2.05, "M0III", 60.4),

  // ─── Southern showcase ───
  S(91, "Canopus",       "Carina",       "Car", 6.399, -52.696, -0.74, "F0II",  95.9),
  S(92, "Acamar",        "Eridanus",     "Eri", 2.971, -40.305,  2.88, "A4III", 49.1),
  S(93, "Ankaa",         "Phoenix",      "Phe", 0.438, -42.306,  2.37, "K0III", 24.5),
  S(94, "Suhail",        "Vela",         "Vel", 9.133, -43.432,  2.23, "K3Ib",  174),
  S(95, "Aspidiske",     "Carina",       "Car", 9.285, -59.275,  2.25, "A8Ib",  210),
  S(96, "Markeb",        "Vela",         "Vel", 9.368, -55.011,  2.50, "B2IV",  165),

  // ─── Some extra well-known ones ───
  S(97,  "Rasalgethi",  "Hercules",      "Her", 17.244, 14.390,  3.37, "M5II",  109),
  S(98,  "Kornephoros", "Hercules",      "Her", 16.504, 21.490,  2.77, "G7IIIa",45.3),
  S(99,  "Nekkar",      "Boötes",        "Boo", 15.032, 40.391,  3.50, "G8IIIa",69.3),
  S(100, "Zubenelgenubi","Libra",        "Lib", 14.848,-16.042,  2.75, "A3IV",  23.2),
  S(101, "Sabik",       "Ophiuchus",     "Oph", 17.173, -15.725, 2.43, "A2V",   26.5),
  S(102, "Yed Prior",   "Ophiuchus",     "Oph", 16.239, -3.694,  2.73, "M1III", 52.1),
  S(103, "Grafias",     "Scorpius",      "Sco", 16.091, -19.806, 2.62, "B1V",   123),
  S(104, "Lesath",      "Scorpius",      "Sco", 17.531, -37.296, 2.69, "B2IV",  176),
  S(105, "Kaus Media",  "Sagittarius",   "Sgr", 18.350, -29.828, 2.70, "K2III", 91.0),
  S(106, "Kaus Borealis","Sagittarius",  "Sgr", 18.467, -25.422, 2.81, "K1III", 23.5),
  S(107, "Ascella",     "Sagittarius",   "Sgr", 19.043, -29.880, 2.59, "A2IV",  26.7),
  S(108, "Altais",      "Draco",         "Dra", 19.209, 67.662,  3.07, "G9III", 30.6),
  S(109, "Tarazed",     "Aquila",        "Aql", 19.771, 10.613,  2.72, "K3II",  140),
  S(110, "Alshain",     "Aquila",        "Aql", 19.922,  6.407,  3.71, "G8IV",  13.7),
];
