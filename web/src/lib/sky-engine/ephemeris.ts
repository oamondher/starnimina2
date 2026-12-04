/**
 * Sky Engine — Ephemeris helpers (pure functions, no Three.js)
 *
 * Rise / set / transit, Moon phases, meteor showers and a "tonight" summary,
 * all derived from the positions in astro.ts. Accuracy is limited by those
 * positions (Sun/Moon ~0.3°, planets ~1′): rise/set times are good to a few minutes.
 */

import { sunPosition, moonPosition, planetPositions, equatorialToHorizontal, PLANET_PHYSICAL } from './astro';

const HOUR = 3600_000;
const MINUTE = 60_000;

export type BodyName = 'Sun' | 'Moon' | 'Mercury' | 'Venus' | 'Mars' | 'Jupiter' | 'Saturn' | 'Uranus' | 'Neptune';
export const PLANET_NAMES: BodyName[] = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'];

export function bodyRaDec(name: BodyName, date: Date): { ra: number; dec: number } {
  if (name === 'Sun') return sunPosition(date);
  if (name === 'Moon') return moonPosition(date);
  const p = planetPositions(date).find((pl) => pl.name === name);
  return p ? { ra: p.ra, dec: p.dec } : { ra: 0, dec: -90 };
}

export function bodyAltAz(name: BodyName, lat: number, lon: number, date: Date): { alt: number; az: number } {
  const { ra, dec } = bodyRaDec(name, date);
  return equatorialToHorizontal(ra, dec, lat, lon, date);
}

/** Standard altitude of the upper limb at rise/set (refraction, semi-diameter, lunar parallax) */
function standardAltitude(name: BodyName): number {
  if (name === 'Sun') return -0.833;
  if (name === 'Moon') return 0.125;
  return -0.5667;
}

export interface Crossing { date: Date; rising: boolean }

/** Every time `name` crosses altitude h0 between `from` and `from + hours` */
export function altitudeCrossings(
  name: BodyName, lat: number, lon: number, from: Date, hours: number, h0 = standardAltitude(name), stepMin = 10,
): { crossings: Crossing[]; maxAlt: number; maxAt: Date; samples: { t: number; alt: number }[] } {
  const start = from.getTime();
  const end = start + hours * HOUR;
  const step = stepMin * MINUTE;
  const samples: { t: number; alt: number }[] = [];
  for (let t = start; t <= end; t += step) {
    samples.push({ t, alt: bodyAltAz(name, lat, lon, new Date(t)).alt });
  }
  const crossings: Crossing[] = [];
  let maxAlt = -90;
  let maxAt = start;
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    if (s.alt > maxAlt) { maxAlt = s.alt; maxAt = s.t; }
    if (i === 0) continue;
    const p = samples[i - 1];
    const a = p.alt - h0, b = s.alt - h0;
    if ((a < 0 && b >= 0) || (a >= 0 && b < 0)) {
      const f = a / (a - b);
      crossings.push({ date: new Date(p.t + f * (s.t - p.t)), rising: b >= 0 });
    }
  }
  return { crossings, maxAlt, maxAt: new Date(maxAt), samples };
}

export interface RiseSet {
  rise: Date | null;
  set: Date | null;
  alwaysUp: boolean;
  neverUp: boolean;
}

/** Next rise and next set within 30 h after `from` */
export function nextRiseSet(name: BodyName, lat: number, lon: number, from: Date): RiseSet {
  const { crossings, samples } = altitudeCrossings(name, lat, lon, from, 30);
  const h0 = standardAltitude(name);
  const rise = crossings.find((c) => c.rising)?.date ?? null;
  const set = crossings.find((c) => !c.rising)?.date ?? null;
  const alwaysUp = crossings.length === 0 && samples[0].alt > h0;
  return { rise, set, alwaysUp, neverUp: crossings.length === 0 && !alwaysUp };
}

/* ══════════════════════════════════════════════════════════════
   MOON PHASES
   ══════════════════════════════════════════════════════════════ */

export type MoonPhaseKind = 'new' | 'first' | 'full' | 'last';
export const MOON_PHASE_FR: Record<MoonPhaseKind, string> = {
  new: 'Nouvelle Lune', first: 'Premier quartier', full: 'Pleine Lune', last: 'Dernier quartier',
};

/** Signed distance (−0.5..0.5] of the Moon's phase fraction from a target */
function phaseOffset(date: Date, target: number): number {
  let d = moonPosition(date).phase - target;
  d -= Math.round(d);
  return d;
}

/** The next `count` principal Moon phases after `from` */
export function nextMoonPhases(from: Date, count = 4): { kind: MoonPhaseKind; date: Date }[] {
  const kinds: [MoonPhaseKind, number][] = [['new', 0], ['first', 0.25], ['full', 0.5], ['last', 0.75]];
  const out: { kind: MoonPhaseKind; date: Date }[] = [];
  const step = 6 * HOUR;
  for (const [kind, target] of kinds) {
    let t = from.getTime();
    let prev = phaseOffset(new Date(t), target);
    for (let i = 0; i < 4 * 31 && out.filter((o) => o.kind === kind).length < 2; i++) {
      const t2 = t + step;
      const cur = phaseOffset(new Date(t2), target);
      if (prev < 0 && cur >= 0) {
        let lo = t, hi = t2;
        for (let k = 0; k < 24; k++) {
          const mid = (lo + hi) / 2;
          if (phaseOffset(new Date(mid), target) < 0) lo = mid; else hi = mid;
        }
        out.push({ kind, date: new Date((lo + hi) / 2) });
      }
      prev = cur;
      t = t2;
    }
  }
  return out.sort((a, b) => a.date.getTime() - b.date.getTime()).slice(0, count);
}

export function moonPhaseName(phase: number, illumination: number): string {
  if (illumination < 0.03) return 'Nouvelle Lune';
  if (illumination > 0.97) return 'Pleine Lune';
  const waxing = phase < 0.5;
  if (Math.abs(illumination - 0.5) < 0.06) return waxing ? 'Premier quartier' : 'Dernier quartier';
  if (illumination < 0.5) return waxing ? 'Croissant montant' : 'Dernier croissant';
  return waxing ? 'Gibbeuse croissante' : 'Gibbeuse décroissante';
}

/* ══════════════════════════════════════════════════════════════
   METEOR SHOWERS — IMO Meteor Shower Calendar (major showers)
   Dates are annual approximations (±1 day); radiant at peak.
   ══════════════════════════════════════════════════════════════ */

export interface MeteorShower {
  id: string;
  nameFr: string;
  start: [number, number];   // [month 1-12, day]
  peak: [number, number];
  end: [number, number];
  ra: number;                // radiant RA, hours
  dec: number;               // radiant Dec, degrees
  zhr: number;               // zenithal hourly rate at peak
  speed: number;             // km/s
  parent: string;
}

export const METEOR_SHOWERS: MeteorShower[] = [
  { id: 'QUA', nameFr: 'Quadrantides', start: [12, 28], peak: [1, 3], end: [1, 12], ra: 15.33, dec: 49, zhr: 80, speed: 41, parent: 'astéroïde 2003 EH1' },
  { id: 'LYR', nameFr: 'Lyrides', start: [4, 14], peak: [4, 22], end: [4, 30], ra: 18.07, dec: 34, zhr: 18, speed: 49, parent: 'comète C/1861 G1 Thatcher' },
  { id: 'ETA', nameFr: 'Êta Aquarides', start: [4, 19], peak: [5, 6], end: [5, 28], ra: 22.53, dec: -1, zhr: 50, speed: 66, parent: 'comète 1P/Halley' },
  { id: 'SDA', nameFr: 'Delta Aquarides', start: [7, 12], peak: [7, 31], end: [8, 23], ra: 22.67, dec: -16, zhr: 25, speed: 41, parent: 'comète 96P/Machholz' },
  { id: 'PER', nameFr: 'Perséides', start: [7, 17], peak: [8, 12], end: [8, 24], ra: 3.2, dec: 58, zhr: 100, speed: 59, parent: 'comète 109P/Swift-Tuttle' },
  { id: 'DRA', nameFr: 'Draconides', start: [10, 6], peak: [10, 8], end: [10, 10], ra: 17.47, dec: 54, zhr: 10, speed: 20, parent: 'comète 21P/Giacobini-Zinner' },
  { id: 'ORI', nameFr: 'Orionides', start: [10, 2], peak: [10, 21], end: [11, 7], ra: 6.33, dec: 16, zhr: 20, speed: 66, parent: 'comète 1P/Halley' },
  { id: 'LEO', nameFr: 'Léonides', start: [11, 6], peak: [11, 17], end: [11, 30], ra: 10.2, dec: 22, zhr: 15, speed: 71, parent: 'comète 55P/Tempel-Tuttle' },
  { id: 'GEM', nameFr: 'Géminides', start: [12, 4], peak: [12, 14], end: [12, 20], ra: 7.47, dec: 33, zhr: 150, speed: 35, parent: 'astéroïde 3200 Phaéton' },
  { id: 'URS', nameFr: 'Ursides', start: [12, 17], peak: [12, 22], end: [12, 26], ra: 14.47, dec: 76, zhr: 10, speed: 33, parent: 'comète 8P/Tuttle' },
];

function showerDate(year: number, [m, d]: [number, number]): number {
  return Date.UTC(year, m - 1, d, 12);
}

/** Activity window of a shower that contains (or follows) `date` */
function showerWindow(s: MeteorShower, date: Date): { start: number; peak: number; end: number } {
  const y = date.getUTCFullYear();
  for (const year of [y - 1, y, y + 1]) {
    const start = showerDate(year, s.start);
    let peak = showerDate(year, s.peak);
    let end = showerDate(year, s.end);
    if (peak < start) peak = showerDate(year + 1, s.peak);
    if (end < start) end = showerDate(year + 1, s.end);
    if (end + 12 * HOUR >= date.getTime()) return { start, peak, end };
  }
  return { start: 0, peak: 0, end: 0 };
}

export interface ShowerStatus {
  shower: MeteorShower;
  active: boolean;
  peak: Date;
  daysToPeak: number;
  /** 0–1 activity relative to the peak (simple exponential profile) */
  activity: number;
}

export function showerStatus(s: MeteorShower, date: Date): ShowerStatus {
  const w = showerWindow(s, date);
  const t = date.getTime();
  const active = t >= w.start && t <= w.end + 12 * HOUR;
  const daysToPeak = (w.peak - t) / (24 * HOUR);
  // Asymmetric profile: slow rise before the peak, faster decline after (IMO-like shape)
  const width = daysToPeak > 0 ? (s.zhr >= 80 ? 2.6 : 3.5) : (s.zhr >= 80 ? 1.2 : 2.5);
  const activity = active ? Math.exp(-Math.abs(daysToPeak) / width) : 0;
  return { shower: s, active, peak: new Date(w.peak), daysToPeak, activity };
}

export function activeShowers(date: Date): ShowerStatus[] {
  return METEOR_SHOWERS.map((s) => showerStatus(s, date)).filter((s) => s.active)
    .sort((a, b) => b.activity * b.shower.zhr - a.activity * a.shower.zhr);
}

export function nextShowerPeak(date: Date): ShowerStatus | null {
  const upcoming = METEOR_SHOWERS.map((s) => showerStatus(s, date)).filter((s) => s.daysToPeak > 0)
    .sort((a, b) => a.daysToPeak - b.daysToPeak);
  return upcoming[0] ?? null;
}

/* ══════════════════════════════════════════════════════════════
   TONIGHT
   ══════════════════════════════════════════════════════════════ */

const CARDINALS_FR = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
export function cardinalFr(az: number): string {
  return CARDINALS_FR[Math.round((((az % 360) + 360) % 360) / 45) % 8];
}

export interface PlanetTonight {
  name: BodyName;
  nameFr: string;
  mag: number;
  visible: boolean;
  nakedEye: boolean;
  maxAlt: number;
  bestTime: Date;
  bestDirection: string;
  rise: Date | null;
  set: Date | null;
  altNow: number;
  azNow: number;
}

export interface TonightInfo {
  isNight: boolean;
  sunset: Date | null;
  sunrise: Date | null;
  darkStart: Date | null;  // end of astronomical twilight
  darkEnd: Date | null;    // start of astronomical twilight
  moon: {
    illumination: number;
    phase: number;
    phaseName: string;
    rise: Date | null;
    set: Date | null;
    altNow: number;
    azNow: number;
  };
  planets: PlanetTonight[];
  showers: ShowerStatus[];
  nextShower: ShowerStatus | null;
  nextPhases: { kind: MoonPhaseKind; date: Date }[];
}

export function tonight(lat: number, lon: number, now: Date): TonightInfo {
  // Night window: the dark period we are in, or the next one
  const sunAltNow = bodyAltAz('Sun', lat, lon, now).alt;
  const isNight = sunAltNow < -0.833;
  const around = altitudeCrossings('Sun', lat, lon, new Date(now.getTime() - 14 * HOUR), 40);
  const sets = around.crossings.filter((c) => !c.rising).map((c) => c.date);
  const rises = around.crossings.filter((c) => c.rising).map((c) => c.date);
  const sunset = isNight
    ? [...sets].reverse().find((d) => d <= now) ?? null
    : sets.find((d) => d > now) ?? null;
  const ref = sunset ?? now;
  const sunrise = rises.find((d) => d > ref) ?? null;

  const windowStart = sunset ?? now;
  const windowEnd = sunrise ?? new Date(windowStart.getTime() + 12 * HOUR);
  const windowHours = Math.max(1, (windowEnd.getTime() - windowStart.getTime()) / HOUR);

  const twilight = altitudeCrossings('Sun', lat, lon, windowStart, windowHours, -18, 5).crossings;
  const darkStart = twilight.find((c) => !c.rising)?.date ?? null;
  const darkEnd = [...twilight].reverse().find((c) => c.rising)?.date ?? null;

  // Moon
  const m = moonPosition(now);
  const moonNow = equatorialToHorizontal(m.ra, m.dec, lat, lon, now);
  const moonRS = nextRiseSet('Moon', lat, lon, new Date(now.getTime() - 2 * HOUR));

  // Planets: altitude through the dark part of the night (civil dusk → civil dawn)
  const civil = altitudeCrossings('Sun', lat, lon, windowStart, windowHours, -6, 10).crossings;
  const obsStart = (civil.find((c) => !c.rising)?.date ?? windowStart).getTime();
  const obsEnd = ([...civil].reverse().find((c) => c.rising)?.date ?? windowEnd).getTime();
  const mid = new Date((obsStart + obsEnd) / 2);
  const planetsMid = planetPositions(mid);
  const planetsNow = planetPositions(now);

  const planets: PlanetTonight[] = planetsMid.map((p) => {
    let maxAlt = -90, bestT = obsStart, bestAz = 0;
    for (let t = Math.max(obsStart, isNight ? now.getTime() : obsStart); t <= obsEnd; t += 15 * MINUTE) {
      const h = equatorialToHorizontal(p.ra, p.dec, lat, lon, new Date(t));
      if (h.alt > maxAlt) { maxAlt = h.alt; bestT = t; bestAz = h.az; }
    }
    const span = altitudeCrossings(p.name as BodyName, lat, lon, new Date(obsStart - 8 * HOUR), (obsEnd - obsStart) / HOUR + 10, -0.5667, 15).crossings;
    const pn = planetsNow.find((q) => q.name === p.name) ?? p;
    const hNow = equatorialToHorizontal(pn.ra, pn.dec, lat, lon, now);
    return {
      name: p.name as BodyName,
      nameFr: PLANET_PHYSICAL[p.name]?.nameFr ?? p.name,
      mag: p.mag,
      visible: maxAlt > 8,
      nakedEye: p.mag < 6,
      maxAlt,
      bestTime: new Date(bestT),
      bestDirection: cardinalFr(bestAz),
      rise: span.find((c) => c.rising)?.date ?? null,
      set: span.find((c) => !c.rising && c.date.getTime() > obsStart - HOUR)?.date ?? null,
      altNow: hNow.alt,
      azNow: hNow.az,
    };
  }).sort((a, b) => Number(b.visible) - Number(a.visible) || a.mag - b.mag);

  return {
    isNight,
    sunset,
    sunrise,
    darkStart,
    darkEnd,
    moon: {
      illumination: m.illumination,
      phase: m.phase,
      phaseName: moonPhaseName(m.phase, m.illumination),
      rise: moonRS.rise,
      set: moonRS.set,
      altNow: moonNow.alt,
      azNow: moonNow.az,
    },
    planets,
    showers: activeShowers(now),
    nextShower: nextShowerPeak(now),
    nextPhases: nextMoonPhases(now, 4),
  };
}
