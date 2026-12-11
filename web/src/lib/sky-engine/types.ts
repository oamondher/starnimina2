/**
 * Sky Engine — Type definitions
 */

export interface StarRecord {
  ra: number;      // Right Ascension in hours (0–24)
  dec: number;     // Declination in degrees (-90 to +90)
  mag: number;     // Apparent magnitude
  bv: number;      // B-V color index
  spect: string;   // Spectral type
  name: string;    // Proper name or designation
  hip: number;     // Hipparcos ID
}

export interface ObserverLocation {
  lat: number;     // Latitude in degrees
  lon: number;     // Longitude in degrees
}

/** Data for a star from the DB that can be picked */
export interface StarPickData {
  id: string;
  ra: number;
  dec: number;
  mag: number;
  spect: string | null;
  constellation: string | null;
  properName: string | null;
  dist: number | null;
  isBinary: boolean;
  hipId: number | null;
  isAvailable?: boolean;
  altAz?: { alt: number; az: number };
}

export interface SkyEngineOptions {
  container: HTMLElement;
  fov?: number;             // Initial field of view (degrees)
  minFov?: number;          // Minimum FOV for zoom
  maxFov?: number;          // Maximum FOV for zoom
  showAtmosphere?: boolean;
  showMilkyWay?: boolean;
  showGrid?: boolean;
  showConstellations?: boolean;
  showConstellationArt?: boolean;
  showPlanets?: boolean;
  showMoon?: boolean;
  bloomStrength?: number;
  bloomRadius?: number;
  bloomThreshold?: number;
  limitingMagnitude?: number;
  location?: ObserverLocation;
  time?: Date;
  /** Force high quality rendering even on mobile (bypass DPR/AA/bloom reduction) */
  forceHighQuality?: boolean;
  /** Enable star picking (raycasting + click-to-select) */
  enablePicking?: boolean;
  /** Callback when a star is clicked */
  onStarClick?: (index: number, metadata: StarPickData | null) => void;
  /** Callback when a planet is clicked */
  onPlanetClick?: (planet: unknown) => void;
  /**
   * Immersive observer mode (/sky-view only): the sky is oriented for the real
   * location + time (no free spin), landscape horizon, true-scale planets/Moon,
   * focus & tracking, shower meteors, cinematic intro. Legacy embeds leave it off.
   */
  immersive?: boolean;
  /** Immersive mode: a Solar-System body was clicked ('Moon', 'Jupiter', …) */
  onBodyClick?: (name: string) => void;
}

export interface CelestialCoords {
  ra: number;
  dec: number;
}

export interface HorizontalCoords {
  alt: number;  // altitude in degrees
  az: number;   // azimuth in degrees
}
