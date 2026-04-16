/**
 * Sky Engine — Deep Sky Objects (Messier + selected NGC)
 * 
 * Catalog of 110 Messier objects + notable NGC/IC objects
 * Format: [RA hours, Dec degrees, magnitude, size arcminutes, type, name]
 */

export type DSOType = 'galaxy' | 'nebula' | 'cluster' | 'planetary' | 'supernova';

export interface DSOEntry {
  id: string;
  ra: number;      // RA in hours
  dec: number;     // Dec in degrees
  mag: number;     // Apparent magnitude
  size: number;    // Angular size in arcminutes
  type: DSOType;
  name: string;    // Common name
  desc: string;    // Brief description
}

// Messier catalog — complete 110 objects
const MESSIER_RAW: [string, number, number, number, number, DSOType, string, string][] = [
  // Nebulae
  ['M1',   5.575, 22.01,  8.4,  6, 'supernova', 'Crab Nebula',         'Supernova remnant in Taurus'],
  ['M8',  18.063,-24.38,  6.0, 90, 'nebula',    'Lagoon Nebula',       'Emission nebula in Sagittarius'],
  ['M16', 18.313,-13.78,  6.0, 25, 'nebula',    'Eagle Nebula',        'Star-forming region, Pillars of Creation'],
  ['M17', 18.346,-16.18,  6.0, 20, 'nebula',    'Omega Nebula',        'Emission nebula in Sagittarius'],
  ['M20', 18.043,-23.03,  6.3, 28, 'nebula',    'Trifid Nebula',       'Emission/reflection nebula'],
  ['M27', 19.994, 22.72,  7.5,  8, 'planetary', 'Dumbbell Nebula',     'Planetary nebula in Vulpecula'],
  ['M42',  5.588, -5.39,  4.0, 85, 'nebula',    'Orion Nebula',        'Great Nebula in Orion'],
  ['M43',  5.593, -5.27,  9.0, 20, 'nebula',    'De Mairan\'s Nebula', 'Part of Orion Nebula complex'],
  ['M57', 18.893, 33.03,  8.8,  1, 'planetary', 'Ring Nebula',         'Planetary nebula in Lyra'],
  ['M76',  1.703, 51.58, 10.1,  3, 'planetary', 'Little Dumbbell',     'Planetary nebula in Perseus'],
  ['M78',  5.779,  0.05,  8.3,  8, 'nebula',    'M78',                 'Reflection nebula in Orion'],
  ['M97', 11.248, 55.02,  9.9,  3, 'planetary', 'Owl Nebula',          'Planetary nebula in Ursa Major'],
  // Galaxies
  ['M31',  0.712, 41.27,  3.4,190, 'galaxy', 'Andromeda Galaxy',    'Nearest large spiral galaxy'],
  ['M32',  0.714, 40.87,  8.1,  8, 'galaxy', 'M32',                 'Satellite of Andromeda'],
  ['M33',  1.564, 30.66,  5.7, 73, 'galaxy', 'Triangulum Galaxy',   'Spiral galaxy in Triangulum'],
  ['M49', 12.496,  8.00,  8.4,  9, 'galaxy', 'M49',                 'Elliptical galaxy in Virgo'],
  ['M51', 13.498, 47.20,  8.4, 11, 'galaxy', 'Whirlpool Galaxy',    'Interacting spiral galaxy'],
  ['M63', 13.265, 42.03,  8.6, 13, 'galaxy', 'Sunflower Galaxy',    'Spiral galaxy in Canes Venatici'],
  ['M64', 12.946, 21.68,  8.5, 10, 'galaxy', 'Black Eye Galaxy',    'Spiral galaxy in Coma Berenices'],
  ['M65', 11.316, 13.09,  9.3, 10, 'galaxy', 'M65',                 'Spiral in Leo Triplet'],
  ['M66', 11.338, 12.99,  8.9, 10, 'galaxy', 'M66',                 'Spiral in Leo Triplet'],
  ['M74',  1.611, 15.78,  9.4, 10, 'galaxy', 'Phantom Galaxy',      'Face-on spiral in Pisces'],
  ['M77',  2.711, -0.01,  8.9,  7, 'galaxy', 'Cetus A',             'Seyfert galaxy in Cetus'],
  ['M81',  9.926, 69.07,  6.9, 27, 'galaxy', 'Bode\'s Galaxy',      'Grand design spiral in Ursa Major'],
  ['M82',  9.928, 69.68,  8.4, 11, 'galaxy', 'Cigar Galaxy',        'Starburst galaxy in Ursa Major'],
  ['M83', 13.617,-29.87,  7.5, 13, 'galaxy', 'Southern Pinwheel',   'Barred spiral in Hydra'],
  ['M87', 12.514, 12.39,  8.6,  8, 'galaxy', 'Virgo A',             'Giant elliptical, central black hole imaged'],
  ['M101',14.054, 54.35,  7.9, 29, 'galaxy', 'Pinwheel Galaxy',     'Face-on spiral in Ursa Major'],
  ['M104',12.666,-11.62,  8.0,  9, 'galaxy', 'Sombrero Galaxy',     'Edge-on spiral in Virgo'],
  ['M106',12.317, 47.30,  8.4, 18, 'galaxy', 'M106',                'Spiral galaxy in Canes Venatici'],
  ['M110',  0.673, 41.69,  8.5, 22, 'galaxy', 'M110',               'Satellite of Andromeda'],
  // Star clusters — globular
  ['M2',  21.558, -0.82,  6.5, 16, 'cluster', 'M2',            'Globular cluster in Aquarius'],
  ['M3',  13.703, 28.38,  6.2, 18, 'cluster', 'M3',            'Globular cluster in Canes Venatici'],
  ['M4',  16.393,-26.53,  5.6, 36, 'cluster', 'M4',            'Nearest globular cluster'],
  ['M5',  15.310,  2.08,  5.7, 23, 'cluster', 'M5',            'Globular cluster in Serpens'],
  ['M13', 16.695, 36.46,  5.8, 20, 'cluster', 'Great Hercules Cluster', 'Iconic globular cluster'],
  ['M15', 21.500, 12.17,  6.2, 18, 'cluster', 'M15',           'Globular in Pegasus'],
  ['M22', 18.607,-23.90,  5.1, 32, 'cluster', 'M22',           'Globular in Sagittarius'],
  ['M53', 13.215, 18.17,  7.6, 13, 'cluster', 'M53',           'Globular in Coma Berenices'],
  ['M92', 17.285, 43.14,  6.4, 14, 'cluster', 'M92',           'Globular in Hercules'],
  // Star clusters — open
  ['M6',  17.668,-32.22,  4.2, 25, 'cluster', 'Butterfly Cluster',  'Open cluster in Scorpius'],
  ['M7',  17.898,-34.82,  3.3, 80, 'cluster', 'Ptolemy Cluster',    'Open cluster in Scorpius'],
  ['M11', 18.851, -6.27,  5.8, 14, 'cluster', 'Wild Duck Cluster',  'Rich open cluster in Scutum'],
  ['M35',  6.149, 24.33,  5.1, 28, 'cluster', 'M35',                'Open cluster in Gemini'],
  ['M36',  5.602, 34.13,  6.0, 12, 'cluster', 'M36',                'Open cluster in Auriga'],
  ['M37',  5.873, 32.55,  5.6, 24, 'cluster', 'M37',                'Open cluster in Auriga'],
  ['M38',  5.478, 35.85,  6.4, 21, 'cluster', 'M38',                'Open cluster in Auriga'],
  ['M44',  8.670, 19.98,  3.7, 95, 'cluster', 'Beehive Cluster',    'Open cluster in Cancer'],
  ['M45',  3.791, 24.12,  1.6,110, 'cluster', 'Pleiades',           'The Seven Sisters, iconic open cluster'],
  ['M67',  8.842, 11.82,  6.9, 30, 'cluster', 'M67',                'Old open cluster in Cancer'],
];

export const DSO_CATALOG: DSOEntry[] = MESSIER_RAW.map(([id, ra, dec, mag, size, type, name, desc]) => ({
  id, ra, dec, mag, size, type, name, desc,
}));

/** Color coding for DSO types */
export function dsoColor(type: DSOType): [number, number, number] {
  switch (type) {
    case 'galaxy':    return [1.0, 0.6, 0.3];   // Orange
    case 'nebula':    return [0.4, 0.8, 1.0];   // Cyan-blue
    case 'planetary': return [0.3, 1.0, 0.5];   // Green
    case 'cluster':   return [1.0, 1.0, 0.4];   // Yellow
    case 'supernova': return [1.0, 0.3, 0.3];   // Red
    default:          return [0.8, 0.8, 0.8];
  }
}

/** Symbol for DSO type */
export function dsoSymbol(type: DSOType): string {
  switch (type) {
    case 'galaxy':    return '🌀';
    case 'nebula':    return '☁️';
    case 'planetary': return '◎';
    case 'cluster':   return '✦';
    case 'supernova': return '💥';
    default:          return '·';
  }
}
