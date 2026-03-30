"use client";

import { useEffect, useRef } from "react";
import Script from "next/script";

/* ──────────────────────────────────────────────────────────
   REPLACE WITH YOUR REAL ADSENSE PUBLISHER ID
   Format: ca-pub-XXXXXXXXXXXXXXXXXX
   ────────────────────────────────────────────────────────── */
const ADSENSE_PUB_ID = "ca-pub-XXXXXXXXXXXXXXXX";

/* ──────────────────────────────────────────────────────────
   AdSense loader script (add once in layout)
   ────────────────────────────────────────────────────────── */
export function AdSenseScript() {
  if (ADSENSE_PUB_ID === "ca-pub-XXXXXXXXXXXXXXXX") return null;

  return (
    <Script
      async
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_PUB_ID}`}
      crossOrigin="anonymous"
      strategy="afterInteractive"
    />
  );
}

/* ──────────────────────────────────────────────────────────
   Reusable Ad Unit Component
   Usage:
     <AdBanner slot="1234567890" format="auto" />
     <AdBanner slot="1234567890" format="rectangle" />
   ────────────────────────────────────────────────────────── */
type AdFormat = "auto" | "rectangle" | "horizontal" | "vertical";

interface AdBannerProps {
  /** Ad slot ID from your AdSense dashboard */
  slot: string;
  /** Ad format: auto (recommended), rectangle (300×250), horizontal (728×90), vertical (160×600) */
  format?: AdFormat;
  /** Extra class names for the wrapper div */
  className?: string;
  /** Whether the ad should be responsive (default: true) */
  responsive?: boolean;
}

export default function AdBanner({
  slot,
  format = "auto",
  className = "",
  responsive = true,
}: AdBannerProps) {
  const adRef = useRef<HTMLModElement>(null);
  const pushed = useRef(false);

  useEffect(() => {
    if (ADSENSE_PUB_ID === "ca-pub-XXXXXXXXXXXXXXXX") return;
    if (pushed.current) return;

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({});
      pushed.current = true;
    } catch {
      // AdSense not loaded yet
    }
  }, []);

  if (ADSENSE_PUB_ID === "ca-pub-XXXXXXXXXXXXXXXX") return null;

  const styleMap: Record<AdFormat, React.CSSProperties> = {
    auto: { display: "block" },
    rectangle: { display: "inline-block", width: 300, height: 250 },
    horizontal: { display: "inline-block", width: 728, height: 90 },
    vertical: { display: "inline-block", width: 160, height: 600 },
  };

  return (
    <div className={`ad-container overflow-hidden text-center ${className}`}>
      <ins
        ref={adRef}
        className="adsbygoogle"
        style={styleMap[format]}
        data-ad-client={ADSENSE_PUB_ID}
        data-ad-slot={slot}
        {...(responsive && format === "auto" ? { "data-ad-format": "auto", "data-full-width-responsive": "true" } : {})}
      />
    </div>
  );
}
