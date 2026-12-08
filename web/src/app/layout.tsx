import type { Metadata } from "next";
import { Inter, Playfair_Display, Noto_Sans_Arabic, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import { I18nProvider } from "@/lib/i18n";
import { LayoutShell } from "@/components/LayoutShell";
import { VoiceGuideProvider } from "@/components/voice/VoiceGuide";
import AuthProvider from "@/components/AuthProvider";
import TrackingPixels from "@/components/TrackingPixels";
import { AdSenseScript } from "@/components/AdBanner";
import JsonLd from "@/components/JsonLd";
import { SITE_URL, BRAND, LEGACY_BRAND, DEFAULT_OG_IMAGE, SOCIAL_PROFILES } from "@/lib/seo";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});
const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
});
const notoArabic = Noto_Sans_Arabic({
  subsets: ["arabic"],
  variable: "--font-arabic",
  weight: ["400", "500", "600", "700"],
});
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--font-didot",
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "Offrir une Étoile en Tunisie — Cadeau Personnalisé | StarNomina",
    template: "%s | StarNomina",
  },
  description:
    "Offrez une étoile à la personne que vous aimez : certificat personnalisé, carte du ciel et coffret cadeau premium. Livraison 48h en Tunisie, paiement à la livraison.",
  metadataBase: new URL(SITE_URL),
  applicationName: BRAND,
  openGraph: {
    siteName: BRAND,
    locale: "fr_TN",
    type: "website",
    images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630, alt: "StarNomina — offrez une étoile, gardez un souvenir" }],
  },
  twitter: {
    card: "summary_large_image",
    images: [DEFAULT_OG_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  ...(process.env.GOOGLE_SITE_VERIFICATION
    ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } }
    : {}),
};

const siteJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: BRAND,
      alternateName: LEGACY_BRAND,
      url: SITE_URL,
      logo: `${SITE_URL}/media/starnomina-logo.png`,
      description:
        "StarNomina propose des cadeaux symboliques de baptême d'étoile en Tunisie : certificat personnalisé, carte du ciel et coffret cadeau. Le nom est inscrit dans le registre privé StarNomina, sans reconnaissance par l'Union astronomique internationale.",
      email: "contact@starnomina.com",
      areaServed: { "@type": "Country", name: "Tunisie" },
      contactPoint: {
        "@type": "ContactPoint",
        email: "contact@starnomina.com",
        contactType: "customer service",
        availableLanguage: ["French", "Arabic", "English"],
      },
      sameAs: SOCIAL_PROFILES,
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: BRAND,
      alternateName: LEGACY_BRAND,
      inLanguage: "fr",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className={`${inter.variable} ${playfair.variable} ${notoArabic.variable} ${cormorant.variable}`} suppressHydrationWarning>
      <head>
        <meta name="google-adsense-account" content="ca-pub-5708964272473819" />
        {/* Premium serif faces for the celestial poster canvas (literal family names) */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;500;600;700&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Great+Vibes&family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600&display=swap"
        />
      </head>
      <body className="bg-[#020108] text-white antialiased">
        {/* Tracking Pixels: Meta, Google Ads, TikTok */}
        <TrackingPixels />
        {/* Google AdSense loader */}
        <AdSenseScript />
        <JsonLd data={siteJsonLd} />
        <AuthProvider>
          <I18nProvider>
            <LayoutShell>
              <VoiceGuideProvider>{children}</VoiceGuideProvider>
            </LayoutShell>
          </I18nProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
