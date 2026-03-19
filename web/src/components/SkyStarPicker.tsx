"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import type { SkyEngine } from "@/lib/sky-engine/SkyEngine";
import type { StarPickData } from "@/lib/sky-engine/types";
import { MapPin, Sparkles, Maximize2, Minimize2, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarResult {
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
}

interface SkyStarPickerProps {
  lat: number;
  lng: number;
  minMag?: number;
  maxMag?: number;
  constellation?: string;
  packageType?: string;
  selected: StarResult | null;
  onSelect: (star: StarResult) => void;
  selectedSecond?: StarResult | null;
  onSelectSecond?: (star: StarResult | null) => void;
}

function constellationFullName(abbr: string): string {
  const names: Record<string, string> = {
    And: "Andromeda", Aql: "Aquila", Aqr: "Aquarius", Ara: "Ara", Ari: "Aries",
    Aur: "Auriga", Boo: "Boötes", CMa: "Canis Major", CMi: "Canis Minor",
    Cnc: "Cancer", CVn: "Canes Venatici", Cap: "Capricornus", Car: "Carina",
    Cas: "Cassiopeia", Cen: "Centaurus", Cep: "Cepheus", Cet: "Cetus",
    Col: "Columba", Com: "Coma Berenices", CrA: "Corona Australis",
    CrB: "Corona Borealis", Crv: "Corvus", Crt: "Crater", Cru: "Crux",
    Cyg: "Cygnus", Del: "Delphinus", Dra: "Draco", Eri: "Eridanus",
    Gem: "Gemini", Gru: "Grus", Her: "Hercules", Hor: "Horologium",
    Hya: "Hydra", Lac: "Lacerta", Leo: "Leo", Lep: "Lepus", Lib: "Libra",
    Lup: "Lupus", Lyn: "Lynx", Lyr: "Lyra", Mon: "Monoceros", Mus: "Musca",
    Nor: "Norma", Oph: "Ophiuchus", Ori: "Orion", Pav: "Pavo", Peg: "Pegasus",
    Per: "Perseus", Phe: "Phoenix", Pic: "Pictor", PsA: "Piscis Austrinus",
    Psc: "Pisces", Pup: "Puppis", Pyx: "Pyxis", Sco: "Scorpius", Scl: "Sculptor",
    Sct: "Scutum", Ser: "Serpens", Sex: "Sextans", Sge: "Sagitta",
    Sgr: "Sagittarius", Tau: "Taurus", Tri: "Triangulum", TrA: "Triangulum Australe",
    UMa: "Ursa Major", UMi: "Ursa Minor", Vel: "Vela", Vir: "Virgo", Vol: "Volans",
    Vul: "Vulpecula",
  };
  return names[abbr] ?? abbr;
}

export default function SkyStarPicker({
  lat,
  lng,
  minMag = 1,
  maxMag = 6.5,
  constellation,
  packageType = "standard",
  selected,
  onSelect,
  selectedSecond,
  onSelectSecond,
}: SkyStarPickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<SkyEngine | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [starCount, setStarCount] = useState(0);
  const [hoveredStar, setHoveredStar] = useState<StarPickData | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const starsRef = useRef<StarResult[]>([]);

  const isBinary = packageType === "binary";
  const [binarySlot, setBinarySlot] = useState<1 | 2>(1);

  // Refs to avoid stale closures in the engine click callback
  const binarySlotRef = useRef(binarySlot);
  binarySlotRef.current = binarySlot;
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const onSelectSecondRef = useRef(onSelectSecond);
  onSelectSecondRef.current = onSelectSecond;
  const isBinaryRef = useRef(isBinary);
  isBinaryRef.current = isBinary;

  const toggleFullscreen = useCallback(() => {
    if (!wrapperRef.current) return;
    if (!isFullscreen) {
      wrapperRef.current.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  }, [isFullscreen]);

  useEffect(() => {
    const handleFS = () => {
      setIsFullscreen(!!document.fullscreenElement);
      setTimeout(() => window.dispatchEvent(new Event("resize")), 100);
    };
    document.addEventListener("fullscreenchange", handleFS);
    return () => document.removeEventListener("fullscreenchange", handleFS);
  }, []);

  // Fetch stars from API and initialize engine
  useEffect(() => {
    if (!containerRef.current) return;

    let engine: SkyEngine | null = null;
    let cancelled = false;

    const params = new URLSearchParams({
      mode: "sky",
      lat: lat.toString(),
      lng: lng.toString(),
      minMag: minMag.toString(),
      maxMag: maxMag.toString(),
      ...(packageType === "binary" ? { package: "binary" } : {}),
      ...(constellation ? { constellation } : {}),
    });

    // Fetch stars then initialize engine
    Promise.all([
      fetch(`/api/stars?${params}`).then(r => r.json()),
      import("@/lib/sky-engine/SkyEngine"),
    ]).then(([data, { SkyEngine: SkyEngineClass }]) => {
      if (cancelled || !containerRef.current) return;

      const stars: StarResult[] = data.stars || [];
      starsRef.current = stars;

      engine = new SkyEngineClass({
        container: containerRef.current,
        fov: 60,
        minFov: 10,
        maxFov: 120,
        limitingMagnitude: maxMag,
        location: { lat, lon: lng },
        time: new Date(),
        showAtmosphere: false,
        showMilkyWay: true,
        bloomStrength: 0.6,
        bloomRadius: 0.3,
        bloomThreshold: 0.5,
        enablePicking: true,
        onStarClick: (_index: number, meta: StarPickData | null) => {
          if (!meta) return;
          setHoveredStar(meta);

          if (!meta.isAvailable) {
            setErrorMsg(`${meta.properName ?? `HIP ${meta.hipId}`} — already registered`);
            setTimeout(() => setErrorMsg(null), 3000);
            return;
          }

          setErrorMsg(null);

          const starResult: StarResult = {
            id: meta.id, ra: meta.ra, dec: meta.dec, mag: meta.mag,
            spect: meta.spect, constellation: meta.constellation,
            properName: meta.properName, dist: meta.dist,
            isBinary: meta.isBinary, hipId: meta.hipId,
            isAvailable: meta.isAvailable,
          };

          if (isBinaryRef.current) {
            if (binarySlotRef.current === 1) {
              onSelectRef.current(starResult);
              setBinarySlot(2);
            } else {
              if (selectedRef.current && starResult.id === selectedRef.current.id) {
                setErrorMsg("Please choose a different star for the second name");
                setTimeout(() => setErrorMsg(null), 3000);
                return;
              }
              onSelectSecondRef.current?.(starResult);
              setBinarySlot(1);
            }
          } else {
            onSelectRef.current(starResult);
          }
        },
      });

      // Load API stars into the engine
      const apiStarData: StarPickData[] = stars.map(s => ({
        id: s.id, ra: s.ra, dec: s.dec, mag: s.mag,
        spect: s.spect, constellation: s.constellation,
        properName: s.properName, dist: s.dist,
        isBinary: s.isBinary, hipId: s.hipId,
        isAvailable: s.isAvailable,
      }));

      engine.loadAPIStars(apiStarData);
      engineRef.current = engine;
      setStarCount(stars.length);
      setLoaded(true);
    });

    return () => {
      cancelled = true;
      if (engine) {
        engine.dispose();
        engineRef.current = null;
      }
    };
  }, [lat, lng, minMag, maxMag, constellation, packageType]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      ref={wrapperRef}
      className={cn(
        "relative w-full overflow-hidden border border-indigo-500/20 bg-[#060612]",
        isFullscreen ? "rounded-none" : "rounded-xl",
      )}
      style={{ height: isFullscreen ? "100vh" : "60vh", minHeight: isFullscreen ? "100vh" : 400 }}
    >
      {/* Three.js container */}
      <div ref={containerRef} className="w-full h-full" style={{ touchAction: "none" }} />

      {/* Loading overlay */}
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#060612]">
          <div className="text-center">
            <div className="w-10 h-10 border-2 border-amber-400/30 border-t-amber-400 rounded-full animate-spin mx-auto mb-3" />
            <p className="text-white/60 text-sm">Loading 3D sky…</p>
          </div>
        </div>
      )}

      {/* Fullscreen toggle */}
      {loaded && (
        <button
          onClick={toggleFullscreen}
          className="absolute top-3 right-3 z-20 bg-black/60 backdrop-blur-sm border border-white/10 rounded-lg p-2 hover:bg-white/10 transition-colors"
          title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4 text-white/70" /> : <Maximize2 className="w-4 h-4 text-white/70" />}
        </button>
      )}

      {/* Binary mode: dual selection slots */}
      {isBinary && loaded && (
        <div className="absolute top-3 left-3 right-14 z-20">
          <div className="bg-black/70 backdrop-blur-md border border-purple-400/30 rounded-xl px-4 py-3">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <span className="text-xs font-semibold text-purple-300 uppercase tracking-wider">Binary Star — Select 2 Stars</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setBinarySlot(1)}
                className={cn("p-2 rounded-lg border text-left transition-all text-xs",
                  binarySlot === 1 ? "border-yellow-400/50 bg-yellow-400/5"
                    : selected ? "border-green-500/30 bg-green-500/5" : "border-white/10 bg-white/5"
                )}>
                <span className="text-[10px] uppercase tracking-wider text-gray-500">Star 1 {binarySlot === 1 && "← selecting"}</span>
                {selected ? (
                  <div className="mt-1">
                    <p className="text-yellow-300 font-semibold truncate">{selected.properName ?? `HIP ${selected.hipId ?? selected.id.slice(0, 6)}`}</p>
                    <p className="text-gray-500 text-[10px]">Mag {selected.mag.toFixed(2)}</p>
                  </div>
                ) : <p className="text-gray-600 mt-1">Click a star…</p>}
              </button>
              <button type="button" onClick={() => setBinarySlot(2)}
                className={cn("p-2 rounded-lg border text-left transition-all text-xs",
                  binarySlot === 2 ? "border-yellow-400/50 bg-yellow-400/5"
                    : selectedSecond ? "border-green-500/30 bg-green-500/5" : "border-white/10 bg-white/5"
                )}>
                <span className="text-[10px] uppercase tracking-wider text-gray-500">Star 2 {binarySlot === 2 && "← selecting"}</span>
                {selectedSecond ? (
                  <div className="mt-1">
                    <p className="text-yellow-300 font-semibold truncate">{selectedSecond.properName ?? `HIP ${selectedSecond.hipId ?? selectedSecond.id.slice(0, 6)}`}</p>
                    <p className="text-gray-500 text-[10px]">Mag {selectedSecond.mag.toFixed(2)}</p>
                  </div>
                ) : <p className="text-gray-600 mt-1">Click a star…</p>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Non-binary: Selected star info bar with surcharge */}
      {!isBinary && selected && (
        <div className="absolute top-3 left-3 right-14 z-20">
          <div className="bg-black/70 backdrop-blur-md border border-yellow-400/30 rounded-xl px-4 py-3 flex items-center gap-3">
            <div className="text-yellow-400 text-lg">★</div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-yellow-300 text-sm truncate">
                {selected.properName ?? `HIP ${selected.hipId ?? selected.id.slice(0, 8)}`}
              </p>
              <p className="text-[11px] text-gray-400">
                RA {selected.ra.toFixed(4)}h · Dec {selected.dec.toFixed(4)}°
                · Mag {selected.mag.toFixed(2)}
                {selected.constellation ? ` · ${constellationFullName(selected.constellation)}` : ""}
              </p>
            </div>
            {selected.isAvailable ? (
              <span className="text-[10px] bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full whitespace-nowrap">✓ Available</span>
            ) : (
              <span className="text-[10px] bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full whitespace-nowrap">Taken</span>
            )}
          </div>
        </div>
      )}

      {/* Error message (e.g. star already taken) */}
      {errorMsg && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-30 max-w-sm animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="bg-red-950/90 backdrop-blur-sm border border-red-500/30 rounded-xl px-4 py-3 flex items-center gap-3">
            <p className="text-sm text-red-200 font-medium">{errorMsg}</p>
            <button onClick={() => setErrorMsg(null)} className="text-red-400/50 hover:text-red-300">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Bottom HUD */}
      {loaded && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3">
          <div className="bg-black/50 backdrop-blur-sm border border-white/10 rounded-full px-4 py-1.5 flex items-center gap-3 text-[10px] text-white/50">
            <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{lat.toFixed(1)}°, {lng.toFixed(1)}°</span>
            <span className="w-px h-3 bg-white/10" />
            <span>{starCount} stars</span>
            <span className="w-px h-3 bg-white/10" />
            <span>{isBinary ? "Click 2 stars to select" : "Click a star to select"} · Drag to rotate · Scroll to zoom</span>
          </div>
        </div>
      )}
    </div>
  );
}
