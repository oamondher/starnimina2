/**
 * Demo / guest star data for users who don't have a registration code.
 * A curated set of famous stars to showcase the experience.
 */

export type DemoStar = {
  id: string;
  name: string;
  properName: string;
  constellation: string;
  ra: number;
  dec: number;
  mag: number;
  dist: number;
  spect: string;
  description: string;
  funFact: string;
};

export const DEMO_STARS: DemoStar[] = [
  {
    id: "sirius",
    name: "Sirius",
    properName: "Alpha Canis Majoris",
    constellation: "Canis Major",
    ra: 6.752,
    dec: -16.716,
    mag: -1.46,
    dist: 2.64,
    spect: "A1V",
    description: "The brightest star in the night sky. Its name means 'glowing' or 'scorching' in Greek.",
    funFact: "Sirius is actually a binary star system — Sirius B is a white dwarf the size of Earth!",
  },
  {
    id: "polaris",
    name: "Polaris",
    properName: "Alpha Ursae Minoris",
    constellation: "Ursa Minor",
    ra: 2.530,
    dec: 89.264,
    mag: 1.98,
    dist: 133,
    spect: "F7Ib",
    description: "The North Star. Used for navigation for thousands of years.",
    funFact: "Polaris is actually a triple star system and a Cepheid variable — it pulsates!",
  },
  {
    id: "betelgeuse",
    name: "Betelgeuse",
    properName: "Alpha Orionis",
    constellation: "Orion",
    ra: 5.919,
    dec: 7.407,
    mag: 0.42,
    dist: 197,
    spect: "M2Iab",
    description: "A red supergiant that could explode as a supernova any day (astronomically speaking).",
    funFact: "If placed at our Sun's position, its surface would extend past Jupiter's orbit!",
  },
  {
    id: "vega",
    name: "Vega",
    properName: "Alpha Lyrae",
    constellation: "Lyra",
    ra: 18.616,
    dec: 38.784,
    mag: 0.03,
    dist: 7.68,
    spect: "A0V",
    description: "One of the brightest stars and part of the Summer Triangle asterism.",
    funFact: "Vega was the North Star ~12,000 years ago and will be again in ~13,700 years!",
  },
  {
    id: "antares",
    name: "Antares",
    properName: "Alpha Scorpii",
    constellation: "Scorpius",
    ra: 16.490,
    dec: -26.432,
    mag: 1.09,
    dist: 170,
    spect: "M1Ib",
    description: "The 'heart of the scorpion'. Its name means 'rival of Mars' due to its red color.",
    funFact: "Antares is so large that if it replaced the Sun, it would engulf Mars!",
  },
  {
    id: "rigel",
    name: "Rigel",
    properName: "Beta Orionis",
    constellation: "Orion",
    ra: 5.242,
    dec: -8.202,
    mag: 0.13,
    dist: 264,
    spect: "B8Ia",
    description: "A blue supergiant that marks Orion's left foot. One of the most luminous stars visible.",
    funFact: "Rigel shines with ~120,000 times the luminosity of our Sun!",
  },
  {
    id: "aldebaran",
    name: "Aldebaran",
    properName: "Alpha Tauri",
    constellation: "Taurus",
    ra: 4.599,
    dec: 16.509,
    mag: 0.86,
    dist: 20.4,
    spect: "K5III",
    description: "The 'eye of the bull' in Taurus. An orange giant star.",
    funFact: "Pioneer 10 is heading towards Aldebaran — it'll arrive in about 2 million years!",
  },
  {
    id: "deneb",
    name: "Deneb",
    properName: "Alpha Cygni",
    constellation: "Cygnus",
    ra: 20.690,
    dec: 45.280,
    mag: 1.25,
    dist: 802,
    spect: "A2Ia",
    description: "The tail of the swan in Cygnus. Part of the Summer Triangle.",
    funFact: "Deneb is one of the most distant stars visible to the naked eye — ~2,600 light-years away!",
  },
];
