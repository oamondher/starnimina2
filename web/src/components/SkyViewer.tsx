"use client";

import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { X, MapPin, Compass, Sparkles, ExternalLink, Search, Play, Pause, FastForward, SkipForward, Clock } from "lucide-react";
import type { SkyEngine } from "@/lib/sky-engine/SkyEngine";
import type { ObserverLocation, StarPickData } from "@/lib/sky-engine/types";
import { NAMED_STARS, DSO_CATALOG, type NamedStar, type DSOEntry } from "@/lib/sky-engine";
import { cn } from "@/lib/utils";

interface SkyViewerProps {
  location?: ObserverLocation;
  time?: Date;
  showControls?: boolean;
  defaultPanelOpen?: boolean;
  className?: string;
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
  className = "",
}: SkyViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<SkyEngine | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [fov, setFov] = useState(60);
  const [starCount, setStarCount] = useState(0);
  const [showAtmosphere, setShowAtmosphere] = useState(true);
  const [showMilkyWay, setShowMilkyWay] = useState(true);
  const [showConstellationLines, setShowConstellationLines] = useState(true);

  const [showGrid, setShowGrid] = useState(false);
  const [showPlanets, setShowPlanets] = useState(true);
  const [showMoonDisc, setShowMoonDisc] = useState(true);
  const [showDSOs, setShowDSOs] = useState(true);
  const [showHorizon, setShowHorizon] = useState(false);
  const [autoRotate, setAutoRotateState] = useState(true);
  const [selectedLocation, setSelectedLocation] = useState(0);
  const [showPanel, setShowPanel] = useState(defaultPanelOpen);
  const [selectedStar, setSelectedStar] = useState<StarPickData | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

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
        if (p.name.toLowerCase().includes(q)) {
          results.push({ name: `${p.symbol} ${p.name}`, ra: p.ra, dec: p.dec, mag: p.mag, type: 'planet' });
        }
      }
      // Add Moon
      const moon = engineRef.current.getMoon();
      if (moon && 'moon'.includes(q)) {
        results.push({ name: '\uD83C\uDF19 Moon', ra: moon.ra, dec: moon.dec, mag: -12.7, type: 'moon' });
      }
    }

    return results.slice(0, 10);
  }, [searchQuery]);

  /** Navigate camera to a searched star/planet */
  const handleSearchSelect = useCallback((item: { ra: number; dec: number }) => {
    if (engineRef.current) {
      engineRef.current.animateToRaDec(item.ra, item.dec, 15);
    }
    setSearchQuery("");
    setSearchOpen(false);
  }, []);

  // Initialize engine
  useEffect(() => {
    if (!containerRef.current) return;

    let engine: SkyEngine | null = null;

    import("@/lib/sky-engine/SkyEngine").then(({ SkyEngine: SkyEngineClass }) => {
      if (!containerRef.current) return;

      const loc = location ?? PRESET_LOCATIONS[0];
      engine = new SkyEngineClass({
        container: containerRef.current,
        fov: 60,
        minFov: 1,          // Deep zoom — Stellarium-level
        maxFov: 120,
        limitingMagnitude: 7.0,
        location: { lat: loc.lat, lon: loc.lon },
        time: time ?? new Date(),
        showAtmosphere: true,
        showMilkyWay: true,
        showConstellations: true,
        showGrid: false,
        bloomStrength: 1.4,
        bloomRadius: 0.65,
        bloomThreshold: 0.2,
        enablePicking: true,
        onStarClick: (_index: number, meta: StarPickData | null) => {
          if (meta) {
            setSelectedStar(meta);
            setModalOpen(true);
          }
        },
      });

      engineRef.current = engine;
      setLoaded(true);

      // Fetch real stars from the DB so picking has metadata
      fetch("/api/stars?mode=sky")
        .then((r) => r.json())
        .then((data) => {
          if (data.stars && engine) {
            engine.loadAPIStars(data.stars);
            setStarCount(data.stars.length);
          }
        })
        .catch(() => {
          // Fallback: keep procedural catalog (no picking metadata)
          setStarCount(engine?.getStarCount() ?? 0);
        });
    });

    return () => {
      if (engine) {
        engine.dispose();
        engineRef.current = null;
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync FOV and time display with engine
  useEffect(() => {
    if (!loaded) return;
    const interval = setInterval(() => {
      if (engineRef.current) {
        setFov(Math.round(engineRef.current.getFov()));
        if (engineRef.current.getRealTimeMode()) {
          setCurrentTime(engineRef.current.getTime());
        }
      }
    }, 200);
    return () => clearInterval(interval);
  }, [loaded]);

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
    if (engineRef.current) {
      engineRef.current.addTime(hours * 3600 * 1000);
      setCurrentTime(engineRef.current.getTime());
    }
  }, []);

  const handleSetNow = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.setTime(new Date());
      setTimeSpeedState(0);
      engineRef.current.setTimeSpeed(0);
      setCurrentTime(new Date());
    }
  }, []);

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
    <div className={`relative w-full h-full ${className}`}>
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

      {/* ════ Star Info Modal ════ */}
      {modalOpen && selectedStar && (
        <>
          {/* Backdrop */}
          <div
            className="absolute inset-0 z-40 bg-black/50 backdrop-blur-sm"
            onClick={() => { setModalOpen(false); engineRef.current?.clearSelection(); }}
          />
          {/* Modal card */}
          <div className="absolute inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
            <div
              className="pointer-events-auto w-full max-w-sm bg-gradient-to-b from-[#0c0c24] to-[#060612] border border-amber-400/20 rounded-2xl shadow-[0_0_60px_rgba(251,191,36,0.1)] overflow-hidden animate-in fade-in zoom-in-95 duration-200"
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
                      <h3 className="font-playfair text-lg font-bold text-white">
                        {selectedStar.properName || `HIP ${selectedStar.hipId || "—"}`}
                      </h3>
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
                    <p className="text-[9px] uppercase tracking-wider text-gray-500 mb-0.5">Right Ascension</p>
                    <p className="text-sm font-mono text-white">{raToHMS(selectedStar.ra)}</p>
                    <p className="text-[10px] text-gray-600 font-mono">{selectedStar.ra.toFixed(6)}h</p>
                  </div>
                  <div className="bg-white/5 rounded-lg p-2.5">
                    <p className="text-[9px] uppercase tracking-wider text-gray-500 mb-0.5">Declination</p>
                    <p className="text-sm font-mono text-white">{decToDMS(selectedStar.dec)}</p>
                    <p className="text-[10px] text-gray-600 font-mono">{selectedStar.dec.toFixed(6)}°</p>
                  </div>
                </div>
              </div>

              {/* Star properties */}
              <div className="px-5 py-3 border-t border-white/5">
                <div className="flex items-center gap-2 mb-2">
                  <MapPin className="w-3.5 h-3.5 text-amber-400/60" />
                  <span className="text-[10px] uppercase tracking-widest text-amber-400/60 font-semibold">Properties</span>
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Magnitude</span>
                    <span className="text-white font-mono">{selectedStar.mag.toFixed(2)}</span>
                  </div>
                  {selectedStar.spect && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Spectral Type</span>
                      <span className="text-white font-mono">{selectedStar.spect}</span>
                    </div>
                  )}
                  {selectedStar.dist && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Distance</span>
                      <span className="text-white font-mono">{selectedStar.dist.toFixed(1)} pc</span>
                    </div>
                  )}
                  {selectedStar.hipId && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">HIP ID</span>
                      <span className="text-white font-mono">{selectedStar.hipId}</span>
                    </div>
                  )}
                  {selectedStar.isBinary && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Type</span>
                      <span className="text-amber-400 text-xs">Binary Star System ✦</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Availability</span>
                    <span className={cn("text-xs", selectedStar.isAvailable !== false ? "text-green-400" : "text-red-400")}>
                      {selectedStar.isAvailable !== false ? "● Available" : "● Named"}
                    </span>
                  </div>
                </div>
              </div>

              {/* CTA */}
              {selectedStar.isAvailable !== false && (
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
      )}

      {/* HUD overlay */}
      {loaded && showControls && (
        <>
          {/* ════ Star Search Bar ════ */}
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 w-72 sm:w-80">
            <div className="relative">
              <div className="flex items-center bg-black/60 backdrop-blur-md border border-white/10 rounded-xl overflow-hidden focus-within:border-amber-400/30 transition-colors">
                <Search className="w-4 h-4 text-white/40 ml-3 flex-shrink-0" />
                <input
                  type="text"
                  placeholder="Search stars, planets..."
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
                )}item.type === 'dso' ? '\uD83C\uDF0C' : 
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
                        {item.type === 'planet' ? '\uD83E\uDE90' : item.type === 'moon' ? '\uD83C\uDF19' : '\u2B50'}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-sm font-medium truncate">{item.name}</p>
                        <p className="text-white/40 text-[10px] font-mono">
                          Mag {item.mag.toFixed(2)} \u00B7 RA {item.ra.toFixed(2)}h \u00B7 Dec {item.dec >= 0 ? '+' : ''}{item.dec.toFixed(1)}\u00B0
                        </p>
                      </div>
                      <span className="text-amber-400/50 text-xs">\u2192</span>
                    </button>
                  ))}
                </div>
              )}

              {/* No results */}
              {searchOpen && searchQuery.length > 0 && searchResults.length === 0 && (
                <div className="absolute top-full mt-1 w-full bg-black/85 backdrop-blur-lg border border-white/10 rounded-xl overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
                  <div className="px-4 py-3 text-center text-white/40 text-sm">
                    No stars found for \u201C{searchQuery}\u201D
                  </div>
                </div>
              )}
            </div>
          </div>
          {/* Toggle Panel Button */}
          <button
            onClick={() => setShowPanel((v) => !v)}
            className="absolute top-4 right-4 z-20 bg-black/50 backdrop-blur-sm border border-white/10 rounded-lg p-2 hover:bg-white/10 transition-colors"
            title={showPanel ? "Hide controls" : "Show controls"}
          >
            <svg className="w-5 h-5 text-white/80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {showPanel ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              )}
            </svg>
          </button>

          {/* Control Panel */}
          {showPanel && (
            <div className="absolute top-4 left-4 z-20 bg-black/60 backdrop-blur-md border border-white/10 rounded-xl p-4 min-w-[220px] space-y-4">
              {/* FOV / Zoom */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] uppercase tracking-widest text-amber-400/80">Field of View</span>
                  <span className="text-xs text-white/70 tabular-nums">{fov}°</span>
                </div>
                <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400/60 to-amber-400 rounded-full transition-all"
                    style={{ width: `${((120 - fov) / 115) * 100}%` }}
                  />
                </div>
                <p className="text-[9px] text-white/40 mt-1">Scroll to zoom</p>
              </div>

              {/* Location selector */}
              <div>
                <span className="text-[10px] uppercase tracking-widest text-amber-400/80 block mb-1.5">Location</span>
                <select
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white/80 outline-none focus:border-amber-400/40 cursor-pointer"
                  value={selectedLocation}
                  onChange={(e) => handleLocationChange(Number(e.target.value))}
                >
                  {PRESET_LOCATIONS.map((loc, i) => (
                    <option key={i} value={i} className="bg-[#0a0a1a] text-white">
                      {loc.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Toggles */}
              <div className="space-y-2">
                <ToggleSwitch label="Auto-Rotate" checked={autoRotate} onChange={handleAutoRotateToggle} />
                <ToggleSwitch label="Atmosphere" checked={showAtmosphere} onChange={handleAtmosphereToggle} />
                <ToggleSwitch label="Milky Way" checked={showMilkyWay} onChange={handleMilkyWayToggle} />
                <ToggleSwitch label="Constellations" checked={showConstellationLines} onChange={handleConstellationToggle} />
                <ToggleSwitch label="Deep Sky Objects" checked={showDSOs} onChange={handleDSOToggle} />
                <ToggleSwitch label="Horizon" checked={showHorizon} onChange={handleHorizonToggle} />
                <ToggleSwitch label="Coord Grid" checked={showGrid} onChange={handleGridToggle} />
                <ToggleSwitch label="Planets" checked={showPlanets} onChange={handlePlanetsToggle} />
                <ToggleSwitch label="Moon" checked={showMoonDisc} onChange={handleMoonToggle} />
              </div>

              {/* Star count */}
              <div className="pt-2 border-t border-white/5">
                <span className="text-[10px] text-white/30 block">
                  {starCount.toLocaleString()} stars rendered
                </span>
              </div>

              {/* Time Controls */}
              <div className="pt-2 border-t border-white/5">
                <button
                  onClick={() => setShowTimePanel((v) => !v)}
                  className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-amber-400/80 hover:text-amber-400 transition-colors w-full"
                >
                  <Clock className="w-3 h-3" />
                  <span>Time Controls</span>
                  <span className="ml-auto text-white/40">{showTimePanel ? '▾' : '▸'}</span>
                </button>
                
                {showTimePanel && (
                  <div className="mt-2 space-y-2">
                    {/* Current time display */}
                    <div className="bg-white/5 rounded-lg px-2.5 py-1.5">
                      <p className="text-[9px] uppercase tracking-wider text-gray-500 mb-0.5">Observation Time</p>
                      <p className="text-xs font-mono text-white/80">
                        {currentTime.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                      </p>
                      <p className="text-xs font-mono text-white/60">
                        {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </p>
                    </div>

                    {/* Playback controls */}
                    <div className="flex items-center justify-center gap-1">
                      <button
                        onClick={() => handleTimeJump(-6)}
                        className="p-1.5 rounded-lg hover:bg-white/10 text-white/50 hover:text-white transition-colors"
                        title="Back 6 hours"
                      >
                        <SkipForward className="w-3.5 h-3.5 rotate-180" />
                      </button>
                      <button
                        onClick={() => handleTimeJump(-1)}
                        className="p-1.5 rounded-lg hover:bg-white/10 text-white/50 hover:text-white transition-colors"
                        title="Back 1 hour"
                      >
                        <FastForward className="w-3.5 h-3.5 rotate-180" />
                      </button>
                      <button
                        onClick={() => timeSpeed === 0 ? handleTimeSpeed(1) : handleTimeSpeed(0)}
                        className={cn(
                          "p-2 rounded-lg transition-colors",
                          timeSpeed !== 0 ? "bg-amber-400/20 text-amber-400" : "hover:bg-white/10 text-white/60 hover:text-white"
                        )}
                        title={timeSpeed === 0 ? "Play (real-time)" : "Pause"}
                      >
                        {timeSpeed === 0 ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => handleTimeJump(1)}
                        className="p-1.5 rounded-lg hover:bg-white/10 text-white/50 hover:text-white transition-colors"
                        title="Forward 1 hour"
                      >
                        <FastForward className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleTimeJump(6)}
                        className="p-1.5 rounded-lg hover:bg-white/10 text-white/50 hover:text-white transition-colors"
                        title="Forward 6 hours"
                      >
                        <SkipForward className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Speed presets */}
                    <div className="flex items-center gap-1 flex-wrap">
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
                              : "bg-white/5 text-white/50 hover:text-white/80 border border-white/10"
                          )}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    {/* Reset to now */}
                    <button
                      onClick={handleSetNow}
                      className="w-full text-[10px] text-center text-amber-400/60 hover:text-amber-400 transition-colors py-1"
                    >
                      Reset to Now
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Bottom HUD — instructions */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 bg-black/40 backdrop-blur-sm border border-white/5 rounded-full px-4 py-1.5 flex items-center gap-3 text-[10px] text-white/40">
            <span>Click a star for details</span>
            <span className="w-px h-3 bg-white/10" />
            <span>Drag to rotate</span>
            <span className="w-px h-3 bg-white/10" />
            <span>Scroll to zoom</span>
          </div>
        </>
      )}
    </div>
  );
}

/** Small toggle switch component */
function ToggleSwitch({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <label className="flex items-center gap-2 cursor-pointer group">
      <input type="checkbox" checked={checked} onChange={onChange} className="sr-only peer" />
      <div className="w-8 h-4 bg-white/10 rounded-full peer-checked:bg-amber-400/40 relative transition-colors">
        <div className={cn(
          "absolute top-0.5 left-0.5 w-3 h-3 bg-white rounded-full transition-transform",
          checked && "translate-x-4"
        )} />
      </div>
      <span className="text-xs text-white/60 group-hover:text-white/80">{label}</span>
    </label>
  );
}
