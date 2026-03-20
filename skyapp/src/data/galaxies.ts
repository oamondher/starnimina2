/**
 * Deep sky objects — galaxies, nebulae, and star clusters.
 * Real data for an immersive sky experience.
 */

export interface DeepSkyObject {
  id: number;
  name: string;           // catalog designation
  commonName: string;     // popular name
  type: "galaxy" | "nebula" | "cluster" | "planetary";
  ra: number;             // right ascension (hours)
  dec: number;            // declination (degrees)
  mag: number;            // apparent magnitude
  size: number;           // angular size in arcminutes
  dist: string;           // distance (human-readable)
  constellation: string;
  description: string;
}

export const DEEP_SKY_OBJECTS: DeepSkyObject[] = [
  // ─── GALAXIES ───
  { id: 1, name: "M31", commonName: "Andromeda Galaxy", type: "galaxy", ra: 0.712, dec: 41.27, mag: 3.4, size: 178, dist: "2.5 million ly", constellation: "Andromeda", description: "Nearest large galaxy to the Milky Way. Visible to the naked eye. Will merge with our galaxy in ~4.5 billion years." },
  { id: 2, name: "M33", commonName: "Triangulum Galaxy", type: "galaxy", ra: 1.564, dec: 30.66, mag: 5.7, size: 73, dist: "2.73 million ly", constellation: "Triangulum", description: "Third largest galaxy in our Local Group, a spiral galaxy." },
  { id: 3, name: "M51", commonName: "Whirlpool Galaxy", type: "galaxy", ra: 13.498, dec: 47.20, mag: 8.4, size: 11, dist: "23 million ly", constellation: "Canes Venatici", description: "Classic face-on spiral galaxy interacting with a smaller companion." },
  { id: 4, name: "M81", commonName: "Bode's Galaxy", type: "galaxy", ra: 9.926, dec: 69.07, mag: 6.9, size: 27, dist: "11.8 million ly", constellation: "Ursa Major", description: "Grand design spiral galaxy, one of the brightest in the night sky." },
  { id: 5, name: "M82", commonName: "Cigar Galaxy", type: "galaxy", ra: 9.926, dec: 69.68, mag: 8.4, size: 11, dist: "11.4 million ly", constellation: "Ursa Major", description: "Starburst galaxy near M81, undergoing intense star formation." },
  { id: 6, name: "M104", commonName: "Sombrero Galaxy", type: "galaxy", ra: 12.666, dec: -11.62, mag: 8.0, size: 9, dist: "29.3 million ly", constellation: "Virgo", description: "Distinctive hat shape with a prominent dust lane and bright nucleus." },
  { id: 7, name: "NGC 253", commonName: "Sculptor Galaxy", type: "galaxy", ra: 0.793, dec: -25.29, mag: 7.1, size: 28, dist: "11.4 million ly", constellation: "Sculptor", description: "One of the brightest edge-on spirals, a starburst galaxy." },
  { id: 8, name: "M87", commonName: "Virgo A", type: "galaxy", ra: 12.514, dec: 12.39, mag: 8.6, size: 8, dist: "53.5 million ly", constellation: "Virgo", description: "Giant elliptical galaxy hosting the first photographed black hole (2019)." },
  { id: 9, name: "LMC", commonName: "Large Magellanic Cloud", type: "galaxy", ra: 5.392, dec: -69.76, mag: 0.9, size: 650, dist: "160,000 ly", constellation: "Dorado", description: "Satellite galaxy of the Milky Way, visible from southern hemisphere." },
  { id: 10, name: "SMC", commonName: "Small Magellanic Cloud", type: "galaxy", ra: 0.877, dec: -72.80, mag: 2.7, size: 320, dist: "200,000 ly", constellation: "Tucana", description: "Smaller companion to the LMC, a dwarf irregular galaxy." },

  // ─── NEBULAE ───
  { id: 11, name: "M42", commonName: "Orion Nebula", type: "nebula", ra: 5.588, dec: -5.39, mag: 4.0, size: 85, dist: "1,344 ly", constellation: "Orion", description: "The most famous nebula, a stellar nursery visible to the naked eye in Orion's sword." },
  { id: 12, name: "M1", commonName: "Crab Nebula", type: "nebula", ra: 5.576, dec: 22.01, mag: 8.4, size: 7, dist: "6,500 ly", constellation: "Taurus", description: "Supernova remnant from 1054 AD, hosts a pulsar spinning 30× per second." },
  { id: 13, name: "M8", commonName: "Lagoon Nebula", type: "nebula", ra: 18.063, dec: -24.38, mag: 6.0, size: 90, dist: "5,200 ly", constellation: "Sagittarius", description: "Giant emission nebula, one of the few star-forming regions visible to the naked eye." },
  { id: 14, name: "M20", commonName: "Trifid Nebula", type: "nebula", ra: 18.036, dec: -23.03, mag: 6.3, size: 28, dist: "5,200 ly", constellation: "Sagittarius", description: "Unusual combination of emission, reflection, and dark nebula divided by dust lanes." },
  { id: 15, name: "M17", commonName: "Omega Nebula", type: "nebula", ra: 18.348, dec: -16.18, mag: 6.0, size: 46, dist: "5,500 ly", constellation: "Sagittarius", description: "Also called the Swan Nebula, one of the brightest star-forming regions." },
  { id: 16, name: "NGC 7000", commonName: "North America Nebula", type: "nebula", ra: 20.978, dec: 44.53, mag: 4.0, size: 120, dist: "2,590 ly", constellation: "Cygnus", description: "Named for its shape resembling the continent of North America." },
  { id: 17, name: "IC 434", commonName: "Horsehead Nebula", type: "nebula", ra: 5.682, dec: -2.46, mag: 6.8, size: 8, dist: "1,500 ly", constellation: "Orion", description: "Iconic dark nebula shaped like a horse's head silhouetted against red emission." },
  { id: 18, name: "M16", commonName: "Eagle Nebula", type: "nebula", ra: 18.314, dec: -13.79, mag: 6.0, size: 35, dist: "7,000 ly", constellation: "Serpens", description: "Home of the famous 'Pillars of Creation' — towering columns of gas and dust." },
  { id: 19, name: "NGC 3372", commonName: "Carina Nebula", type: "nebula", ra: 10.750, dec: -59.87, mag: 1.0, size: 120, dist: "8,500 ly", constellation: "Carina", description: "One of the largest nebulae, home to Eta Carinae — a hypergiant star." },

  // ─── PLANETARY NEBULAE ───
  { id: 20, name: "M57", commonName: "Ring Nebula", type: "planetary", ra: 18.893, dec: 33.03, mag: 8.8, size: 2.5, dist: "2,283 ly", constellation: "Lyra", description: "Famous planetary nebula near Vega, a dying star shedding its outer layers." },
  { id: 21, name: "M27", commonName: "Dumbbell Nebula", type: "planetary", ra: 19.994, dec: 22.72, mag: 7.4, size: 8, dist: "1,360 ly", constellation: "Vulpecula", description: "First planetary nebula ever discovered (1764), resembles a dumbbell." },
  { id: 22, name: "NGC 7293", commonName: "Helix Nebula", type: "planetary", ra: 22.497, dec: -20.84, mag: 7.6, size: 25, dist: "655 ly", constellation: "Aquarius", description: "The 'Eye of God' — closest large planetary nebula to Earth." },

  // ─── STAR CLUSTERS ───
  { id: 23, name: "M45", commonName: "Pleiades", type: "cluster", ra: 3.791, dec: 24.11, mag: 1.6, size: 110, dist: "444 ly", constellation: "Taurus", description: "The Seven Sisters — most famous open cluster, visible to the naked eye." },
  { id: 24, name: "M44", commonName: "Beehive Cluster", type: "cluster", ra: 8.670, dec: 19.67, mag: 3.7, size: 95, dist: "577 ly", constellation: "Cancer", description: "Also called Praesepe, a large nearby open cluster." },
  { id: 25, name: "M13", commonName: "Hercules Cluster", type: "cluster", ra: 16.695, dec: 36.46, mag: 5.8, size: 20, dist: "22,200 ly", constellation: "Hercules", description: "Best globular cluster in the northern sky, contains 300,000+ stars." },
  { id: 26, name: "47 Tuc", commonName: "47 Tucanae", type: "cluster", ra: 0.401, dec: -72.08, mag: 4.9, size: 31, dist: "13,000 ly", constellation: "Tucana", description: "Second brightest globular cluster, near the Small Magellanic Cloud." },
  { id: 27, name: "Omega Cen", commonName: "Omega Centauri", type: "cluster", ra: 13.447, dec: -47.48, mag: 3.9, size: 36, dist: "15,800 ly", constellation: "Centaurus", description: "Largest and brightest globular cluster — may be a captured dwarf galaxy nucleus." },
  { id: 28, name: "NGC 869/884", commonName: "Double Cluster", type: "cluster", ra: 2.336, dec: 57.13, mag: 3.7, size: 60, dist: "7,500 ly", constellation: "Perseus", description: "Stunning pair of open clusters visible to the naked eye." },
  { id: 29, name: "M7", commonName: "Ptolemy's Cluster", type: "cluster", ra: 17.898, dec: -34.82, mag: 3.3, size: 80, dist: "980 ly", constellation: "Scorpius", description: "Known since antiquity, recorded by Ptolemy in 130 AD." },
  { id: 30, name: "Hyades", commonName: "Hyades Cluster", type: "cluster", ra: 4.478, dec: 15.87, mag: 0.5, size: 330, dist: "153 ly", constellation: "Taurus", description: "Nearest open cluster to Earth, forms the V-shape of Taurus's face." },
];
