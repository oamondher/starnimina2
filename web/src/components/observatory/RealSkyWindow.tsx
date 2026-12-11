"use client";

/* ═══════════════════════════════════════════════════════════════
   The REAL sky engine (/embed/sky, bare immersive, Tunis) in a window,
   flown to a star with the golden constellation reveal.
   - interactive: the visitor drags / zooms the real sky itself
   - look-only: a miniature (pointer-events off), e.g. in the phone mock-up
   If the star is under the Tunis horizon at the time shown, the ground is
   hidden (and the host is told, so it can say so) instead of hiding the star.
   ═══════════════════════════════════════════════════════════════ */

import { useCallback, useEffect, useRef, useState } from "react";
import { Plus, Minus, LocateFixed, Loader2 } from "lucide-react";
import { equatorialToHorizontal } from "@/lib/sky-engine/astro";

const SITE = { lat: 36.81, lon: 10.18 };
const SRC = `/embed/sky?mode=immersive&ui=bare&lat=${SITE.lat}&lon=${SITE.lon}&place=Tunis&tz=Africa%2FTunis`;

export type SkyState = { when: "now" | "tonight"; altitude: number };
export type SkyLabels = { zoomIn: string; zoomOut: string; recenter: string; loading: string };

export default function RealSkyWindow({
  ra, dec, con, fov = 38, scale = 0.6, interactive = false, round = true, labels, onState, title = "Ciel réel",
}: {
  ra: number; dec: number; con?: string | null; fov?: number; scale?: number;
  interactive?: boolean; round?: boolean; labels?: SkyLabels; onState?: (s: SkyState) => void; title?: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [mounted, setMounted] = useState(false);
  const [shown, setShown] = useState(false);
  const view = useRef(fov);
  const below = useRef(false);
  const onStateRef = useRef(onState);
  useEffect(() => { onStateRef.current = onState; }, [onState]);

  // load the engine only when the window comes near the viewport
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setMounted(true); io.disconnect(); }
    }, { rootMargin: "300px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // same instant as the engine: now, or tonight's preview when it is daytime in Tunis
  useEffect(() => {
    let live = true;
    import("@/components/sky/ImmersiveUI").then(({ nightPreviewTime }) => {
      if (!live) return;
      const now = new Date();
      const preview = nightPreviewTime(SITE.lat, SITE.lon, now);
      const { alt } = equatorialToHorizontal(ra, dec, SITE.lat, SITE.lon, preview ?? now);
      below.current = alt < 2;
      onStateRef.current?.({ when: preview ? "tonight" : "now", altitude: alt });
    });
    return () => { live = false; };
  }, [ra, dec]);

  const post = useCallback((msg: object) => {
    frame.current?.contentWindow?.postMessage(msg, window.location.origin);
  }, []);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
      const d = e.data as { source?: string; type?: string } | null;
      if (!d || d.source !== "starnomina-sky") return;
      if (d.type === "sky-ready") setShown(true);
      else if (d.type === "sky-listening") {
        setShown(true);
        if (below.current) post({ type: "setHorizon", show: false });
        post({ type: "reveal", ra, dec, con: con ?? undefined });
      } else if (d.type === "sky-revealed") {
        // the reveal lands close; ease back to the framing asked by the host
        post({ type: "navigateToStar", ra, dec, fov: view.current });
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [ra, dec, con, post]);

  const zoom = (k: number) => {
    view.current = Math.min(100, Math.max(3, view.current * k));
    post({ type: "navigateToStar", ra, dec, fov: view.current });
  };
  const home = () => { view.current = fov; post({ type: "navigateToStar", ra, dec, fov }); };

  const btn = "grid place-items-center w-10 h-10 rounded-full border border-[#e3c372]/35 bg-[#0b0a16]/80 text-[#f0d79a] backdrop-blur hover:bg-[#e3c372]/15 transition";

  return (
    <div className="relative">
      <div ref={wrap}
        className={`relative w-full aspect-square overflow-hidden select-none ${round ? "rounded-full" : "rounded-[1.4rem]"} ${interactive ? "" : "pointer-events-none"}`}
        style={{ background: "radial-gradient(circle at 50% 40%, #161c40, #0a0d22 65%, #04050f)", boxShadow: round ? "0 0 0 1.5px #e3c372, 0 0 40px -8px rgba(227,195,114,0.45)" : undefined }}
        aria-hidden={interactive ? undefined : true}>
        {!shown && (
          <div className="absolute inset-0 grid place-items-center">
            <div className="absolute inset-0 animate-pulse" style={{ background: "radial-gradient(circle at 50% 55%, rgba(227,195,114,0.10), transparent 60%)" }} />
            {labels && <p className="relative flex items-center gap-2 text-xs text-white/50"><Loader2 className="h-4 w-4 animate-spin text-[#e3c372]" /> {labels.loading}</p>}
          </div>
        )}
        {mounted && (
          <iframe
            ref={frame}
            src={SRC}
            title={title}
            tabIndex={interactive ? 0 : -1}
            className="absolute top-0 left-0 border-0 transition-opacity duration-700"
            style={{
              // rendered larger then shrunk: labels and stars keep their real proportions
              width: `${100 / scale}%`, height: `${100 / scale}%`,
              transform: `scale(${scale})`, transformOrigin: "0 0",
              opacity: shown ? 1 : 0, pointerEvents: interactive ? "auto" : "none",
            }}
          />
        )}
        {round && <div className="pointer-events-none absolute inset-0 rounded-full" style={{ boxShadow: "inset 0 0 26px 8px rgba(2,1,8,0.75)" }} />}
      </div>

      {interactive && labels && (
        <div className="mt-3 flex justify-center gap-2">
          <button type="button" className={btn} onClick={() => zoom(0.65)} aria-label={labels.zoomIn} title={labels.zoomIn}><Plus className="w-4 h-4" /></button>
          <button type="button" className={btn} onClick={() => zoom(1.5)} aria-label={labels.zoomOut} title={labels.zoomOut}><Minus className="w-4 h-4" /></button>
          <button type="button" className={btn} onClick={home} aria-label={labels.recenter} title={labels.recenter}><LocateFixed className="w-4 h-4" /></button>
        </div>
      )}
    </div>
  );
}
