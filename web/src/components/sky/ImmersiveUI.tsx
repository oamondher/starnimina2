"use client";

/**
 * Immersive /sky-view UI — minimal, contextual, French.
 * Talks to the engine only through callbacks passed by SkyViewer (data → engine → UI split).
 * Every number shown here comes from the ephemeris (approximate, stated as such).
 */

import { useEffect, useMemo, useState } from "react";
import { X, MapPin, LocateFixed, Telescope, Moon as MoonIcon, Sparkles, ChevronRight, Sunrise, Sunset, Orbit, ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  tonight,
  bodyAltAz,
  nextRiseSet,
  cardinalFr,
  moonPhaseName,
  MOON_PHASE_FR,
  type BodyName,
  type TonightInfo,
} from "@/lib/sky-engine/ephemeris";
import { PLANET_PHYSICAL, type PlanetData, type MoonData } from "@/lib/sky-engine/astro";

export interface ObserverPlace {
  name: string;
  lat: number;
  lon: number;
  /** IANA zone for local clock display; undefined = browser zone */
  tz?: string;
}

export const OBSERVER_PRESETS: ObserverPlace[] = [
  { name: "Tunis", lat: 36.81, lon: 10.18, tz: "Africa/Tunis" },
  { name: "Désert du Sahara", lat: 27.12, lon: 2.48, tz: "Africa/Algiers" },
  { name: "Paris", lat: 48.86, lon: 2.35, tz: "Europe/Paris" },
  { name: "Alpes suisses", lat: 46.57, lon: 7.91, tz: "Europe/Zurich" },
  { name: "Mauna Kea, Hawaï", lat: 19.82, lon: -155.47, tz: "Pacific/Honolulu" },
  { name: "Atacama, Chili", lat: -24.63, lon: -70.4, tz: "America/Santiago" },
  { name: "Uluru, Australie", lat: -25.34, lon: 131.04, tz: "Australia/Darwin" },
  { name: "Svalbard", lat: 78.23, lon: 15.63, tz: "Arctic/Longyearbyen" },
  { name: "Tokyo", lat: 35.68, lon: 139.69, tz: "Asia/Tokyo" },
];

const SERIF = "'Playfair Display', Georgia, serif";

/**
 * When the page opens in daylight, the experience starts on TONIGHT's sky
 * (clearly labelled "aperçu de ce soir"): 45 min after the end of astronomical
 * twilight, or 1 h 30 after sunset at high latitudes. Returns null at night.
 */
export function nightPreviewTime(lat: number, lon: number, now: Date): Date | null {
  if (bodyAltAz("Sun", lat, lon, now).alt < -10) return null;
  const t = tonight(lat, lon, now);
  if (t.darkStart && t.darkStart > now) return new Date(t.darkStart.getTime() + 45 * 60000);
  if (t.sunset && t.sunset > now) return new Date(t.sunset.getTime() + 90 * 60000);
  return null; // polar day / no darkness: stay honest with the real sky
}

export function fmtTime(d: Date | null, tz?: string): string {
  if (!d) return "—";
  return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: tz });
}
function fmtDay(d: Date, tz?: string): string {
  return d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: tz });
}
function fmtLat(lat: number, lon: number): string {
  const a = `${Math.abs(lat).toFixed(1).replace(".", ",")}° ${lat >= 0 ? "N" : "S"}`;
  const b = `${Math.abs(lon).toFixed(1).replace(".", ",")}° ${lon >= 0 ? "E" : "O"}`;
  return `${a} · ${b}`;
}

/* ════════════════════════════════════════════════════════════════
   Observer badge — place + local time; opens the place picker
   ════════════════════════════════════════════════════════════════ */

export function ObserverBadge({
  place, time, realTime, preview, onPlace, onNow,
}: {
  place: ObserverPlace;
  time: Date;
  realTime: boolean;
  /** true while showing tonight's sky instead of the live (daylight) sky */
  preview: boolean;
  onPlace: (p: ObserverPlace) => void;
  onNow: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [geoState, setGeoState] = useState<"idle" | "busy" | "denied" | "unavailable">("idle");
  const sunAlt = useMemo(
    () => bodyAltAz("Sun", place.lat, place.lon, time).alt,
    // recompute once a minute of sky time is plenty
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [place.lat, place.lon, Math.floor(time.getTime() / 60000)],
  );
  const skyState = sunAlt > -0.8 ? "Jour" : sunAlt > -6 ? "Crépuscule civil" : sunAlt > -12 ? "Crépuscule nautique" : sunAlt > -18 ? "Crépuscule astronomique" : "Nuit noire";

  const locate = () => {
    if (!("geolocation" in navigator)) { setGeoState("unavailable"); return; }
    setGeoState("busy");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoState("idle");
        onPlace({ name: "Ma position", lat: pos.coords.latitude, lon: pos.coords.longitude });
        setOpen(false);
      },
      (err) => setGeoState(err.code === err.PERMISSION_DENIED ? "denied" : "unavailable"),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
    );
  };

  return (
    <div className="absolute left-4 top-[4.25rem] z-30 max-w-[calc(100vw-2rem)] sm:left-6 sm:top-5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="group text-left"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.32em] text-white/85">
          <MapPin className="h-3 w-3 text-white/50 transition group-hover:text-white/80" />
          {place.name}
        </span>
        <span className="mt-1 block pl-5 text-[11px] tabular-nums tracking-wide text-white/45">
          {fmtDay(time, place.tz)} · {fmtTime(time, place.tz)}
          {preview ? " · aperçu de ce soir" : realTime ? " · temps réel" : ""}
        </span>
        <span className="mt-0.5 block pl-5 text-[10px] tracking-wide text-white/30">{skyState}</span>
      </button>
      {preview && (
        <button
          type="button"
          onClick={onNow}
          className="ml-5 mt-2 block rounded-full border border-white/10 px-3 py-1 text-[10px] uppercase tracking-[0.24em] text-white/55 transition hover:border-white/25 hover:text-white/85"
        >
          Voir le ciel maintenant
        </button>
      )}
      {!preview && sunAlt > -0.8 && (
        <p className="mt-2 max-w-[240px] pl-5 text-[10px] leading-relaxed text-amber-100/60">
          Le Soleil est levé : les étoiles restent affichées, atténuées, pour l&apos;exploration.
        </p>
      )}

      {open && (
        <div className="mt-3 w-72 overflow-hidden rounded-2xl border border-white/10 bg-black/70 shadow-[0_20px_60px_rgba(0,0,0,0.6)] backdrop-blur-xl animate-in fade-in slide-in-from-top-2 duration-200">
          <button
            type="button"
            onClick={locate}
            disabled={geoState === "busy"}
            className="flex w-full items-center gap-3 border-b border-white/5 px-4 py-3 text-left text-sm text-white/85 transition hover:bg-white/5"
          >
            <LocateFixed className={cn("h-4 w-4 text-sky-200/70", geoState === "busy" && "animate-pulse")} />
            <span className="flex-1">Ma position</span>
            <span className="text-[10px] text-white/35">
              {geoState === "busy" ? "localisation…" : geoState === "denied" ? "refusée" : geoState === "unavailable" ? "indisponible" : "GPS"}
            </span>
          </button>
          <div className="max-h-72 overflow-y-auto py-1">
            {OBSERVER_PRESETS.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => { onPlace(p); setOpen(false); }}
                className={cn(
                  "flex w-full items-center justify-between px-4 py-2 text-left text-[13px] transition hover:bg-white/5",
                  p.name === place.name ? "text-white" : "text-white/60",
                )}
              >
                <span>{p.name}</span>
                <span className="text-[10px] tabular-nums text-white/30">{fmtLat(p.lat, p.lon)}</span>
              </button>
            ))}
          </div>
          <p className="border-t border-white/5 px-4 py-2 text-[10px] text-white/30">
            Votre position reste sur cet appareil (non envoyée).
          </p>
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   "Ce soir" — what is really in the sky tonight from here
   ════════════════════════════════════════════════════════════════ */

export function TonightPanel({
  place, time, onSelect, onClose,
}: {
  place: ObserverPlace;
  time: Date;
  onSelect: (name: BodyName) => void;
  onClose: () => void;
}) {
  // Heavy-ish (rise/set sampling): recompute every 5 minutes of sky time
  const bucket = Math.floor(time.getTime() / 300000);
  const info: TonightInfo = useMemo(
    () => tonight(place.lat, place.lon, new Date(bucket * 300000)),
    [place.lat, place.lon, bucket],
  );
  const tz = place.tz;
  const visible = info.planets.filter((p) => p.visible && p.nakedEye);
  const telescope = info.planets.filter((p) => p.visible && !p.nakedEye);
  const hidden = info.planets.filter((p) => !p.visible);

  return (
    <aside
      className="absolute right-0 top-0 z-40 flex h-full w-full max-w-sm flex-col border-l border-white/10 bg-gradient-to-b from-[#05070f]/92 to-[#020308]/95 text-white shadow-[-30px_0_80px_rgba(0,0,0,0.6)] backdrop-blur-2xl animate-in slide-in-from-right duration-300"
      aria-label="Ce soir dans le ciel"
    >
      <header className="flex items-start justify-between px-6 pb-4 pt-6">
        <div>
          <p className="text-[10px] uppercase tracking-[0.42em] text-white/40">{place.name}</p>
          <h2 className="mt-1 text-2xl text-white" style={{ fontFamily: SERIF }}>Ce soir</h2>
          <p className="mt-1 text-[11px] text-white/40">
            Coucher {fmtTime(info.sunset, tz)} · nuit noire {fmtTime(info.darkStart, tz)} → {fmtTime(info.darkEnd, tz)} · lever {fmtTime(info.sunrise, tz)}
          </p>
        </div>
        <button type="button" onClick={onClose} className="rounded-full p-2 text-white/40 transition hover:bg-white/10 hover:text-white" aria-label="Fermer">
          <X className="h-4 w-4" />
        </button>
      </header>

      <div className="flex-1 space-y-6 overflow-y-auto px-6 pb-8">
        {/* Moon */}
        <section>
          <SectionTitle icon={<MoonIcon className="h-3.5 w-3.5" />}>Lune</SectionTitle>
          <Row
            onClick={() => onSelect("Moon")}
            title={info.moon.phaseName}
            meta={`${Math.round(info.moon.illumination * 100)} % éclairée`}
            detail={info.moon.altNow > 0
              ? `Visible maintenant · ${cardinalFr(info.moon.azNow)} · ${Math.round(info.moon.altNow)}°`
              : `Lever ${fmtTime(info.moon.rise, tz)} · coucher ${fmtTime(info.moon.set, tz)}`}
            glyph={<MoonPhaseGlyph phase={info.moon.phase} />}
          />
          <div className="mt-2 grid grid-cols-4 gap-1.5">
            {info.nextPhases.map((ph) => (
              <div key={ph.kind + ph.date.getTime()} className="rounded-lg bg-white/[0.03] px-2 py-1.5 text-center">
                <p className="text-[9px] leading-tight text-white/45">{MOON_PHASE_FR[ph.kind]}</p>
                <p className="mt-0.5 text-[10px] tabular-nums text-white/75">
                  {ph.date.toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: tz })}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Planets */}
        <section>
          <SectionTitle icon={<Orbit className="h-3.5 w-3.5" />}>Planètes</SectionTitle>
          {visible.length === 0 && <p className="text-xs text-white/40">Aucune planète brillante au-dessus de l&apos;horizon cette nuit.</p>}
          <div className="space-y-1">
            {visible.map((p) => (
              <Row
                key={p.name}
                onClick={() => onSelect(p.name)}
                title={p.nameFr}
                meta={`mag ${p.mag.toFixed(1)}`}
                detail={p.altNow > 0
                  ? `Visible maintenant · ${cardinalFr(p.azNow)} · ${Math.round(p.altNow)}°`
                  : `Meilleur moment ${fmtTime(p.bestTime, tz)} vers ${p.bestDirection} · ${Math.round(p.maxAlt)}°`}
                glyph={<PlanetDot name={p.name} />}
              />
            ))}
          </div>
          {telescope.length > 0 && (
            <div className="mt-3">
              <p className="mb-1 text-[10px] uppercase tracking-[0.3em] text-white/30">Aux jumelles / télescope</p>
              {telescope.map((p) => (
                <Row
                  key={p.name}
                  onClick={() => onSelect(p.name)}
                  title={p.nameFr}
                  meta={`mag ${p.mag.toFixed(1)}`}
                  detail={`${p.altNow > 0 ? "Au-dessus de l'horizon" : `Culmine vers ${fmtTime(p.bestTime, tz)}`} · ${p.bestDirection}`}
                  glyph={<PlanetDot name={p.name} />}
                  dim
                />
              ))}
            </div>
          )}
          {hidden.length > 0 && (
            <p className="mt-3 text-[11px] text-white/30">
              Sous l&apos;horizon cette nuit : {hidden.map((p) => p.nameFr).join(", ")}.
            </p>
          )}
        </section>

        {/* Meteor showers */}
        <section>
          <SectionTitle icon={<Sparkles className="h-3.5 w-3.5" />}>Étoiles filantes</SectionTitle>
          {info.showers.length > 0 ? info.showers.map((s) => (
            <div key={s.shower.id} className="rounded-xl border border-white/5 bg-white/[0.03] px-4 py-3">
              <p className="text-sm text-white/90">{s.shower.nameFr}</p>
              <p className="mt-0.5 text-[11px] text-white/45">
                Active · pic le {s.peak.toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: tz })}
                {" "}(jusqu&apos;à ~{s.shower.zhr}/h dans des conditions idéales)
              </p>
              <p className="mt-0.5 text-[10px] text-white/30">Origine : {s.shower.parent} · {s.shower.speed} km/s</p>
            </div>
          )) : info.nextShower && (
            <p className="text-xs text-white/50">
              Prochain pic : <span className="text-white/80">{info.nextShower.shower.nameFr}</span>, le{" "}
              {info.nextShower.peak.toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: tz })}.
            </p>
          )}
          <p className="mt-2 text-[10px] leading-relaxed text-white/25">
            Les radiants sont réels (calendrier IMO) ; la cadence des météores affichés est accélérée pour l&apos;expérience.
          </p>
        </section>

        <p className="text-[10px] leading-relaxed text-white/25">
          Positions calculées dans votre navigateur (éphémérides approchées JPL / Meeus, précision ~1′ pour les planètes, ~0,3° pour la Lune). Horaires à ±2 min.
        </p>
      </div>
    </aside>
  );
}

function SectionTitle({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <p className="mb-2 flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.36em] text-white/45">
      <span className="text-white/35">{icon}</span>{children}
    </p>
  );
}

function Row({ title, meta, detail, glyph, onClick, dim }: {
  title: string; meta: string; detail: string; glyph: React.ReactNode; onClick: () => void; dim?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-white/[0.06]",
        dim && "opacity-70",
      )}
    >
      <span className="flex h-8 w-8 flex-none items-center justify-center">{glyph}</span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className="truncate text-sm text-white/90">{title}</span>
          <span className="flex-none text-[10px] tabular-nums text-white/35">{meta}</span>
        </span>
        <span className="block truncate text-[11px] text-white/45">{detail}</span>
      </span>
      <ChevronRight className="h-4 w-4 flex-none text-white/20 transition group-hover:translate-x-0.5 group-hover:text-white/50" />
    </button>
  );
}

const DOT: Record<string, string> = {
  Mercury: "radial-gradient(circle at 35% 35%, #d9d4cc, #7d766f)",
  Venus: "radial-gradient(circle at 35% 35%, #fff6df, #cdb88f)",
  Mars: "radial-gradient(circle at 35% 35%, #f0a070, #8a3f22)",
  Jupiter: "repeating-linear-gradient(180deg, #efe2c8 0 3px, #b98b62 3px 5px)",
  Saturn: "radial-gradient(circle at 35% 35%, #f3e4bf, #a88a58)",
  Uranus: "radial-gradient(circle at 35% 35%, #d6f4f7, #7fb7c0)",
  Neptune: "radial-gradient(circle at 35% 35%, #9fbaff, #2b4aa6)",
};

export function PlanetDot({ name, size = 18 }: { name: string; size?: number }) {
  return (
    <span className="relative inline-flex items-center justify-center" style={{ width: size * 1.8, height: size }}>
      <span className="rounded-full shadow-[0_0_12px_rgba(255,255,255,0.15)]" style={{ width: size, height: size, background: DOT[name] ?? "#ccc" }} />
      {name === "Saturn" && (
        <span className="absolute rounded-[50%] border border-[#e8d6a8]/70" style={{ width: size * 1.75, height: size * 0.5, transform: "rotate(-14deg)" }} />
      )}
    </span>
  );
}

/** Small phase glyph: lit part drawn with an ellipse terminator */
export function MoonPhaseGlyph({ phase, size = 22 }: { phase: number; size?: number }) {
  const r = size / 2;
  const k = Math.cos(phase * 2 * Math.PI); // 1 new → −1 full
  const waxing = phase < 0.5;
  const rx = Math.abs(k) * r;
  // Lit limb on the right when waxing (northern-hemisphere view)
  const limb = waxing ? 1 : 0;
  const terminatorSweep = k > 0 ? (waxing ? 0 : 1) : (waxing ? 1 : 0);
  const d = `M ${r} 0 A ${r} ${r} 0 0 ${limb} ${r} ${size} A ${rx} ${r} 0 0 ${terminatorSweep} ${r} 0 Z`;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
      <circle cx={r} cy={r} r={r - 0.5} fill="#1a1d26" stroke="rgba(255,255,255,0.12)" />
      <path d={d} fill="#e8eaf0" />
    </svg>
  );
}

/* ════════════════════════════════════════════════════════════════
   Body sheet — real data for a planet or the Moon, explore / return
   ════════════════════════════════════════════════════════════════ */

const BODY_TEXT_FR: Record<string, string> = {
  Mercury: "La plus petite planète et la plus proche du Soleil : une année y dure 88 jours terrestres.",
  Venus: "Enveloppée de nuages d'acide sulfurique, c'est l'astre le plus brillant après la Lune. Comme la Lune, elle présente des phases.",
  Mars: "La planète rouge : déserts d'oxydes de fer, volcans géants et calottes polaires de glace.",
  Jupiter: "La plus grande planète, 11 fois le diamètre de la Terre. Ses bandes nuageuses font un tour complet en moins de 10 heures.",
  Saturn: "Ses anneaux de glace s'étendent sur environ 270 000 km de diamètre, pour une épaisseur souvent inférieure à un kilomètre.",
  Uranus: "Géante de glace couchée sur le côté : son axe de rotation est incliné d'environ 98°.",
  Neptune: "La planète la plus lointaine, balayée par les vents les plus rapides du Système solaire.",
  Moon: "Notre satellite naturel. En rotation synchrone, il nous présente toujours la même face.",
};

export interface BodySheetProps {
  name: BodyName;
  place: ObserverPlace;
  time: Date;
  planet: PlanetData | null;
  moon: MoonData | null;
  focused: boolean;
  onExplore: () => void;
  onReturn: () => void;
  onClose: () => void;
}

export function BodySheet({ name, place, time, planet, moon, focused, onExplore, onReturn, onClose }: BodySheetProps) {
  const isMoon = name === "Moon";
  const nameFr = isMoon ? "Lune" : PLANET_PHYSICAL[name]?.nameFr ?? name;
  const kind = isMoon ? "Satellite naturel de la Terre" : PLANET_PHYSICAL[name]?.kind ?? "Planète";
  const minute = Math.floor(time.getTime() / 60000);
  const aa = useMemo(
    () => bodyAltAz(name, place.lat, place.lon, time),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [name, place.lat, place.lon, minute],
  );
  const rs = useMemo(
    () => nextRiseSet(name, place.lat, place.lon, new Date(minute * 60000)),
    [name, place.lat, place.lon, minute],
  );
  const up = aa.alt > -0.5;

  const stats: [string, string][] = [];
  if (planet && !isMoon) {
    const lightMin = (planet.distAU * 499.005) / 60;
    stats.push(["Magnitude", planet.mag.toFixed(1)]);
    stats.push(["Diamètre apparent", `${planet.angularDiam.toFixed(1)}″`]);
    stats.push(["Distance", `${planet.distAU.toFixed(2).replace(".", ",")} UA`]);
    stats.push(["Lumière", lightMin < 60 ? `${lightMin.toFixed(1).replace(".", ",")} min` : `${(lightMin / 60).toFixed(2).replace(".", ",")} h`]);
    stats.push(["Rayon", `${planet.radiusKm.toLocaleString("fr-FR")} km`]);
    if (name === "Mercury" || name === "Venus" || name === "Mars") stats.push(["Phase", `${planet.phase} %`]);
  }
  if (isMoon && moon) {
    const distKm = 1737.4 / Math.tan((moon.angularDiam * Math.PI) / 360);
    stats.push(["Phase", moonPhaseName(moon.phase, moon.illumination)]);
    stats.push(["Éclairée", `${Math.round(moon.illumination * 100)} %`]);
    stats.push(["Diamètre apparent", `${(moon.angularDiam * 60).toFixed(1).replace(".", ",")}′`]);
    stats.push(["Distance", `${(Math.round(distKm / 100) * 100).toLocaleString("fr-FR")} km`]);
  }

  const [entered, setEntered] = useState(false);
  useEffect(() => { const t = setTimeout(() => setEntered(true), 20); return () => clearTimeout(t); }, []);

  return (
    <div
      className={cn(
        "absolute bottom-24 left-1/2 z-40 w-[calc(100%-24px)] max-w-md -translate-x-1/2 transition-all duration-500 ease-out sm:bottom-24",
        entered ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0",
      )}
      role="dialog"
      aria-label={nameFr}
    >
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-[#0a0d18]/88 to-[#04050b]/92 shadow-[0_30px_80px_rgba(0,0,0,0.65)] backdrop-blur-2xl">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent" />
        <button type="button" onClick={onClose} className="absolute right-3 top-3 rounded-full p-1.5 text-white/40 transition hover:bg-white/10 hover:text-white" aria-label="Fermer">
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-4 px-6 pt-5">
          <span className="flex h-12 w-14 items-center justify-center">
            {isMoon && moon ? <MoonPhaseGlyph phase={moon.phase} size={36} /> : <PlanetDot name={name} size={26} />}
          </span>
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.38em] text-white/40">{kind}</p>
            <h3 className="text-2xl text-white" style={{ fontFamily: SERIF }}>{nameFr}</h3>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 px-6 text-[11px] text-white/55">
          {up ? (
            <span>Au-dessus de l&apos;horizon · {cardinalFr(aa.az)} · {Math.round(aa.alt)}°</span>
          ) : (
            <span className="text-white/45">Sous l&apos;horizon</span>
          )}
          {rs.alwaysUp ? <span>Circumpolaire aujourd&apos;hui</span> : rs.neverUp ? <span>Ne se lève pas aujourd&apos;hui</span> : (
            <>
              <span className="inline-flex items-center gap-1"><Sunrise className="h-3 w-3" />{fmtTime(rs.rise, place.tz)}</span>
              <span className="inline-flex items-center gap-1"><Sunset className="h-3 w-3" />{fmtTime(rs.set, place.tz)}</span>
            </>
          )}
        </div>

        {stats.length > 0 && (
          <div className="mt-4 grid grid-cols-3 gap-px border-y border-white/5 bg-white/5">
            {stats.slice(0, 6).map(([k, v]) => (
              <div key={k} className="bg-[#05070d] px-3 py-2.5">
                <p className="text-[9px] uppercase tracking-[0.2em] text-white/35">{k}</p>
                <p className="mt-0.5 truncate text-[13px] tabular-nums text-white/90">{v}</p>
              </div>
            ))}
          </div>
        )}

        <p className="px-6 pt-4 text-[13px] leading-relaxed text-white/65">{BODY_TEXT_FR[name]}</p>

        <div className="flex items-center gap-2 px-6 pb-5 pt-4">
          {focused ? (
            <button
              type="button"
              onClick={onReturn}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-sm text-white/85 transition hover:bg-white/10"
            >
              <ArrowLeft className="h-4 w-4" /> Revenir au ciel
            </button>
          ) : (
            <button
              type="button"
              onClick={onExplore}
              disabled={!up}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-black transition hover:bg-white/90 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/35"
            >
              <Telescope className="h-4 w-4" /> {up ? "Explorer" : `Lever à ${fmtTime(rs.rise, place.tz)}`}
            </button>
          )}
        </div>
        <p className="px-6 pb-4 text-[10px] leading-relaxed text-white/30">
          {isMoon
            ? "Taille apparente, phase et orientation calculées · photographie NASA LRO."
            : <>Taille apparente, phase et axe de rotation réels · position approchée (~1′) · carte de surface réelle, longitude non synchronisée · texture{" "}
                <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noopener noreferrer" className="underline decoration-white/20 hover:text-white/60">Solar System Scope</a>,{" "}
                <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer" className="underline decoration-white/20 hover:text-white/60">CC BY 4.0</a>.</>}
        </p>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   Gesture hint — one discreet line, gone after the first gesture
   ════════════════════════════════════════════════════════════════ */

export function GestureHint({ visible }: { visible: boolean }) {
  return (
    <div
      className={cn(
        "pointer-events-none absolute bottom-24 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap text-[11px] tracking-[0.28em] text-white/45 transition-opacity duration-[1500ms]",
        visible ? "opacity-100" : "opacity-0",
      )}
    >
      <span className="hidden sm:inline">GLISSEZ POUR EXPLORER · ZOOMEZ · TOUCHEZ UN ASTRE</span>
      <span className="sm:hidden">GLISSEZ · PINCEZ · TOUCHEZ UN ASTRE</span>
    </div>
  );
}

export function TonightButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex items-center gap-2 rounded-full border border-white/10 bg-black/45 px-4 py-2 text-[11px] uppercase tracking-[0.3em] text-white/75 backdrop-blur-md transition hover:border-white/25 hover:text-white"
    >
      <Sparkles className="h-3.5 w-3.5 text-white/50 transition group-hover:text-white/80" />
      Ce soir
    </button>
  );
}
