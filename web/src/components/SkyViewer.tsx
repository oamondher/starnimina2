"use client";

import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { X, MapPin, Compass, Sparkles, ExternalLink, Search, Play, Pause, FastForward, SkipForward, Clock, RotateCw, Cloud, Milestone, Grid3X3, Globe, Moon, Telescope, Mountain, ImageIcon, Layers, Crosshair, ChevronUp, Settings2, Home, ZoomIn } from "lucide-react";
import Link from "next/link";
import type { SkyEngine } from "@/lib/sky-engine/SkyEngine";
import type { ObserverLocation, StarPickData } from "@/lib/sky-engine/types";
import { NAMED_STARS, DSO_CATALOG, type NamedStar, type DSOEntry } from "@/lib/sky-engine";
import { cn } from "@/lib/utils";
import { bodyAltAz, type BodyName } from "@/lib/sky-engine/ephemeris";
import {
  ObserverBadge, TonightPanel, TonightButton, BodySheet, GestureHint,
  OBSERVER_PRESETS, nightPreviewTime, type ObserverPlace,
} from "@/components/sky/ImmersiveUI";

interface SkyViewerProps {
  location?: ObserverLocation;
  time?: Date;
  showControls?: boolean;
  defaultPanelOpen?: boolean;
  /** Show the photographic Milky Way band. Defaults to true. Set false to avoid the brown haze on marketing embeds. */
  showMilkyWay?: boolean;
  /** Show constellation art overlays. Defaults to true. Set false on lightweight embeds to skip loading 85 textures. */
  showConstellationArt?: boolean;
  className?: string;
  /** When set, clicking a star calls this callback (order mode) instead of showing the info modal */
  onStarSelect?: (star: StarPickData) => void;
  /** Override the star info modal for a specific star (matched by id or hipId) with a client-registered name. */
  customStar?: {
    id?: string;
    hipId?: number | null;
    name: string;
    dedicatedTo?: string | null;
  };
  /**
   * Immersive observer mode (/sky-view): sky oriented for the real place + time,
   * landscape horizon, true-scale planets & Moon, "Ce soir", body sheet. Off elsewhere.
   */
  immersive?: boolean;
  /** Immersive only: start on this observer place (e.g. the phone location passed by the mobile app). */
  observer?: ObserverPlace;
  /** Immersive only: sky without the web HUD (the host app draws its own interface). */
  bare?: boolean;
}

const PRESET_LOCATIONS: { name: string; lat: number; lon: number }[] = [
  { name: "Tunis, Tunisia", lat: 36.81, lon: 10.18 },
  { name: "Sahara Desert", lat: 27.12, lon: 2.48 },
  { name: "Mauna Kea, Hawaii", lat: 19.82, lon: -155.47 },
  { name: "Atacama, Chile", lat: -24.63, lon: -70.40 },
  { name: "Swiss Alps", lat: 46.57, lon: 7.91 },
  { name: "Uluru, Australia", lat: -25.34, lon: 131.04 },
  { name: "Svalbard, Norway", lat: 78.23, lon: 15.63 },
  { name: "Tokyo, Japan", lat: 35.68, lon: 139.69 },
];

/** A star to reveal cinematically ("votre étoile") */
interface RevealDetail {
  ra: number;
  dec: number;
  name?: string;
  constellation?: string | null;
  dedicatedTo?: string | null;
  fly?: boolean;
}

/** Closest catalog star to an RA/Dec (used to find a star's constellation) */
function findNearestStar(stars: StarPickData[], ra: number, dec: number): StarPickData | null {
  const toVec = (r: number, d: number) => {
    const a = (r * 15 * Math.PI) / 180;
    const b = (d * Math.PI) / 180;
    return [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)];
  };
  const [x, y, z] = toVec(ra, dec);
  let best: StarPickData | null = null;
  let bestDot = Math.cos((0.5 * Math.PI) / 180); // within 0.5°
  for (const s of stars) {
    const [sx, sy, sz] = toVec(s.ra, s.dec);
    const dot = x * sx + y * sy + z * sz;
    if (dot > bestDot) { bestDot = dot; best = s; }
  }
  return best;
}

const PLANET_FR: Record<string, string> = {
  Mercury: "Mercure", Venus: "Vénus", Mars: "Mars", Jupiter: "Jupiter",
  Saturn: "Saturne", Uranus: "Uranus", Neptune: "Neptune",
};

/** Convert RA hours to h m s string */
function raToHMS(ra: number): string {
  const h = Math.floor(ra);
  const m = Math.floor((ra - h) * 60);
  const s = ((ra - h - m / 60) * 3600).toFixed(1);
  return `${h}h ${m}m ${s}s`;
}

/** Convert Dec degrees to ° ′ ″ string */
function decToDMS(dec: number): string {
  const sign = dec >= 0 ? "+" : "-";
  const d = Math.abs(dec);
  const deg = Math.floor(d);
  const min = Math.floor((d - deg) * 60);
  const sec = ((d - deg - min / 60) * 3600).toFixed(1);
  return `${sign}${deg}° ${min}′ ${sec}″`;
}

/** Full constellation name from abbreviation */
const CONSTELLATIONS: Record<string, string> = {
  And: "Andromeda", Ant: "Antlia", Aps: "Apus", Aqr: "Aquarius", Aql: "Aquila",
  Ara: "Ara", Ari: "Aries", Aur: "Auriga", Boo: "Boötes", Cae: "Caelum",
  Cam: "Camelopardalis", Cnc: "Cancer", CVn: "Canes Venatici", CMa: "Canis Major",
  CMi: "Canis Minor", Cap: "Capricornus", Car: "Carina", Cas: "Cassiopeia",
  Cen: "Centaurus", Cep: "Cepheus", Cet: "Cetus", Cha: "Chamaeleon",
  Cir: "Circinus", Col: "Columba", Com: "Coma Berenices", CrA: "Corona Australis",
  CrB: "Corona Borealis", Crv: "Corvus", Crt: "Crater", Cru: "Crux",
  Cyg: "Cygnus", Del: "Delphinus", Dor: "Dorado", Dra: "Draco",
  Equ: "Equuleus", Eri: "Eridanus", For: "Fornax", Gem: "Gemini",
  Gru: "Grus", Her: "Hercules", Hor: "Horologium", Hya: "Hydra",
  Hyi: "Hydrus", Ind: "Indus", Lac: "Lacerta", Leo: "Leo",
  LMi: "Leo Minor", Lep: "Lepus", Lib: "Libra", Lup: "Lupus",
  Lyn: "Lynx", Lyr: "Lyra", Men: "Mensa", Mic: "Microscopium",
  Mon: "Monoceros", Mus: "Musca", Nor: "Norma", Oct: "Octans",
  Oph: "Ophiuchus", Ori: "Orion", Pav: "Pavo", Peg: "Pegasus",
  Per: "Perseus", Phe: "Phoenix", Pic: "Pictor", Psc: "Pisces",
  PsA: "Piscis Austrinus", Pup: "Puppis", Pyx: "Pyxis", Ret: "Reticulum",
  Sge: "Sagitta", Sgr: "Sagittarius", Sco: "Scorpius", Scl: "Sculptor",
  Sct: "Scutum", Ser: "Serpens", Sex: "Sextans", Tau: "Taurus",
  Tel: "Telescopium", Tri: "Triangulum", TrA: "Triangulum Australe",
  Tuc: "Tucana", UMa: "Ursa Major", UMi: "Ursa Minor", Vel: "Vela",
  Vir: "Virgo", Vol: "Volans", Vul: "Vulpecula",
};

export default function SkyViewer({
  location,
  time,
  showControls = true,
  defaultPanelOpen = true,
  showMilkyWay: showMilkyWayProp = true,
  showConstellationArt: showConstellationArtProp = true,
  className = "",
  onStarSelect,
  customStar,
  immersive = false,
  observer,
  bare = false,
}: SkyViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<SkyEngine | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [fov, setFov] = useState(60);
  const [fovExact, setFovExact] = useState(60);
  const fovLabel = fovExact >= 2 ? `${Math.round(fovExact)}°` : fovExact >= 1 / 30 ? `${Math.round(fovExact * 60)}′` : `${Math.round(fovExact * 3600)}″`;
  const [starCount, setStarCount] = useState(0);
  const [showAtmosphere, setShowAtmosphere] = useState(false);
  const [showMilkyWay, setShowMilkyWay] = useState(showMilkyWayProp);
  const [showConstellationLines, setShowConstellationLines] = useState(false);
  const [showConstellationArt, setShowConstellationArt] = useState(showConstellationArtProp);

  const [showGrid, setShowGrid] = useState(false);
  const [showPlanets, setShowPlanets] = useState(immersive);
  const [showMoonDisc, setShowMoonDisc] = useState(immersive);
  const [showDSOs, setShowDSOs] = useState(true);
  const [showHorizon, setShowHorizon] = useState(immersive);
  const [autoRotate, setAutoRotateState] = useState(!immersive);
  const [selectedLocation, setSelectedLocation] = useState(0);
  const [showPanel, setShowPanel] = useState(false);
  const [showZoomHint, setShowZoomHint] = useState(false);
  const [cameraAz, setCameraAz] = useState(0);
  const [cameraAlt, setCameraAlt] = useState(0);
  const [selectedStar, setSelectedStar] = useState<StarPickData | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  // ── Immersive mode state ──
  const [place, setPlace] = useState<ObserverPlace>(observer ?? OBSERVER_PRESETS[0]);
  const [selectedBody, setSelectedBody] = useState<BodyName | null>(null);
  const [focusedBody, setFocusedBody] = useState<string | null>(null);
  const [tonightOpen, setTonightOpen] = useState(false);
  const [gestureHint, setGestureHint] = useState(false);
  /** Daylight visit: we show tonight's sky (labelled) instead of a washed-out day sky */
  const [previewNight, setPreviewNight] = useState(false);
  const interactedRef = useRef(false);

  // Keep a ref so the engine callback never captures a stale onStarSelect
  const onStarSelectRef = useRef(onStarSelect);
  onStarSelectRef.current = onStarSelect;

  // ── "Votre étoile" reveal ──
  const apiStarsRef = useRef<StarPickData[]>([]);
  const hintSuppressedRef = useRef(false); // no "zoom" tip on top of a reveal
  const [starsReady, setStarsReady] = useState(false);
  const [revealCard, setRevealCard] = useState<RevealDetail | null>(null);
  const [revealCardVisible, setRevealCardVisible] = useState(false);

  /** Fly to a star, draw its constellation in gold, then show the name card */
  const bareRef = useRef(bare);
  bareRef.current = bare;
  const runReveal = useCallback((detail: RevealDetail) => {
    const engine = engineRef.current;
    if (!engine) return;
    let constellation = detail.constellation ?? null;
    if (!constellation) {
      constellation = findNearestStar(apiStarsRef.current, detail.ra, detail.dec)?.constellation ?? null;
    }
    setRevealCardVisible(false);
    hintSuppressedRef.current = true;
    setShowZoomHint(false);
    engine.revealStar({
      ra: detail.ra,
      dec: detail.dec,
      constellation,
      fly: detail.fly ?? true,
      onComplete: () => {
        window.dispatchEvent(new CustomEvent("sky-revealed", { detail: { ra: detail.ra, dec: detail.dec } }));
        if (detail.name && !bareRef.current) {
          setRevealCard({ ...detail, constellation });
          setRevealCardVisible(true);
        }
      },
    });
  }, []);

  // ── Planet info modal ──
  const [selectedPlanet, setSelectedPlanet] = useState<{
    name: string; ra: number; dec: number; mag: number; symbol: string;
    distAU: number; radiusKm: number; phase: number; description: string;
    angularDiam: number; altAz?: { alt: number; az: number };
  } | null>(null);
  const [planetModalOpen, setPlanetModalOpen] = useState(false);

  // ── Time controls ──
  const [timeSpeed, setTimeSpeedState] = useState(0);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showTimePanel, setShowTimePanel] = useState(false);

  // ── Search state ──
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  /** Searchable objects: named stars + planets + moon + DSOs */
  interface SearchableItem {
    name: string;
    ra: number;
    dec: number;
    mag: number;
    type: 'star' | 'planet' | 'moon' | 'dso';
    /** Solar-System body id ('Jupiter', 'Moon') */
    body?: string;
  }

  /** Filter stars/planets/moon/DSOs by search query */
  const searchResults = useMemo(() => {
    if (searchQuery.length < 1) return [] as SearchableItem[];
    const q = searchQuery.toLowerCase();

    // Start with named stars
    const results: SearchableItem[] = NAMED_STARS
      .filter((s) => s.name.toLowerCase().includes(q))
      .slice(0, 6)
      .map((s) => ({ ...s, type: 'star' as const }));

    // Add DSOs
    for (const dso of DSO_CATALOG) {
      if (dso.name.toLowerCase().includes(q) || dso.id.toLowerCase().includes(q) || dso.desc.toLowerCase().includes(q)) {
        results.push({ name: `${dso.id} — ${dso.name}`, ra: dso.ra, dec: dso.dec, mag: dso.mag, type: 'dso' });
      }
    }

    // Add planets if they match
    if (engineRef.current) {
      const planets = engineRef.current.getPlanets();
      for (const p of planets) {
        const fr = PLANET_FR[p.name] ?? p.name;
        if (p.name.toLowerCase().includes(q) || fr.toLowerCase().includes(q)) {
          results.push({ name: immersive ? fr : `${p.symbol} ${p.name}`, ra: p.ra, dec: p.dec, mag: p.mag, type: 'planet', body: p.name });
        }
      }
      // Add Moon
      const moon = engineRef.current.getMoon();
      if (moon && ('moon'.includes(q) || 'lune'.includes(q))) {
        results.push({ name: immersive ? 'Lune' : '\uD83C\uDF19 Moon', ra: moon.ra, dec: moon.dec, mag: -12.7, type: 'moon', body: 'Moon' });
      }
    }

    return results.slice(0, 10);
  }, [searchQuery, immersive]);

  /** Navigate camera to a searched star/planet */
  const handleSearchSelect = useCallback((item: { ra: number; dec: number; name?: string; type?: string; body?: string }) => {
    if (engineRef.current) {
      if (immersive && item.body) {
        setSelectedBody(item.body as BodyName);
        if (bodyAltAz(item.body as BodyName, place.lat, place.lon, engineRef.current.getTime()).alt > -0.5) {
          engineRef.current.focusBody(item.body);
        }
      } else if (item.type === 'star') {
        runReveal({ ra: item.ra, dec: item.dec, name: item.name });
      } else {
        engineRef.current.animateToRaDec(item.ra, item.dec, 15);
      }
    }
    setSearchQuery("");
    setSearchOpen(false);
  }, [runReveal, immersive, place.lat, place.lon]);

  // Initialize engine
  useEffect(() => {
    if (!containerRef.current) return;

    let engine: SkyEngine | null = null;
    let cancelled = false; // unmounted (or StrictMode re-run) before the engine module loaded

    import("@/lib/sky-engine/SkyEngine").then(({ SkyEngine: SkyEngineClass }) => {
      if (cancelled || !containerRef.current) return;

      const loc = location ?? (immersive ? observer ?? OBSERVER_PRESETS[0] : PRESET_LOCATIONS[0]);
      engine = new SkyEngineClass({
        container: containerRef.current,
        fov: 60,
        minFov: immersive ? undefined : 1, // immersive: engine decides (true-scale planet zoom)
        maxFov: 120,
        immersive,
        limitingMagnitude: 7.0,
        location: { lat: loc.lat, lon: loc.lon },
        time: time ?? new Date(),
        showAtmosphere: false,
        showMilkyWay: showMilkyWayProp,
        showConstellationArt: showConstellationArtProp,
        showConstellations: false,
        showGrid: false,
        showPlanets: immersive,
        showMoon: immersive,
        forceHighQuality: true,
        bloomStrength: 1.4,
        bloomRadius: 0.65,
        bloomThreshold: 0.2,
        enablePicking: true,
        onStarClick: (_index: number, meta: StarPickData | null) => {
          if (meta) {
            if (onStarSelectRef.current) {
              // Order mode: call selection callback
              onStarSelectRef.current(meta);
            } else {
              // Viewer mode: draw its constellation in gold, then show info modal
              engineRef.current?.revealStar({
                ra: meta.ra,
                dec: meta.dec,
                constellation: meta.constellation,
                fly: false,
              });
              setSelectedStar(meta);
              setModalOpen(true);
            }
          }
        },
        onPlanetClick: (planet: unknown) => {
          setSelectedPlanet(planet as typeof selectedPlanet);
          setPlanetModalOpen(true);
        },
        onBodyClick: (name: string) => {
          setTonightOpen(false);
          setSelectedBody(name as BodyName);
        },
      });

      engineRef.current = engine;
      if (immersive) {
        const t = nightPreviewTime(loc.lat, loc.lon, new Date());
        if (t) {
          engine.setTime(t);
          setCurrentTime(t);
          setPreviewNight(true);
        }
      }
      setLoaded(true);

      // Fetch real stars from the DB so picking has metadata
      // Full real catalog on desktop; lighter on phones to keep 60 fps
      const isPhone = window.innerWidth < 768 || /Mobi|Android|iPhone/i.test(navigator.userAgent);
      fetch(`/api/stars?mode=sky&limit=${isPhone ? 5000 : 9000}`)
        .then((r) => r.json())
        .then((data) => {
          if (cancelled) return;
          // An empty answer (fresh DB, outage) must not wipe the built-in bright-star sky
          if (Array.isArray(data.stars) && data.stars.length > 0 && engine) {
            engine.loadAPIStars(data.stars);
            apiStarsRef.current = data.stars;
            setStarCount(data.stars.length);
          }
          setStarsReady(true);
          if (immersive && !new URLSearchParams(window.location.search).has("ra")) engine?.startIntro();
        })
        .catch(() => {
          // Fallback: keep procedural catalog (no picking metadata)
          setStarCount(engine?.getStarCount() ?? 0);
          setStarsReady(true);
          if (immersive) engine?.startIntro();
        });
    });

    return () => {
      cancelled = true;
      if (engine) {
        engine.dispose();
        engineRef.current = null;
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync FOV and time display with engine
  useEffect(() => {
    if (!loaded) return;

    // Show zoom hint once after 4 seconds
    if (new URLSearchParams(window.location.search).has("ra")) hintSuppressedRef.current = true;
    if (immersive) hintSuppressedRef.current = true; // replaced by the discreet gesture line
    const hintTimer = setTimeout(() => {
      if (!hintSuppressedRef.current) setShowZoomHint(true);
    }, 4000);
    const dismissTimer = setTimeout(() => setShowZoomHint(false), 10000);
    const gestureOn = immersive ? setTimeout(() => { if (!interactedRef.current) setGestureHint(true); }, 7000) : undefined;
    const gestureOff = immersive ? setTimeout(() => setGestureHint(false), 15000) : undefined;
    if (immersive && engineRef.current) setTimeSpeedState(engineRef.current.getTimeSpeed());

    const interval = setInterval(() => {
      if (engineRef.current) {
        const f = engineRef.current.getFov();
        setFov(Math.round(f));
        setFovExact(f);
        const dir = engineRef.current.getCameraDirection();
        setCameraAz(Math.round(dir.az));
        setCameraAlt(Math.round(dir.alt));
        if (engineRef.current.getRealTimeMode()) {
          setCurrentTime(engineRef.current.getTime());
        }
        if (immersive) setFocusedBody(engineRef.current.getFocusedBody());
      }
    }, 200);
    return () => {
      clearInterval(interval);
      clearTimeout(hintTimer);
      clearTimeout(dismissTimer);
      if (gestureOn) clearTimeout(gestureOn);
      if (gestureOff) clearTimeout(gestureOff);
    };
  }, [loaded, immersive]);

  // Listen for sky-navigate events (from embed page / WebView postMessage)
  useEffect(() => {
    if (!loaded) return;
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.ra != null && detail?.dec != null && engineRef.current) {
        engineRef.current.animateToRaDec(detail.ra, detail.dec, detail.fov ?? 15);
      }
    };
    window.addEventListener("sky-navigate", handler);
    return () => window.removeEventListener("sky-navigate", handler);
  }, [loaded]);

  // "sky-reveal" events (embed page / WebView / other components) + deep links:
  //   /sky-view?ra=5.92&dec=7.41&name=Hayfa&con=Ori&for=Sarah
  useEffect(() => {
    if (!loaded || !starsReady) return;
    const handler = (e: Event) => {
      const d = (e as CustomEvent).detail as Partial<RevealDetail> | undefined;
      if (d && Number.isFinite(d.ra) && Number.isFinite(d.dec)) {
        runReveal(d as RevealDetail);
      }
    };
    window.addEventListener("sky-reveal", handler);
    // hosts (embed page → iframe parent / WebView) may now send reveals
    window.dispatchEvent(new Event("sky-listening"));

    let timer: ReturnType<typeof setTimeout> | undefined;
    if (showControls) {
      const q = new URLSearchParams(window.location.search);
      const ra = parseFloat(q.get("ra") ?? "");
      const dec = parseFloat(q.get("dec") ?? "");
      if (Number.isFinite(ra) && Number.isFinite(dec) && ra >= 0 && ra < 24 && dec >= -90 && dec <= 90) {
        // Let the sky settle for a beat before the cinematic flight
        timer = setTimeout(() => runReveal({
          ra,
          dec,
          name: q.get("name")?.slice(0, 60) || undefined,
          constellation: q.get("con")?.slice(0, 4) || undefined,
          dedicatedTo: q.get("for")?.slice(0, 60) || undefined,
        }), 900);
      }
    }
    return () => {
      window.removeEventListener("sky-reveal", handler);
      if (timer) clearTimeout(timer);
    };
  }, [loaded, starsReady, showControls, runReveal]);

  // Handlers
  const handleLocationChange = useCallback((idx: number) => {
    setSelectedLocation(idx);
    const loc = PRESET_LOCATIONS[idx];
    if (engineRef.current) {
      engineRef.current.setLocation(loc.lat, loc.lon);
    }
  }, []);

  const handleAtmosphereToggle = useCallback(() => {
    setShowAtmosphere((v) => {
      engineRef.current?.setAtmosphere(!v);
      return !v;
    });
  }, []);

  const handleMilkyWayToggle = useCallback(() => {
    setShowMilkyWay((v) => {
      engineRef.current?.setMilkyWay(!v);
      return !v;
    });
  }, []);

  const handleConstellationToggle = useCallback(() => {
    setShowConstellationLines((v) => {
      engineRef.current?.setConstellations(!v);
      return !v;
    });
  }, []);

  const handleConstellationArtToggle = useCallback(() => {
    setShowConstellationArt((v) => {
      engineRef.current?.setConstellationArt(!v);
      return !v;
    });
  }, []);



  const handleGridToggle = useCallback(() => {
    setShowGrid((v) => {
      engineRef.current?.setGrid(!v);
      return !v;
    });
  }, []);

  const handleDSOToggle = useCallback(() => {
    setShowDSOs((v) => {
      engineRef.current?.setDSOs(!v);
      return !v;
    });
  }, []);

  // hosts may hide/show the ground ("sky-horizon" from the embed bridge)
  useEffect(() => {
    if (!loaded) return;
    const handler = (e: Event) => {
      const show = (e as CustomEvent).detail?.show !== false;
      setShowHorizon(show);
      engineRef.current?.setHorizon(show);
    };
    window.addEventListener("sky-horizon", handler);
    return () => window.removeEventListener("sky-horizon", handler);
  }, [loaded]);

  const handleHorizonToggle = useCallback(() => {
    setShowHorizon((v) => {
      engineRef.current?.setHorizon(!v);
      return !v;
    });
  }, []);

  // ── Time control handlers ──
  const handleTimeSpeed = useCallback((speed: number) => {
    setTimeSpeedState(speed);
    if (engineRef.current) {
      engineRef.current.setTimeSpeed(speed);
    }
  }, []);

  const handleTimeJump = useCallback((hours: number) => {
    setPreviewNight(false);
    if (engineRef.current) {
      engineRef.current.addTime(hours * 3600 * 1000);
      setCurrentTime(engineRef.current.getTime());
    }
  }, []);

  const handleSetNow = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.setTime(new Date());
      // Immersive: "now" means the live sky (real time); legacy keeps the frozen snapshot
      const speed = immersive ? 1 : 0;
      setTimeSpeedState(speed);
      engineRef.current.setTimeSpeed(speed);
      setCurrentTime(new Date());
      setPreviewNight(false);
    }
  }, [immersive]);

  const handlePlace = useCallback((p: ObserverPlace) => {
    setPlace(p);
    const engine = engineRef.current;
    if (!engine) return;
    engine.setLocation(p.lat, p.lon);
    if (previewNight) {
      // Keep showing "tonight" for the new place (or the live sky if it is already night there)
      const t = nightPreviewTime(p.lat, p.lon, new Date());
      engine.setTime(t ?? new Date());
      setCurrentTime(engine.getTime());
      setPreviewNight(!!t);
    }
  }, [previewNight]);

  const exploreBody = useCallback((name: BodyName) => {
    setTonightOpen(false);
    setSelectedBody(name);
    const engine = engineRef.current;
    if (!engine) return;
    // Below the horizon: show its sheet (rise time) instead of diving into the ground
    if (bodyAltAz(name, place.lat, place.lon, engine.getTime()).alt > -0.5) engine.focusBody(name);
  }, [place.lat, place.lon]);

  const handlePlanetsToggle = useCallback(() => {
    setShowPlanets((v) => {
      engineRef.current?.setPlanets(!v);
      return !v;
    });
  }, []);

  const handleMoonToggle = useCallback(() => {
    setShowMoonDisc((v) => {
      engineRef.current?.setMoonVisible(!v);
      return !v;
    });
  }, []);

  const handleAutoRotateToggle = useCallback(() => {
    setAutoRotateState((v) => {
      engineRef.current?.setAutoRotate(!v);
      return !v;
    });
  }, []);

  return (
    <div
      className={cn("relative w-full h-full", immersive && "select-none", className)}
      onPointerDownCapture={() => { if (!interactedRef.current) { interactedRef.current = true; setGestureHint(false); } }}
    >
      {/* Three.js canvas container */}
      <div
        ref={containerRef}
        className="w-full h-full"
        style={{ touchAction: "none" }}
      />

      {/* Loading overlay */}
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#060612]">
          <div className="text-center">
            <div className="w-12 h-12 border-2 border-amber-400/30 border-t-amber-400 rounded-full animate-spin mx-auto mb-4" />
            <p className="text-white/70 text-sm font-light tracking-wider">Rendering the cosmos…</p>
          </div>
        </div>
      )}

      {/* Zoom hint — appears once after 4s, auto-dismisses */}
      {showZoomHint && (
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none animate-in fade-in zoom-in-95 duration-700"
          style={{ animation: 'fadeInOut 6s ease-in-out forwards' }}
        >
          <div className="flex flex-col items-center gap-3 bg-black/60 backdrop-blur-md border border-white/10 rounded-2xl px-6 py-5 shadow-2xl">
            <div className="flex items-center gap-2">
              <ZoomIn className="w-5 h-5 text-amber-400 animate-pulse" />
              <span className="text-white/90 text-sm font-medium tracking-wide">Zoomez pour explorer</span>
            </div>
            <p className="text-white/50 text-xs text-center max-w-[200px] leading-relaxed">
              Utilisez la molette ou le pincement pour découvrir les étoiles de plus près
            </p>
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes fadeInOut {
          0% { opacity: 0; transform: translate(-50%, -50%) scale(0.95); }
          12% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
          75% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
          100% { opacity: 0; transform: translate(-50%, -50%) scale(0.95); }
        }
      `}</style>

      {/* ════ "Votre étoile" reveal card ════ */}
      {revealCard && (
        <div
          className={cn(
            "absolute left-1/2 bottom-20 sm:bottom-24 z-40 w-[calc(100%-32px)] max-w-sm -translate-x-1/2 transition-all duration-1000 ease-out",
            revealCardVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6 pointer-events-none"
          )}
          role="dialog"
          aria-label={revealCard.name}
        >
          <div className="relative overflow-hidden rounded-3xl border border-amber-300/25 bg-black/45 px-6 py-4 text-center shadow-[0_0_60px_rgba(251,191,36,0.14)] backdrop-blur-xl">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-300/70 to-transparent" />
            <button
              type="button"
              onClick={() => { setRevealCardVisible(false); engineRef.current?.clearReveal(); }}
              className="absolute right-3 top-3 rounded-full p-1.5 text-white/40 transition hover:bg-white/10 hover:text-white/80"
              aria-label="Fermer"
            >
              <X className="h-4 w-4" />
            </button>
            <p className="text-[10px] font-semibold uppercase tracking-[0.45em] text-amber-300/80">
              {revealCard.dedicatedTo ? "Votre étoile" : "Étoile"}
            </p>
            <h2
              className="mt-1.5 bg-gradient-to-b from-amber-100 via-amber-300 to-amber-500 bg-clip-text text-2xl font-semibold text-transparent sm:text-3xl"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              {revealCard.name}
            </h2>
            {revealCard.constellation && (
              <p className="mt-2 text-xs uppercase tracking-[0.35em] text-white/60" style={{ fontFamily: "'Cinzel', Georgia, serif" }}>
                Constellation {CONSTELLATIONS[revealCard.constellation] ?? revealCard.constellation}
              </p>
            )}
            {revealCard.dedicatedTo && (
              <p className="mt-2.5 text-sm text-white/75">
                Dédiée à <span className="font-semibold text-white">{revealCard.dedicatedTo}</span>
              </p>
            )}
          </div>
        </div>
      )}

      {/* ════ Star Info Modal ════ */}
      {modalOpen && selectedStar && (() => {
        const isCustom = !!customStar && (
          (customStar.id != null && selectedStar.id === customStar.id) ||
          (customStar.hipId != null && selectedStar.hipId === customStar.hipId)
        );
        const displayName = isCustom
          ? customStar!.name
          : (selectedStar.properName || `HIP ${selectedStar.hipId || "—"}`);
        return (
        <>
          {/* Backdrop */}
          <div
            className="absolute inset-0 z-40 bg-black/50 backdrop-blur-sm"
            onClick={() => { setModalOpen(false); engineRef.current?.clearSelection(); }}
          />
          {/* Modal card */}
          <div className="absolute inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
            <div
              className="pointer-events-auto w-full max-w-md bg-gradient-to-b from-[#0c0c24] to-[#060612] border border-amber-400/20 rounded-2xl shadow-[0_0_60px_rgba(251,191,36,0.1)] overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-[85vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header glow */}
              <div className="relative px-5 pt-5 pb-3">
                <div className="absolute inset-0 bg-gradient-to-b from-amber-400/5 to-transparent" />
                <div className="relative flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-amber-400/10 border border-amber-400/20 flex items-center justify-center">
                      <Sparkles className="w-5 h-5 text-amber-400" />
                    </div>
                    <div>
                      <h3 className={cn(
                        "font-playfair text-lg font-bold",
                        isCustom
                          ? "italic bg-gradient-to-r from-[#CFAE5D] via-[#F5E6A8] to-[#CFAE5D] bg-clip-text text-transparent"
                          : "text-white"
                      )}>
                        {displayName}
                      </h3>
                      {isCustom && customStar!.dedicatedTo && (
                        <p className="text-[10px] text-amber-400/80 mt-0.5">
                          Dedicated to <span className="text-white font-semibold">{customStar!.dedicatedTo}</span>
                        </p>
                      )}
                      {selectedStar.constellation && (
                        <p className="text-xs text-amber-400/70">
                          {CONSTELLATIONS[selectedStar.constellation] || selectedStar.constellation}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => { setModalOpen(false); engineRef.current?.clearSelection(); }}
                    className="p-1 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Coordinates */}
              <div className="px-5 py-3 border-t border-white/5">
                <div className="flex items-center gap-2 mb-2">
                  <Compass className="w-3.5 h-3.5 text-amber-400/60" />
                  <span className="text-[10px] uppercase tracking-widest text-amber-400/60 font-semibold">Coordinates</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-white/5 rounded-lg p-2.5">
                    <p className="text-[9px] uppercase tracking-wider text-gray-500 mb-0.5">RA / Dec</p>
                    <p className="text-sm font-mono text-white">{raToHMS(selectedStar.ra)}</p>
                    <p className="text-xs font-mono text-white/60">{decToDMS(selectedStar.dec)}</p>
                  </div>
                  {selectedStar.altAz && (
                    <div className="bg-white/5 rounded-lg p-2.5">
                      <p className="text-[9px] uppercase tracking-wider text-gray-500 mb-0.5">Az / Alt</p>
                      <p className="text-sm font-mono text-white">{selectedStar.altAz.az.toFixed(1)}°</p>
                      <p className="text-xs font-mono text-white/60">{selectedStar.altAz.alt > 0 ? '+' : ''}{selectedStar.altAz.alt.toFixed(1)}°</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Star properties */}
              <div className="px-5 py-3 border-t border-white/5">
                <div className="flex items-center gap-2 mb-2">
                  <MapPin className="w-3.5 h-3.5 text-amber-400/60" />
                  <span className="text-[10px] uppercase tracking-widest text-amber-400/60 font-semibold">Properties</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-white/5 rounded-lg p-2.5">
                    <p className="text-[9px] uppercase tracking-wider text-gray-500 mb-0.5">Magnitude</p>
                    <p className="text-sm font-mono text-white">{selectedStar.mag.toFixed(2)}</p>
                  </div>
                  {selectedStar.spect && (
                    <div className="bg-white/5 rounded-lg p-2.5">
                      <p className="text-[9px] uppercase tracking-wider text-gray-500 mb-0.5">Spectral Type</p>
                      <p className="text-sm font-mono text-white">{selectedStar.spect}</p>
                    </div>
                  )}
                  {selectedStar.dist && (
                    <div className="bg-white/5 rounded-lg p-2.5">
                      <p className="text-[9px] uppercase tracking-wider text-gray-500 mb-0.5">Distance</p>
                      <p className="text-sm font-mono text-white">{(selectedStar.dist * 3.2616).toFixed(1)} ly</p>
                      <p className="text-[10px] text-gray-600 font-mono">{selectedStar.dist.toFixed(1)} pc</p>
                    </div>
                  )}
                  {selectedStar.hipId && (
                    <div className="bg-white/5 rounded-lg p-2.5">
                      <p className="text-[9px] uppercase tracking-wider text-gray-500 mb-0.5">HIP ID</p>
                      <p className="text-sm font-mono text-white">{selectedStar.hipId}</p>
                    </div>
                  )}
                </div>
                <div className="mt-2 space-y-1.5">
                  {selectedStar.isBinary && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Type</span>
                      <span className="text-amber-400 text-xs">Binary Star System ✦</span>
                    </div>
                  )}
                  {selectedStar.constellation && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Constellation</span>
                      <span className="text-white text-xs">{CONSTELLATIONS[selectedStar.constellation] || selectedStar.constellation}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Availability</span>
                    <span className={cn(
                      "text-xs",
                      isCustom ? "text-amber-400" :
                        (selectedStar.isAvailable !== false ? "text-green-400" : "text-red-400")
                    )}>
                      {isCustom
                        ? "✮ Registered"
                        : (selectedStar.isAvailable !== false ? "● Available" : "● Named")}
                    </span>
                  </div>
                </div>
              </div>

              {/* Wikipedia + links */}
              {!isCustom && selectedStar.properName && (
                <div className="px-5 py-2 border-t border-white/5">
                  <a
                    href={`https://en.wikipedia.org/wiki/${selectedStar.properName}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-amber-400/70 hover:text-amber-400 transition-colors"
                  >
                    More on Wikipedia <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}

              {/* CTA */}
              {!isCustom && selectedStar.isAvailable !== false && (
                <div className="px-5 py-4 border-t border-white/5">
                  <a
                    href={`/order?package=standard&starId=${selectedStar.id}`}
                    className="flex items-center justify-center gap-2 w-full bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold py-2.5 rounded-full text-sm hover:shadow-[0_0_20px_rgba(251,191,36,0.4)] transition-all"
                  >
                    <Sparkles className="w-4 h-4" />
                    Name This Star
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </>
        );
      })()}

      {/* ════ Planet Info Modal ════ */}
      {planetModalOpen && selectedPlanet && (
        <>
          {/* Backdrop */}
          <div
            className="absolute inset-0 z-40 bg-black/50 backdrop-blur-sm"
            onClick={() => setPlanetModalOpen(false)}
          />
          {/* Modal card */}
          <div className="absolute inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
            <div
              className="pointer-events-auto w-full max-w-md bg-gradient-to-b from-[#0c0c24] to-[#060612] border border-blue-400/20 rounded-2xl shadow-[0_0_60px_rgba(100,160,255,0.1)] overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-[85vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="relative px-5 pt-5 pb-3">
                <div className="absolute inset-0 bg-gradient-to-b from-blue-400/5 to-transparent" />
                <div className="relative flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-400/20 to-orange-400/20 border border-amber-400/30 flex items-center justify-center text-2xl">
                      {selectedPlanet.symbol}
                    </div>
                    <div>
                      <h3 className="font-playfair text-xl font-bold text-white">{selectedPlanet.name}</h3>
                      <p className="text-xs text-blue-400/70">Planet</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setPlanetModalOpen(false)}
                    className="p-1 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Key Stats Grid */}
              <div className="px-5 py-3 border-t border-white/5">
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-white/5 rounded-lg p-2.5">
                    <p className="text-[9px] uppercase tracking-wider text-gray-500 mb-0.5">Magnitude</p>
                    <p className="text-sm font-mono text-white">{selectedPlanet.mag.toFixed(2)}</p>
                  </div>
                  <div className="bg-white/5 rounded-lg p-2.5">
                    <p className="text-[9px] uppercase tracking-wider text-gray-500 mb-0.5">Distance</p>
                    <p className="text-sm font-mono text-white">{selectedPlanet.distAU} AU</p>
                  </div>
                  <div className="bg-white/5 rounded-lg p-2.5">
                    <p className="text-[9px] uppercase tracking-wider text-gray-500 mb-0.5">Radius</p>
                    <p className="text-sm font-mono text-white">{selectedPlanet.radiusKm.toLocaleString()} km</p>
                  </div>
                  <div className="bg-white/5 rounded-lg p-2.5">
                    <p className="text-[9px] uppercase tracking-wider text-gray-500 mb-0.5">Phase</p>
                    <p className="text-sm font-mono text-white">{selectedPlanet.phase}%</p>
                  </div>
                </div>
              </div>

              {/* Coordinates */}
              <div className="px-5 py-3 border-t border-white/5">
                <div className="flex items-center gap-2 mb-2">
                  <Compass className="w-3.5 h-3.5 text-blue-400/60" />
                  <span className="text-[10px] uppercase tracking-widest text-blue-400/60 font-semibold">Coordinates</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-white/5 rounded-lg p-2.5">
                    <p className="text-[9px] uppercase tracking-wider text-gray-500 mb-0.5">RA / Dec</p>
                    <p className="text-xs font-mono text-white">{raToHMS(selectedPlanet.ra)}</p>
                    <p className="text-xs font-mono text-white/60">{decToDMS(selectedPlanet.dec)}</p>
                  </div>
                  {selectedPlanet.altAz && (
                    <div className="bg-white/5 rounded-lg p-2.5">
                      <p className="text-[9px] uppercase tracking-wider text-gray-500 mb-0.5">Az / Alt</p>
                      <p className="text-xs font-mono text-white">{selectedPlanet.altAz.az.toFixed(1)}°</p>
                      <p className="text-xs font-mono text-white/60">{selectedPlanet.altAz.alt > 0 ? '+' : ''}{selectedPlanet.altAz.alt.toFixed(1)}°</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Description */}
              {selectedPlanet.description && (
                <div className="px-5 py-3 border-t border-white/5">
                  <p className="text-xs text-white/60 leading-relaxed">{selectedPlanet.description}</p>
                  <a
                    href={`https://en.wikipedia.org/wiki/${selectedPlanet.name}_(planet)`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 mt-2 text-[11px] text-blue-400/70 hover:text-blue-400 transition-colors"
                  >
                    More on Wikipedia <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* ════ Immersive observer UI ════ */}
      {loaded && showControls && immersive && (
        <>
          {!bare && <ObserverBadge place={place} time={currentTime} realTime={timeSpeed === 1} preview={previewNight} onPlace={handlePlace} onNow={handleSetNow} />}
          {!bare && <GestureHint visible={gestureHint} />}
          {selectedBody && (
            <BodySheet
              key={selectedBody}
              name={selectedBody}
              place={place}
              time={currentTime}
              planet={selectedBody === "Moon" ? null : engineRef.current?.getPlanets().find((p) => p.name === selectedBody) ?? null}
              moon={selectedBody === "Moon" ? engineRef.current?.getMoon() ?? null : null}
              focused={focusedBody === selectedBody}
              onExplore={() => engineRef.current?.focusBody(selectedBody)}
              onReturn={() => { engineRef.current?.releaseFocus(true); setSelectedBody(null); }}
              onClose={() => setSelectedBody(null)}
            />
          )}
          {tonightOpen && (
            <TonightPanel place={place} time={currentTime} onSelect={exploreBody} onClose={() => setTonightOpen(false)} />
          )}
        </>
      )}

      {/* HUD overlay */}
      {loaded && showControls && !bare && (
        <>
          {/* ════ Star Search Bar ════ */}
          <div className={cn("absolute top-4 z-30", immersive ? "left-4 right-4 sm:left-1/2 sm:right-auto sm:w-80 sm:-translate-x-1/2" : "left-1/2 -translate-x-1/2 w-72 sm:w-80")}>
            <div className="relative">
              <div className="flex items-center bg-black/60 backdrop-blur-md border border-white/10 rounded-xl overflow-hidden focus-within:border-amber-400/30 transition-colors">
                <Search className="w-4 h-4 text-white/40 ml-3 flex-shrink-0" />
                <input
                  type="text"
                  placeholder={immersive ? "Étoile, planète, Lune…" : "Search stars, planets..."}
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (e.target.value.length > 0) setSearchOpen(true);
                  }}
                  onFocus={() => { if (searchQuery.length > 0) setSearchOpen(true); }}
                  onBlur={() => { setTimeout(() => setSearchOpen(false), 200); }}
                  className="w-full bg-transparent text-white/90 text-sm px-3 py-2.5 outline-none placeholder:text-white/30"
                />
                {searchQuery && (
                  <button
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => { setSearchQuery(""); setSearchOpen(false); }}
                    className="mr-3 text-white/40 hover:text-white/70 flex-shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Search dropdown */}
              {searchOpen && searchResults.length > 0 && (
                <div className="absolute top-full mt-1 w-full bg-black/85 backdrop-blur-lg border border-white/10 rounded-xl overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.5)] max-h-80 overflow-y-auto">
                  {searchResults.map((item, i) => (
                    <button
                      key={`${item.name}-${i}`}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => handleSearchSelect(item)}
                      className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-amber-400/10 transition-colors text-left border-b border-white/5 last:border-b-0"
                    >
                      <span className="text-lg flex-shrink-0">
                        {item.type === 'planet' ? '\uD83E\uDE90' : item.type === 'moon' ? '\uD83C\uDF19' : item.type === 'dso' ? '\uD83C\uDF0C' : '\u2B50'}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-sm font-medium truncate">{item.name}</p>
                        <p className="text-white/40 text-[10px] font-mono">
                          Mag {item.mag.toFixed(2)} · RA {item.ra.toFixed(2)}h · Dec {item.dec >= 0 ? '+' : ''}{item.dec.toFixed(1)}°
                        </p>
                      </div>
                      <span className="text-amber-400/50 text-xs">→</span>
                    </button>
                  ))}
                </div>
              )}

              {/* No results */}
              {searchOpen && searchQuery.length > 0 && searchResults.length === 0 && (
                <div className="absolute top-full mt-1 w-full bg-black/85 backdrop-blur-lg border border-white/10 rounded-xl overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
                  <div className="px-4 py-3 text-center text-white/40 text-sm">
                    {immersive ? <>Aucun résultat pour &ldquo;{searchQuery}&rdquo;</> : <>No stars found for &ldquo;{searchQuery}&rdquo;</>}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ════ Top-right: Compass + FOV + Star count ════ */}
          <div className={cn("absolute right-4 z-20 flex flex-col items-end gap-2", immersive ? "bottom-[5.5rem] sm:bottom-auto sm:top-4" : "top-4")}>
            {/* Compass mini-map (immersive phones: the horizon itself carries N/E/S/O) */}
            <div className={cn("bg-black/60 backdrop-blur-md border border-white/10 rounded-2xl p-3 shadow-lg", immersive && "hidden sm:block")}>
              <div className="relative w-16 h-16">
                {/* Compass ring */}
                <svg viewBox="0 0 64 64" className="w-full h-full">
                  <circle cx="32" cy="32" r="30" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
                  <circle cx="32" cy="32" r="22" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="0.5" />
                  {/* Cardinal directions */}
                  <text x="32" y="8" textAnchor="middle" fill="rgba(251,191,36,0.8)" fontSize="7" fontWeight="bold" fontFamily="monospace">N</text>
                  <text x="32" y="61" textAnchor="middle" fill="rgba(255,255,255,0.3)" fontSize="6" fontFamily="monospace">S</text>
                  <text x="5" y="34" textAnchor="middle" fill="rgba(255,255,255,0.3)" fontSize="6" fontFamily="monospace">{immersive ? "O" : "W"}</text>
                  <text x="59" y="34" textAnchor="middle" fill="rgba(255,255,255,0.3)" fontSize="6" fontFamily="monospace">E</text>
                  {/* Compass needle (rotates with azimuth) */}
                  <g transform={`rotate(${cameraAz}, 32, 32)`}>
                    {/* North pointer (amber) */}
                    <polygon points="32,13 29,28 35,28" fill="rgba(251,191,36,0.7)" />
                    {/* South pointer (dim) */}
                    <polygon points="32,51 29,36 35,36" fill="rgba(255,255,255,0.15)" />
                  </g>
                  {/* Center dot */}
                  <circle cx="32" cy="32" r="2" fill="rgba(251,191,36,0.5)" />
                </svg>
              </div>
              {/* Az / Alt readout */}
              <div className="mt-1.5 text-center space-y-0.5">
                <p className="text-[9px] font-mono text-white/60 tabular-nums">
                  Az {cameraAz}° · Alt {cameraAlt > 0 ? '+' : ''}{cameraAlt}°
                </p>
              </div>
            </div>
            {/* FOV + stars badges */}
            <div className="flex items-center gap-1.5">
              <div className="bg-black/50 backdrop-blur-sm border border-white/10 rounded-full px-2.5 py-1 flex items-center gap-1.5">
                <Crosshair className="w-3 h-3 text-white/40" />
                <span className="text-[10px] text-white/70 font-mono tabular-nums">{immersive ? fovLabel : `${fov}°`}</span>
              </div>
              <div className="bg-black/50 backdrop-blur-sm border border-white/10 rounded-full px-2.5 py-1 flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-amber-400/60" />
                <span className="text-[10px] text-white/50">{starCount.toLocaleString()}</span>
              </div>
            </div>
            {immersive && <TonightButton onClick={() => { setSelectedBody(null); setTonightOpen((v) => !v); }} />}
          </div>

          {/* ════ MODERN BOTTOM CONTROL BAR ════ */}
          <div className="absolute bottom-0 left-0 right-0 z-20">
            {/* Expanded panel (appears above the bar) */}
            {showPanel && (
              <div className="mx-auto max-w-2xl px-4 pb-2 animate-in slide-in-from-bottom-4 duration-200">
                <div className="bg-black/70 backdrop-blur-xl border border-white/10 rounded-2xl p-4 shadow-[0_-8px_40px_rgba(0,0,0,0.5)]">

                  {/* Location selector (immersive: top-left observer badge) */}
                  {!immersive && <div className="mb-4">
                    <div className="flex items-center gap-2 mb-2">
                      <MapPin className="w-3.5 h-3.5 text-amber-400/70" />
                      <span className="text-[10px] uppercase tracking-[0.2em] text-white/50 font-medium">Location</span>
                    </div>
                    <select
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs text-white/80 outline-none focus:border-amber-400/40 cursor-pointer"
                      value={selectedLocation}
                      onChange={(e) => handleLocationChange(Number(e.target.value))}
                    >
                      {PRESET_LOCATIONS.map((loc, i) => (
                        <option key={i} value={i} className="bg-[#0a0a1a] text-white">
                          {loc.name}
                        </option>
                      ))}
                    </select>
                  </div>}

                  {/* Toggle grid */}
                  {immersive ? (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    <ToggleChip icon={<ImageIcon className="w-3.5 h-3.5" />} label="Figures" active={showConstellationArt} onClick={handleConstellationArtToggle} />
                    <ToggleChip icon={<Milestone className="w-3.5 h-3.5" />} label="Tracés" active={showConstellationLines} onClick={handleConstellationToggle} />
                    <ToggleChip icon={<Layers className="w-3.5 h-3.5" />} label="Voie lactée" active={showMilkyWay} onClick={handleMilkyWayToggle} />
                    <ToggleChip icon={<Telescope className="w-3.5 h-3.5" />} label="Ciel profond" active={showDSOs} onClick={handleDSOToggle} />
                    <ToggleChip icon={<Globe className="w-3.5 h-3.5" />} label="Planètes" active={showPlanets} onClick={handlePlanetsToggle} />
                    <ToggleChip icon={<Moon className="w-3.5 h-3.5" />} label="Lune" active={showMoonDisc} onClick={handleMoonToggle} />
                    <ToggleChip icon={<Mountain className="w-3.5 h-3.5" />} label="Paysage" active={showHorizon} onClick={handleHorizonToggle} />
                    <ToggleChip icon={<Grid3X3 className="w-3.5 h-3.5" />} label="Grille" active={showGrid} onClick={handleGridToggle} />
                  </div>
                  ) : (
                  <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                    <ToggleChip icon={<RotateCw className="w-3.5 h-3.5" />} label="Rotate" active={autoRotate} onClick={handleAutoRotateToggle} />
                    <ToggleChip icon={<Cloud className="w-3.5 h-3.5" />} label="Atmo" active={showAtmosphere} onClick={handleAtmosphereToggle} />
                    <ToggleChip icon={<Layers className="w-3.5 h-3.5" />} label="Milky Way" active={showMilkyWay} onClick={handleMilkyWayToggle} />
                    <ToggleChip icon={<Milestone className="w-3.5 h-3.5" />} label="Lines" active={showConstellationLines} onClick={handleConstellationToggle} />
                    <ToggleChip icon={<ImageIcon className="w-3.5 h-3.5" />} label="Art" active={showConstellationArt} onClick={handleConstellationArtToggle} />
                    <ToggleChip icon={<Telescope className="w-3.5 h-3.5" />} label="DSO" active={showDSOs} onClick={handleDSOToggle} />
                    <ToggleChip icon={<Mountain className="w-3.5 h-3.5" />} label="Horizon" active={showHorizon} onClick={handleHorizonToggle} />
                    <ToggleChip icon={<Grid3X3 className="w-3.5 h-3.5" />} label="Grid" active={showGrid} onClick={handleGridToggle} />
                    <ToggleChip icon={<Globe className="w-3.5 h-3.5" />} label="Planets" active={showPlanets} onClick={handlePlanetsToggle} />
                    <ToggleChip icon={<Moon className="w-3.5 h-3.5" />} label="Moon" active={showMoonDisc} onClick={handleMoonToggle} />
                  </div>
                  )}

                  {/* Time Controls */}
                  <div className="mt-4 pt-3 border-t border-white/5">
                    <div className="flex items-center gap-2 mb-2">
                      <Clock className="w-3.5 h-3.5 text-amber-400/70" />
                      <span className="text-[10px] uppercase tracking-[0.2em] text-white/50 font-medium">{immersive ? "Temps" : "Time"}</span>
                      <span className="ml-auto text-[10px] font-mono text-white/40">
                        {immersive
                          ? `${currentTime.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: place.tz })} ${currentTime.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: place.tz })}`
                          : `${currentTime.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} ${currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`}
                      </span>
                    </div>

                    <div className="flex items-center justify-center gap-1.5">
                      <button onClick={() => handleTimeJump(-6)} className="p-1.5 rounded-lg hover:bg-white/10 text-white/40 hover:text-white transition-colors" title="Back 6 hours">
                        <SkipForward className="w-3.5 h-3.5 rotate-180" />
                      </button>
                      <button onClick={() => handleTimeJump(-1)} className="p-1.5 rounded-lg hover:bg-white/10 text-white/40 hover:text-white transition-colors" title="Back 1 hour">
                        <FastForward className="w-3.5 h-3.5 rotate-180" />
                      </button>
                      <button
                        onClick={() => timeSpeed === 0 ? handleTimeSpeed(1) : handleTimeSpeed(0)}
                        className={cn(
                          "p-2 rounded-lg transition-colors",
                          timeSpeed !== 0 ? "bg-amber-400/20 text-amber-400" : "hover:bg-white/10 text-white/50 hover:text-white"
                        )}
                        title={timeSpeed === 0 ? "Play (real-time)" : "Pause"}
                      >
                        {timeSpeed === 0 ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                      </button>
                      <button onClick={() => handleTimeJump(1)} className="p-1.5 rounded-lg hover:bg-white/10 text-white/40 hover:text-white transition-colors" title="Forward 1 hour">
                        <FastForward className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => handleTimeJump(6)} className="p-1.5 rounded-lg hover:bg-white/10 text-white/40 hover:text-white transition-colors" title="Forward 6 hours">
                        <SkipForward className="w-3.5 h-3.5" />
                      </button>

                      <span className="mx-1 w-px h-5 bg-white/10" />

                      {/* Speed presets */}
                      {[
                        { label: '1×', speed: 1 },
                        { label: '60×', speed: 60 },
                        { label: '300×', speed: 300 },
                        { label: '3600×', speed: 3600 },
                      ].map(({ label, speed }) => (
                        <button
                          key={label}
                          onClick={() => handleTimeSpeed(speed)}
                          className={cn(
                            "px-2 py-0.5 rounded text-[10px] font-mono transition-colors",
                            timeSpeed === speed
                              ? "bg-amber-400/20 text-amber-400 border border-amber-400/30"
                              : "bg-white/5 text-white/40 hover:text-white/70 border border-white/5"
                          )}
                        >
                          {label}
                        </button>
                      ))}

                      <span className="mx-1 w-px h-5 bg-white/10" />
                      <button onClick={handleSetNow} className="text-[10px] text-amber-400/60 hover:text-amber-400 transition-colors px-2 py-0.5">{immersive ? "Maintenant" : "Now"}</button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Bottom bar — always visible */}
            <div className="bg-gradient-to-t from-black/80 via-black/40 to-transparent pt-8 pb-4 px-4">
              <div className="mx-auto max-w-lg flex items-center justify-center gap-3">
                {/* Retour à l'accueil */}

                <span className="hidden sm:inline w-px h-4 bg-white/10" />

                {/* Toggle panel button */}
                <button
                  onClick={() => setShowPanel((v) => !v)}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-full border transition-all duration-200",
                    showPanel
                      ? "bg-amber-400/15 border-amber-400/30 text-amber-400"
                      : "bg-white/5 border-white/10 text-white/60 hover:bg-white/10 hover:text-white/80"
                  )}
                >
                  <Settings2 className="w-4 h-4" />
                  <span className="text-xs font-medium tracking-wide">{immersive ? "Réglages" : "Controls"}</span>
                  <ChevronUp className={cn("w-3.5 h-3.5 transition-transform", showPanel && "rotate-180")} />
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/** Toggle chip component — compact icon + label button */
function ToggleChip({ icon, label, active, onClick }: { icon: React.ReactNode; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-all duration-150 border",
        active
          ? "bg-amber-400/15 border-amber-400/25 text-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.1)]"
          : "bg-white/5 border-white/5 text-white/40 hover:bg-white/10 hover:text-white/60"
      )}
    >
      {icon}
      <span className="truncate">{label}</span>
    </button>
  );
}
