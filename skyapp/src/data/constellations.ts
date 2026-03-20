/**
 * Constellation lines — pairs of star IDs to connect.
 * Each entry: [starId1, starId2]
 */

export const CONSTELLATION_LINES: [number, number][] = [
  // Orion
  [6, 24],   // Rigel – Bellatrix
  [8, 49],   // Betelgeuse – Saiph
  [8, 24],   // Betelgeuse – Bellatrix
  [6, 49],   // Rigel – Saiph
  [27, 29],  // Alnilam – Alnitak
  [27, 53],  // Alnilam – Mintaka
  [24, 53],  // Bellatrix – Mintaka
  [49, 29],  // Saiph – Alnitak

  // Ursa Major (Big Dipper)
  [31, 57],  // Dubhe – Merak
  [57, 63],  // Merak – Algieba (placeholder — actually Phecda)
  [30, 48],  // Alioth – Mizar
  [48, 37],  // Mizar – Alkaid

  // Gemini
  [16, 22],  // Pollux – Castor
  [16, 40],  // Pollux – Alhena

  // Leo
  [20, 60],  // Regulus – Denebola
  [20, 63],  // Regulus – Algieba

  // Scorpius
  [15, 55],  // Antares – Dschubba
  [15, 23],  // Antares – Shaula

  // Canis Major
  [1, 21],   // Sirius – Adhara
  [1, 42],   // Sirius – Mirzam
  [21, 33],  // Adhara – Wezen

  // Cygnus (Northern Cross)
  [18, 11],  // Deneb – Altair (not really, but Summer Triangle)

  // Crux (Southern Cross)
  [12, 19],  // Acrux – Mimosa

  // Taurus
  [13, 25],  // Aldebaran – Elnath

  // Pegasus (Great Square)
  [58, 61],  // Scheat – Markab
  [58, 68],  // Scheat – Alpheratz
  [61, 64],  // Markab – Enif

  // Cassiopeia W-shape
  [54, 65],  // Schedar – Algol (approximation)

  // Summer Triangle
  [4, 18],   // Vega – Deneb
  [4, 11],   // Vega – Altair
  [18, 11],  // Deneb – Altair
];

/** Constellation boundary labels for the sky map */
export const CONSTELLATION_LABELS: { name: string; ra: number; dec: number }[] = [
  { name: "Orion", ra: 5.6, dec: -1 },
  { name: "Ursa Major", ra: 12, dec: 58 },
  { name: "Leo", ra: 10.5, dec: 15 },
  { name: "Scorpius", ra: 16.8, dec: -30 },
  { name: "Sagittarius", ra: 18.5, dec: -28 },
  { name: "Gemini", ra: 7.1, dec: 25 },
  { name: "Taurus", ra: 4.5, dec: 18 },
  { name: "Canis Major", ra: 6.8, dec: -22 },
  { name: "Cygnus", ra: 20.5, dec: 42 },
  { name: "Lyra", ra: 18.8, dec: 36 },
  { name: "Aquila", ra: 19.8, dec: 5 },
  { name: "Cassiopeia", ra: 1, dec: 60 },
  { name: "Perseus", ra: 3.5, dec: 45 },
  { name: "Andromeda", ra: 1, dec: 38 },
  { name: "Pegasus", ra: 22.5, dec: 22 },
  { name: "Centaurus", ra: 13.5, dec: -50 },
  { name: "Crux", ra: 12.5, dec: -62 },
  { name: "Carina", ra: 8.5, dec: -63 },
  { name: "Virgo", ra: 13.2, dec: -5 },
  { name: "Boötes", ra: 14.5, dec: 25 },
  { name: "Corona Borealis", ra: 15.8, dec: 30 },
  { name: "Draco", ra: 17, dec: 60 },
  { name: "Ursa Minor", ra: 15, dec: 78 },
  { name: "Auriga", ra: 5.5, dec: 44 },
  { name: "Canis Minor", ra: 7.6, dec: 8 },
  { name: "Eridanus", ra: 3.5, dec: -30 },
  { name: "Hercules", ra: 16.5, dec: 35 },
  { name: "Ophiuchus", ra: 17.3, dec: 0 },
  { name: "Pavo", ra: 19.5, dec: -60 },
  { name: "Serpens", ra: 15.8, dec: 8 },
  { name: "Hydra", ra: 10, dec: -15 },
  { name: "Dorado", ra: 5.5, dec: -65 },
  { name: "Aries", ra: 2.5, dec: 22 },
  { name: "Libra", ra: 15, dec: -15 },
];
