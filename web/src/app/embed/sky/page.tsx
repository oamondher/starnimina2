"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo } from "react";
import type { ObserverPlace } from "@/components/sky/ImmersiveUI";

const SkyViewer = dynamic(() => import("@/components/SkyViewer"), { ssr: false });

/**
 * Sky viewer for the mobile app WebView (and other embeds).
 *
 * Legacy (default): free-spinning sky over Tunis, used by older embeds.
 * `?mode=immersive`: the real sky (/sky-view engine) for the observer passed in
 *   `lat`, `lon`, `place`, `tz`; the star in `ra`, `dec`, `name`, `con`, `for` gets
 *   the cinematic reveal.
 *
 * WebView / same-origin iframe bridge (JSON messages; iframe hosts get `source: "starnomina-sky"`):
 *   in : {type:"navigateToStar", ra, dec, fov?} · {type:"reveal", ra, dec, name?, con?, for?}
 *        · {type:"setHorizon", show} (hide the ground, e.g. to show a star that is below it)
 *   out: {type:"sky-ready"} · {type:"sky-listening"} (reveals are accepted from now on)
 *        · {type:"sky-revealed"} (the flight to the star has landed)
 * `&ui=bare`: no web HUD (search, place badge, controls, reveal card) — the app draws its own.
 */
function num(v: string | null, min: number, max: number): number | undefined {
  if (v == null) return undefined;
  const n = parseFloat(v);
  return Number.isFinite(n) && n >= min && n <= max ? n : undefined;
}

function postToApp(msg: object) {
  try {
    const w = window as unknown as { ReactNativeWebView?: { postMessage: (s: string) => void } };
    w.ReactNativeWebView?.postMessage(JSON.stringify(msg));
  } catch {
    // not inside the app
  }
  // Same-origin iframe host (e.g. the homepage star lens)
  try {
    if (window.parent !== window) window.parent.postMessage({ ...msg, source: "starnomina-sky" }, window.location.origin);
  } catch {
    // cross-origin parent: ignore
  }
}

function EmbedSkyContent() {
  const params = useSearchParams();
  const immersive = params.get("mode") === "immersive";
  const bare = immersive && params.get("ui") === "bare";
  const art = params.get("art") !== "0";

  const observer = useMemo<ObserverPlace | undefined>(() => {
    const lat = num(params.get("lat"), -90, 90);
    const lon = num(params.get("lon"), -180, 180);
    if (lat == null || lon == null) return undefined;
    const tz = params.get("tz")?.slice(0, 64) || undefined;
    let validTz: string | undefined;
    if (tz) {
      try { new Intl.DateTimeFormat("fr-FR", { timeZone: tz }); validTz = tz; } catch { validTz = undefined; }
    }
    return { name: params.get("place")?.slice(0, 40) || "Ma position", lat, lon, tz: validTz };
  }, [params]);

  // Messages from the React Native WebView (Android dispatches on document, iOS on window)
  useEffect(() => {
    const handler = (e: Event) => {
      const raw = (e as MessageEvent).data;
      let data: Record<string, unknown>;
      try {
        data = typeof raw === "string" ? JSON.parse(raw) : raw;
      } catch {
        return;
      }
      if (!data || typeof data !== "object") return;
      if (data.type === "setHorizon") {
        window.dispatchEvent(new CustomEvent("sky-horizon", { detail: { show: data.show !== false } }));
        return;
      }
      const ra = Number(data.ra), dec = Number(data.dec);
      if (!Number.isFinite(ra) || !Number.isFinite(dec)) return;
      if (data.type === "navigateToStar") {
        window.dispatchEvent(new CustomEvent("sky-navigate", { detail: { ra, dec, fov: Number(data.fov) || 15 } }));
      } else if (data.type === "reveal") {
        window.dispatchEvent(new CustomEvent("sky-reveal", {
          detail: {
            ra,
            dec,
            name: typeof data.name === "string" ? data.name.slice(0, 60) : undefined,
            constellation: typeof data.con === "string" ? data.con.slice(0, 4) : undefined,
            dedicatedTo: typeof data.for === "string" ? data.for.slice(0, 60) : undefined,
            fly: true,
          },
        }));
      }
    };
    window.addEventListener("message", handler);
    document.addEventListener("message", handler);
    return () => {
      window.removeEventListener("message", handler);
      document.removeEventListener("message", handler);
    };
  }, []);

  useEffect(() => {
    const onRevealed = () => postToApp({ type: "sky-revealed" });
    const onListening = () => postToApp({ type: "sky-listening" });
    window.addEventListener("sky-revealed", onRevealed);
    window.addEventListener("sky-listening", onListening);
    return () => {
      window.removeEventListener("sky-revealed", onRevealed);
      window.removeEventListener("sky-listening", onListening);
    };
  }, []);

  // The viewer loads its chunk + catalogue asynchronously; tell the app once it had time to settle
  useEffect(() => {
    const timer = setTimeout(() => postToApp({ type: "sky-ready" }), 2000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="fixed inset-0 w-screen h-screen bg-[#060612]" style={{ touchAction: "none" }}>
      {immersive ? (
        <SkyViewer immersive bare={bare} showControls defaultPanelOpen={false} showConstellationArt={art} className="w-full h-full" observer={observer} />
      ) : (
        <SkyViewer
          showControls={true}
          defaultPanelOpen={false}
          className="w-full h-full"
          location={{ lat: 36.81, lon: 10.18 }}
        />
      )}
    </div>
  );
}

export default function EmbedSkyPage() {
  return (
    <Suspense
      fallback={
        <div className="fixed inset-0 flex items-center justify-center bg-[#060612]">
          <div className="text-center">
            <div className="w-12 h-12 border-2 border-amber-400/30 border-t-amber-400 rounded-full animate-spin mx-auto mb-4" />
            <p className="text-white/70 text-sm font-light tracking-wider">
              Chargement du ciel…
            </p>
          </div>
        </div>
      }
    >
      <EmbedSkyContent />
    </Suspense>
  );
}
