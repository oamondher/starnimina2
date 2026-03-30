"use client";

import Script from "next/script";

/* ──────────────────────────────────────────────────────────
   REPLACE THESE WITH YOUR REAL IDS
   ────────────────────────────────────────────────────────── */
const META_PIXEL_ID   = "XXXXXXXXXXXXXXXXX";   // Facebook / Meta Pixel ID
const GOOGLE_ADS_ID   = "AW-XXXXXXXXXX";       // Google Ads conversion ID (gtag)
const GA_MEASUREMENT  = "G-XXXXXXXXXX";        // Google Analytics 4 measurement ID (optional)
const TIKTOK_PIXEL_ID = "XXXXXXXXXXXXXXXXX";   // TikTok Pixel ID

export default function TrackingPixels() {
  return (
    <>
      {/* ═══════════ META (FACEBOOK) PIXEL ═══════════ */}
      {META_PIXEL_ID !== "XXXXXXXXXXXXXXXXX" && (
        <>
          <Script id="meta-pixel" strategy="afterInteractive">
            {`
              !function(f,b,e,v,n,t,s)
              {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
              n.callMethod.apply(n,arguments):n.queue.push(arguments)};
              if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
              n.queue=[];t=b.createElement(e);t.async=!0;
              t.src=v;s=b.getElementsByTagName(e)[0];
              s.parentNode.insertBefore(t,s)}(window, document,'script',
              'https://connect.facebook.net/en_US/fbevents.js');
              fbq('init', '${META_PIXEL_ID}');
              fbq('track', 'PageView');
            `}
          </Script>
          <noscript>
            <img
              height="1"
              width="1"
              style={{ display: "none" }}
              src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`}
              alt=""
            />
          </noscript>
        </>
      )}

      {/* ═══════════ GOOGLE ADS / GA4 (gtag.js) ═══════════ */}
      {GOOGLE_ADS_ID !== "AW-XXXXXXXXXX" && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ADS_ID}`}
            strategy="afterInteractive"
          />
          <Script id="google-gtag" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${GOOGLE_ADS_ID}');
              ${GA_MEASUREMENT !== "G-XXXXXXXXXX" ? `gtag('config', '${GA_MEASUREMENT}');` : ""}
            `}
          </Script>
        </>
      )}

      {/* ═══════════ TIKTOK PIXEL ═══════════ */}
      {TIKTOK_PIXEL_ID !== "XXXXXXXXXXXXXXXXX" && (
        <Script id="tiktok-pixel" strategy="afterInteractive">
          {`
            !function (w, d, t) {
              w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];
              ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"];
              ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};
              for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);
              ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e};
              ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js",o=n&&n.partner;
              ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=r,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};
              var i=document.createElement("script");i.type="text/javascript",i.async=!0,i.src=r+"?sdkid="+e+"&lib="+t;
              var a=document.getElementsByTagName("script")[0];a.parentNode.insertBefore(i,a)};
              ttq.load('${TIKTOK_PIXEL_ID}');
              ttq.page();
            }(window, document, 'ttq');
          `}
        </Script>
      )}
    </>
  );
}

/* ──────────────────────────────────────────────────────────
   HELPER: fire conversion events from anywhere in the app
   Usage:
     import { trackPurchase, trackAddToCart } from "@/components/TrackingPixels";
     trackPurchase({ value: 69, currency: "TND" });
   ────────────────────────────────────────────────────────── */

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    gtag?: (...args: unknown[]) => void;
    ttq?: { track: (...args: unknown[]) => void };
  }
}

/** Fire a Purchase conversion on all pixels */
export function trackPurchase({ value, currency = "TND" }: { value: number; currency?: string }) {
  // Meta Pixel
  window.fbq?.("track", "Purchase", { value, currency });
  // Google Ads
  window.gtag?.("event", "conversion", {
    send_to: `${GOOGLE_ADS_ID}/CONVERSION_LABEL`, // Replace CONVERSION_LABEL
    value,
    currency,
  });
  // TikTok
  window.ttq?.track("CompletePayment", { value, currency });
}

/** Fire AddToCart event */
export function trackAddToCart({ value, currency = "TND" }: { value: number; currency?: string }) {
  window.fbq?.("track", "AddToCart", { value, currency });
  window.gtag?.("event", "add_to_cart", { value, currency });
  window.ttq?.track("AddToCart", { value, currency });
}

/** Fire InitiateCheckout event */
export function trackInitiateCheckout({ value, currency = "TND" }: { value: number; currency?: string }) {
  window.fbq?.("track", "InitiateCheckout", { value, currency });
  window.gtag?.("event", "begin_checkout", { value, currency });
  window.ttq?.track("InitiateCheckout", { value, currency });
}
