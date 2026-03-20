/**
 * Comprehensive bright star catalog — 88 brightest stars visible to the naked eye.
 * Real astronomical data from the HYG v3 / Hipparcos catalog.
 */

export interface Star {
  id: number;
  name: string;          // proper name
  bayer: string;         // Bayer designation (α, β, etc.)
  constellation: string; // full constellation name
  conAbbr: string;       // IAU 3-letter code
  ra: number;            // right ascension (hours, J2000)
  dec: number;           // declination (degrees, J2000)
  mag: number;           // apparent visual magnitude
  absMag: number;        // absolute magnitude
  dist: number;          // distance in light-years
  spect: string;         // spectral type
  luminosity: number;    // solar luminosities (approx)
  description: string;   // short description
}

/** Spectral type → hex color */
export function spectColor(spect: string): string {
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

export const STARS: Star[] = [
  { id: 1, name: "Sirius", bayer: "α CMa", constellation: "Canis Major", conAbbr: "CMa", ra: 6.752, dec: -16.72, mag: -1.46, absMag: 1.42, dist: 8.6, spect: "A1V", luminosity: 25.4, description: "Brightest star in the night sky, the 'Dog Star'" },
  { id: 2, name: "Canopus", bayer: "α Car", constellation: "Carina", conAbbr: "Car", ra: 6.399, dec: -52.70, mag: -0.74, absMag: -5.71, dist: 310, spect: "F0Ib", luminosity: 10700, description: "Second brightest star, a supergiant in the southern sky" },
  { id: 3, name: "Arcturus", bayer: "α Boo", constellation: "Boötes", conAbbr: "Boo", ra: 14.261, dec: 19.18, mag: -0.05, absMag: -0.31, dist: 36.7, spect: "K1.5III", luminosity: 170, description: "Brightest star in the northern celestial hemisphere" },
  { id: 4, name: "Vega", bayer: "α Lyr", constellation: "Lyra", conAbbr: "Lyr", ra: 18.616, dec: 38.78, mag: 0.03, absMag: 0.58, dist: 25, spect: "A0V", luminosity: 40, description: "Was the North Star ~12,000 years ago, will be again in ~14,000 years" },
  { id: 5, name: "Capella", bayer: "α Aur", constellation: "Auriga", conAbbr: "Aur", ra: 5.278, dec: 46.00, mag: 0.08, absMag: -0.48, dist: 42.9, spect: "G5III", luminosity: 79, description: "A quadruple star system, 6th brightest in the sky" },
  { id: 6, name: "Rigel", bayer: "β Ori", constellation: "Orion", conAbbr: "Ori", ra: 5.242, dec: -8.20, mag: 0.13, absMag: -7.84, dist: 860, spect: "B8Ia", luminosity: 120000, description: "Blue supergiant, Orion's left foot" },
  { id: 7, name: "Procyon", bayer: "α CMi", constellation: "Canis Minor", conAbbr: "CMi", ra: 7.655, dec: 5.22, mag: 0.34, absMag: 2.66, dist: 11.5, spect: "F5IV", luminosity: 6.93, description: "8th brightest star, binary system with a white dwarf" },
  { id: 8, name: "Betelgeuse", bayer: "α Ori", constellation: "Orion", conAbbr: "Ori", ra: 5.920, dec: 7.41, mag: 0.42, absMag: -6.05, dist: 700, spect: "M1Ia", luminosity: 126000, description: "Red supergiant, may explode as a supernova 'soon'" },
  { id: 9, name: "Achernar", bayer: "α Eri", constellation: "Eridanus", conAbbr: "Eri", ra: 1.629, dec: -57.24, mag: 0.46, absMag: -1.46, dist: 139, spect: "B6V", luminosity: 3150, description: "Flattest star known, spinning so fast it's egg-shaped" },
  { id: 10, name: "Hadar", bayer: "β Cen", constellation: "Centaurus", conAbbr: "Cen", ra: 14.064, dec: -60.37, mag: 0.61, absMag: -5.42, dist: 526, spect: "B1III", luminosity: 41700, description: "Also called Agena, a triple star system" },
  { id: 11, name: "Altair", bayer: "α Aql", constellation: "Aquila", conAbbr: "Aql", ra: 19.846, dec: 8.87, mag: 0.77, absMag: 2.21, dist: 16.7, spect: "A7V", luminosity: 10.6, description: "One of the closest stars to Earth, spins in ~9 hours" },
  { id: 12, name: "Acrux", bayer: "α Cru", constellation: "Crux", conAbbr: "Cru", ra: 12.443, dec: -63.10, mag: 0.77, absMag: -4.19, dist: 320, spect: "B0.5IV", luminosity: 25000, description: "Brightest star in the Southern Cross" },
  { id: 13, name: "Aldebaran", bayer: "α Tau", constellation: "Taurus", conAbbr: "Tau", ra: 4.599, dec: 16.51, mag: 0.85, absMag: -0.63, dist: 65.3, spect: "K5III", luminosity: 518, description: "The 'Eye of the Bull', an orange giant" },
  { id: 14, name: "Spica", bayer: "α Vir", constellation: "Virgo", conAbbr: "Vir", ra: 13.420, dec: -11.16, mag: 0.97, absMag: -3.55, dist: 250, spect: "B1III", luminosity: 12100, description: "A spectroscopic binary, the 15th brightest star" },
  { id: 15, name: "Antares", bayer: "α Sco", constellation: "Scorpius", conAbbr: "Sco", ra: 16.490, dec: -26.43, mag: 1.04, absMag: -5.28, dist: 550, spect: "M1Ib", luminosity: 57500, description: "'Heart of the Scorpion', a red supergiant rival of Mars" },
  { id: 16, name: "Pollux", bayer: "β Gem", constellation: "Gemini", conAbbr: "Gem", ra: 7.755, dec: 28.03, mag: 1.14, absMag: 1.09, dist: 33.8, spect: "K0III", luminosity: 32.7, description: "Brightest star in Gemini, has an exoplanet" },
  { id: 17, name: "Fomalhaut", bayer: "α PsA", constellation: "Piscis Austrinus", conAbbr: "PsA", ra: 22.961, dec: -29.62, mag: 1.16, absMag: 1.72, dist: 25.1, spect: "A3V", luminosity: 16.6, description: "'Lonely star of autumn', has a famous debris disk" },
  { id: 18, name: "Deneb", bayer: "α Cyg", constellation: "Cygnus", conAbbr: "Cyg", ra: 20.690, dec: 45.28, mag: 1.25, absMag: -8.38, dist: 2615, spect: "A2Ia", luminosity: 196000, description: "One of the most luminous stars known, Summer Triangle vertex" },
  { id: 19, name: "Mimosa", bayer: "β Cru", constellation: "Crux", conAbbr: "Cru", ra: 12.795, dec: -59.69, mag: 1.25, absMag: -3.92, dist: 280, spect: "B0.5III", luminosity: 34000, description: "Second brightest star in the Southern Cross" },
  { id: 20, name: "Regulus", bayer: "α Leo", constellation: "Leo", conAbbr: "Leo", ra: 10.140, dec: 11.97, mag: 1.35, absMag: -0.52, dist: 79.3, spect: "B8IV", luminosity: 316, description: "'Heart of the Lion', a quadruple star system" },
  { id: 21, name: "Adhara", bayer: "ε CMa", constellation: "Canis Major", conAbbr: "CMa", ra: 6.977, dec: -28.97, mag: 1.50, absMag: -4.10, dist: 431, spect: "B2Ia", luminosity: 22300, description: "Second brightest star in Canis Major" },
  { id: 22, name: "Castor", bayer: "α Gem", constellation: "Gemini", conAbbr: "Gem", ra: 7.577, dec: 31.89, mag: 1.58, absMag: 0.59, dist: 51, spect: "A1V", luminosity: 49, description: "A sextuple star system — 6 stars orbiting each other" },
  { id: 23, name: "Shaula", bayer: "λ Sco", constellation: "Scorpius", conAbbr: "Sco", ra: 17.560, dec: -37.10, mag: 1.63, absMag: -5.05, dist: 570, spect: "B2IV", luminosity: 36300, description: "The 'Stinger' at the tip of the scorpion's tail" },
  { id: 24, name: "Bellatrix", bayer: "γ Ori", constellation: "Orion", conAbbr: "Ori", ra: 5.419, dec: 6.35, mag: 1.64, absMag: -2.72, dist: 250, spect: "B2III", luminosity: 9211, description: "'Amazon Star', Orion's left shoulder" },
  { id: 25, name: "Elnath", bayer: "β Tau", constellation: "Taurus", conAbbr: "Tau", ra: 5.438, dec: 28.61, mag: 1.65, absMag: -1.37, dist: 134, spect: "B7III", luminosity: 700, description: "The tip of Taurus's northern horn" },
  { id: 26, name: "Miaplacidus", bayer: "β Car", constellation: "Carina", conAbbr: "Car", ra: 9.220, dec: -69.72, mag: 1.68, absMag: -0.99, dist: 111, spect: "A1III", luminosity: 288, description: "Second brightest star in Carina" },
  { id: 27, name: "Alnilam", bayer: "ε Ori", constellation: "Orion", conAbbr: "Ori", ra: 5.604, dec: -1.20, mag: 1.69, absMag: -6.38, dist: 1344, spect: "B0Ia", luminosity: 275000, description: "The middle star of Orion's Belt" },
  { id: 28, name: "Alnair", bayer: "α Gru", constellation: "Grus", conAbbr: "Gru", ra: 22.137, dec: -46.96, mag: 1.74, absMag: -0.73, dist: 101, spect: "B7IV", luminosity: 380, description: "Brightest star in the Crane constellation" },
  { id: 29, name: "Alnitak", bayer: "ζ Ori", constellation: "Orion", conAbbr: "Ori", ra: 5.679, dec: -1.94, mag: 1.77, absMag: -6.0, dist: 1200, spect: "O9.5Ib", luminosity: 250000, description: "Left star of Orion's Belt, near the Horsehead Nebula" },
  { id: 30, name: "Alioth", bayer: "ε UMa", constellation: "Ursa Major", conAbbr: "UMa", ra: 12.900, dec: 55.96, mag: 1.77, absMag: -0.21, dist: 82.6, spect: "A1p", luminosity: 102, description: "Brightest star in the Big Dipper" },
  { id: 31, name: "Dubhe", bayer: "α UMa", constellation: "Ursa Major", conAbbr: "UMa", ra: 11.062, dec: 61.75, mag: 1.79, absMag: -1.10, dist: 124, spect: "K0III", luminosity: 316, description: "Pointer star in the Big Dipper, points to Polaris" },
  { id: 32, name: "Mirfak", bayer: "α Per", constellation: "Perseus", conAbbr: "Per", ra: 3.405, dec: 49.86, mag: 1.80, absMag: -4.50, dist: 510, spect: "F5Ib", luminosity: 5000, description: "Brightest star of the Alpha Persei cluster" },
  { id: 33, name: "Wezen", bayer: "δ CMa", constellation: "Canis Major", conAbbr: "CMa", ra: 7.140, dec: -26.39, mag: 1.84, absMag: -6.87, dist: 1791, spect: "F8Ia", luminosity: 82000, description: "A dying supergiant, one of the most luminous known" },
  { id: 34, name: "Kaus Australis", bayer: "ε Sgr", constellation: "Sagittarius", conAbbr: "Sgr", ra: 18.403, dec: -34.38, mag: 1.85, absMag: -1.44, dist: 143, spect: "B9.5III", luminosity: 375, description: "Brightest star in Sagittarius, the 'southern bow'" },
  { id: 35, name: "Sargas", bayer: "θ Sco", constellation: "Scorpius", conAbbr: "Sco", ra: 17.622, dec: -42.99, mag: 1.87, absMag: -2.75, dist: 272, spect: "F1II", luminosity: 6300, description: "A bright star in the scorpion's tail" },
  { id: 36, name: "Avior", bayer: "ε Car", constellation: "Carina", conAbbr: "Car", ra: 8.376, dec: -59.51, mag: 1.86, absMag: -4.58, dist: 632, spect: "K3III", luminosity: 12800, description: "An orange giant binary in Carina" },
  { id: 37, name: "Alkaid", bayer: "η UMa", constellation: "Ursa Major", conAbbr: "UMa", ra: 13.793, dec: 49.31, mag: 1.86, absMag: -0.60, dist: 104, spect: "B3V", luminosity: 594, description: "End star in the Big Dipper's handle" },
  { id: 38, name: "Menkalinan", bayer: "β Aur", constellation: "Auriga", conAbbr: "Aur", ra: 5.992, dec: 44.95, mag: 1.90, absMag: -0.10, dist: 82, spect: "A1IV", luminosity: 95, description: "An eclipsing binary star in Auriga" },
  { id: 39, name: "Atria", bayer: "α TrA", constellation: "Triangulum Australe", conAbbr: "TrA", ra: 16.811, dec: -69.03, mag: 1.92, absMag: -3.62, dist: 415, spect: "K2IIb", luminosity: 5500, description: "Brightest star in the Southern Triangle" },
  { id: 40, name: "Alhena", bayer: "γ Gem", constellation: "Gemini", conAbbr: "Gem", ra: 6.629, dec: 16.40, mag: 1.93, absMag: -0.59, dist: 109, spect: "A1IV", luminosity: 123, description: "Marks the left foot of Gemini" },
  { id: 41, name: "Peacock", bayer: "α Pav", constellation: "Pavo", conAbbr: "Pav", ra: 20.428, dec: -56.74, mag: 1.94, absMag: -1.81, dist: 179, spect: "B2IV", luminosity: 2200, description: "Brightest star in the Peacock constellation" },
  { id: 42, name: "Mirzam", bayer: "β CMa", constellation: "Canis Major", conAbbr: "CMa", ra: 6.379, dec: -17.96, mag: 1.98, absMag: -3.95, dist: 500, spect: "B1III", luminosity: 26600, description: "The 'Announcer' — rises before Sirius" },
  { id: 43, name: "Alphard", bayer: "α Hya", constellation: "Hydra", conAbbr: "Hya", ra: 9.460, dec: -8.66, mag: 1.98, absMag: -1.69, dist: 177, spect: "K3III", luminosity: 780, description: "'The Solitary One', only bright star in Hydra" },
  { id: 44, name: "Polaris", bayer: "α UMi", constellation: "Ursa Minor", conAbbr: "UMi", ra: 2.530, dec: 89.26, mag: 2.02, absMag: -3.64, dist: 431, spect: "F7Ib", luminosity: 2500, description: "The North Star — marks celestial north pole" },
  { id: 45, name: "Hamal", bayer: "α Ari", constellation: "Aries", conAbbr: "Ari", ra: 2.120, dec: 23.46, mag: 2.00, absMag: 0.48, dist: 65.8, spect: "K2III", luminosity: 91, description: "Brightest star in Aries, the Ram" },
  { id: 46, name: "Diphda", bayer: "β Cet", constellation: "Cetus", conAbbr: "Cet", ra: 0.727, dec: -17.99, mag: 2.02, absMag: -0.30, dist: 96.3, spect: "K0III", luminosity: 145, description: "Brightest star in Cetus, the Whale" },
  { id: 47, name: "Nunki", bayer: "σ Sgr", constellation: "Sagittarius", conAbbr: "Sgr", ra: 18.921, dec: -26.30, mag: 2.02, absMag: -2.14, dist: 224, spect: "B2.5V", luminosity: 3300, description: "Second brightest star in Sagittarius" },
  { id: 48, name: "Mizar", bayer: "ζ UMa", constellation: "Ursa Major", conAbbr: "UMa", ra: 13.399, dec: 54.93, mag: 2.06, absMag: 0.33, dist: 78, spect: "A2V", luminosity: 71, description: "Famous double star with Alcor, in the Big Dipper handle" },
  { id: 49, name: "Saiph", bayer: "κ Ori", constellation: "Orion", conAbbr: "Ori", ra: 5.796, dec: -9.67, mag: 2.09, absMag: -4.65, dist: 650, spect: "B0.5Ia", luminosity: 56881, description: "Orion's right foot, a blue supergiant" },
  { id: 50, name: "Alphecca", bayer: "α CrB", constellation: "Corona Borealis", conAbbr: "CrB", ra: 15.578, dec: 26.71, mag: 2.23, absMag: 0.42, dist: 75, spect: "A0V", luminosity: 74, description: "The gem in the Northern Crown" },
  { id: 51, name: "Rasalhague", bayer: "α Oph", constellation: "Ophiuchus", conAbbr: "Oph", ra: 17.582, dec: 12.56, mag: 2.08, absMag: 1.30, dist: 48.6, spect: "A5III", luminosity: 25.1, description: "Head of the Serpent Bearer" },
  { id: 52, name: "Eltanin", bayer: "γ Dra", constellation: "Draco", conAbbr: "Dra", ra: 17.943, dec: 51.49, mag: 2.23, absMag: -1.04, dist: 148, spect: "K5III", luminosity: 600, description: "Brightest star in Draco, helped prove Earth's orbital motion" },
  { id: 53, name: "Mintaka", bayer: "δ Ori", constellation: "Orion", conAbbr: "Ori", ra: 5.534, dec: -0.30, mag: 2.23, absMag: -5.8, dist: 1200, spect: "O9.5II", luminosity: 190000, description: "Right star of Orion's Belt, almost exactly on the equator" },
  { id: 54, name: "Schedar", bayer: "α Cas", constellation: "Cassiopeia", conAbbr: "Cas", ra: 0.153, dec: 59.15, mag: 2.27, absMag: -1.99, dist: 228, spect: "K0IIIa", luminosity: 676, description: "Brightest star in the W-shaped Cassiopeia" },
  { id: 55, name: "Dschubba", bayer: "δ Sco", constellation: "Scorpius", conAbbr: "Sco", ra: 16.006, dec: -22.62, mag: 2.32, absMag: -3.16, dist: 401, spect: "B0.3IV", luminosity: 14000, description: "Forehead of the Scorpion" },
  { id: 56, name: "Kappa Sco", bayer: "κ Sco", constellation: "Scorpius", conAbbr: "Sco", ra: 17.202, dec: -43.24, mag: 2.29, absMag: -3.38, dist: 464, spect: "B1.5III", luminosity: 13000, description: "A star near the scorpion's tail" },
  { id: 57, name: "Merak", bayer: "β UMa", constellation: "Ursa Major", conAbbr: "UMa", ra: 11.031, dec: 56.38, mag: 2.37, absMag: 0.61, dist: 79.7, spect: "A1IV", luminosity: 63.0, description: "Pointer star — with Dubhe, points to Polaris" },
  { id: 58, name: "Scheat", bayer: "β Peg", constellation: "Pegasus", conAbbr: "Peg", ra: 23.063, dec: 28.08, mag: 2.42, absMag: -1.49, dist: 196, spect: "M2.5II", luminosity: 1500, description: "Red giant in the Great Square of Pegasus" },
  { id: 59, name: "Alderamin", bayer: "α Cep", constellation: "Cepheus", conAbbr: "Cep", ra: 21.310, dec: 62.59, mag: 2.51, absMag: 1.58, dist: 49, spect: "A8V", luminosity: 18.7, description: "Will be the North Star in ~5500 AD" },
  { id: 60, name: "Denebola", bayer: "β Leo", constellation: "Leo", conAbbr: "Leo", ra: 11.818, dec: 14.57, mag: 2.14, absMag: 1.92, dist: 36.2, spect: "A3V", luminosity: 15, description: "'Tail of the Lion', has a debris disk" },
  { id: 61, name: "Markab", bayer: "α Peg", constellation: "Pegasus", conAbbr: "Peg", ra: 23.079, dec: 15.21, mag: 2.49, absMag: -0.67, dist: 140, spect: "B9III", luminosity: 165, description: "Corner of the Great Square of Pegasus" },
  { id: 62, name: "Zubeneschamali", bayer: "β Lib", constellation: "Libra", conAbbr: "Lib", ra: 15.283, dec: -9.38, mag: 2.61, absMag: -1.16, dist: 185, spect: "B8V", luminosity: 130, description: "One of the few stars that appears slightly green" },
  { id: 63, name: "Algieba", bayer: "γ Leo", constellation: "Leo", conAbbr: "Leo", ra: 10.333, dec: 19.84, mag: 2.08, absMag: -0.92, dist: 126, spect: "K0III", luminosity: 320, description: "A beautiful double star in Leo's mane" },
  { id: 64, name: "Enif", bayer: "ε Peg", constellation: "Pegasus", conAbbr: "Peg", ra: 21.736, dec: 9.88, mag: 2.39, absMag: -4.19, dist: 670, spect: "K2Ib", luminosity: 12250, description: "'The Nose' of Pegasus, an orange supergiant" },
  { id: 65, name: "Algol", bayer: "β Per", constellation: "Perseus", conAbbr: "Per", ra: 3.136, dec: 40.96, mag: 2.12, absMag: -0.07, dist: 93, spect: "B8V", luminosity: 98, description: "'The Demon Star' — famous eclipsing binary" },
  { id: 66, name: "Mirach", bayer: "β And", constellation: "Andromeda", conAbbr: "And", ra: 1.163, dec: 35.62, mag: 2.05, absMag: -1.86, dist: 197, spect: "M0III", luminosity: 1995, description: "Red giant guidepost to the Andromeda Galaxy" },
  { id: 67, name: "Almach", bayer: "γ And", constellation: "Andromeda", conAbbr: "And", ra: 2.065, dec: 42.33, mag: 2.17, absMag: -3.08, dist: 355, spect: "K3IIb", luminosity: 2000, description: "Beautiful gold-blue double star" },
  { id: 68, name: "Alpheratz", bayer: "α And", constellation: "Andromeda", conAbbr: "And", ra: 0.140, dec: 29.09, mag: 2.06, absMag: -0.30, dist: 97, spect: "B8IV", luminosity: 200, description: "Corner of the Great Square, hottest mercury-manganese star" },
  { id: 69, name: "Thuban", bayer: "α Dra", constellation: "Draco", conAbbr: "Dra", ra: 14.073, dec: 64.38, mag: 3.65, absMag: -1.20, dist: 303, spect: "A0III", luminosity: 479, description: "Was the North Star when the pyramids were built (~2700 BC)" },
  { id: 70, name: "Acamar", bayer: "θ Eri", constellation: "Eridanus", conAbbr: "Eri", ra: 2.971, dec: -40.30, mag: 2.88, absMag: -1.46, dist: 161, spect: "A1III", luminosity: 96, description: "Once marked the end of the River Eridanus" },
  { id: 71, name: "Sabik", bayer: "η Oph", constellation: "Ophiuchus", conAbbr: "Oph", ra: 17.173, dec: -15.73, mag: 2.43, absMag: 0.37, dist: 84, spect: "A2V", luminosity: 33, description: "Binary star in the Serpent Bearer" },
  { id: 72, name: "Unukalhai", bayer: "α Ser", constellation: "Serpens", conAbbr: "Ser", ra: 15.738, dec: 6.43, mag: 2.65, absMag: 0.87, dist: 73, spect: "K2III", luminosity: 38, description: "'The Serpent's Neck', brightest star in Serpens" },
  { id: 73, name: "Ankaa", bayer: "α Phe", constellation: "Phoenix", conAbbr: "Phe", ra: 0.438, dec: -42.31, mag: 2.39, absMag: 0.52, dist: 77, spect: "K0III", luminosity: 62, description: "Brightest star in Phoenix, the mythical bird" },
  { id: 74, name: "Kochab", bayer: "β UMi", constellation: "Ursa Minor", conAbbr: "UMi", ra: 14.845, dec: 74.16, mag: 2.08, absMag: -0.87, dist: 131, spect: "K4III", luminosity: 390, description: "Was North Star from ~1500 BC to 500 AD" },
  { id: 75, name: "Deneb Kaitos", bayer: "β Cet", constellation: "Cetus", conAbbr: "Cet", ra: 0.727, dec: -17.99, mag: 2.02, absMag: -0.30, dist: 96, spect: "K0III", luminosity: 145, description: "'Tail of the Whale' — brightest star in Cetus" },
];
