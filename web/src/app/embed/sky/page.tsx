"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

const SkyViewer = dynamic(() => import("@/components/SkyViewer"), { ssr: false });

function EmbedSkyContent() {
  const params = useSearchParams();
  const containerRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  const highlightRa = params.get("ra") ? parseFloat(params.get("ra")!) : undefined;
  const highlightDec = params.get("dec") ? parseFloat(params.get("dec")!) : undefined;
  const highlightName = params.get("name") ?? undefined;

  // Listen for postMessage from React Native WebView
  useEffect(() => {
    const handler = (e: MessageEvent) => {
      try {
        const data = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
        if (data.type === "navigateToStar" && data.ra != null && data.dec != null) {
          // Dispatch custom event that SkyViewer can listen to
          window.dispatchEvent(
            new CustomEvent("sky-navigate", { detail: { ra: data.ra, dec: data.dec, fov: data.fov ?? 15 } })
          );
        }
      } catch {
        // ignore non-JSON messages
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, []);

  // Notify RN that the viewer is ready
  useEffect(() => {
    if (ready) {
      try {
        // @ts-expect-error ReactNativeWebView injected by react-native-webview
        if (window.ReactNativeWebView) {
          // @ts-expect-error
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: "sky-ready" }));
        }
      } catch {
        // not in WebView context
      }
    }
  }, [ready]);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 w-screen h-screen bg-[#060612]"
      style={{ touchAction: "none" }}
    >
      <SkyViewer
        showControls={true}
        defaultPanelOpen={false}
        className="w-full h-full"
        location={{ lat: 36.81, lon: 10.18 }}
      />
      {/* Overlay: handle initial star navigation */}
      {highlightRa != null && highlightDec != null && !ready && (
        <InitialNavigator
          ra={highlightRa}
          dec={highlightDec}
          name={highlightName}
          onDone={() => setReady(true)}
        />
      )}
      {highlightRa == null && !ready && <ReadyTrigger onReady={() => setReady(true)} />}
    </div>
  );
}

/** Triggers navigation to a star once the engine is loaded, then disappears */
function InitialNavigator({
  ra,
  dec,
  onDone,
}: {
  ra: number;
  dec: number;
  name?: string;
  onDone: () => void;
}) {
  useEffect(() => {
    // Wait for engine to be ready, then navigate
    const timer = setTimeout(() => {
      window.dispatchEvent(
        new CustomEvent("sky-navigate", { detail: { ra, dec, fov: 15 } })
      );
      onDone();
    }, 2000);
    return () => clearTimeout(timer);
  }, [ra, dec, onDone]);

  return null;
}

function ReadyTrigger({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onReady, 2000);
    return () => clearTimeout(timer);
  }, [onReady]);
  return null;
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
