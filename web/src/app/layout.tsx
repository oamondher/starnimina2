import type { Metadata } from "next";
import { Inter, Playfair_Display, Noto_Sans_Arabic, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import { I18nProvider } from "@/lib/i18n";
import { LayoutShell } from "@/components/LayoutShell";
import AuthProvider from "@/components/AuthProvider";
import TrackingPixels from "@/components/TrackingPixels";
import { AdSenseScript } from "@/components/AdBanner";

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
    default: "Starnomina — Nommez une Étoile, Cadeau Inoubliable | Tunisie",
    template: "%s | Starnomina",
  },
  description:
    "Offrez le cadeau le plus unique : nommez une vraie étoile au nom de quelqu'un que vous aimez. Certificat 4K personnalisé, carte du ciel, coffret cadeau luxueux et application AR gratuite. Livraison en Tunisie, paiement à la livraison.",
  keywords: [
    "nommer une étoile", "cadeau étoile Tunisie", "baptême étoile", "star naming",
    "certificat étoile", "cadeau personnalisé", "cadeau anniversaire",
    "cadeau mariage", "cadeau naissance", "étoile personnalisée",
    "starnomina", "star4you", "name a star", "star certificate",
    "هدية نجمة", "تسمية نجمة", "هدية تونس",
  ],
  metadataBase: new URL("https://starnomina.com"),
  alternates: {
    canonical: "https://starnomina.com",
    languages: {
      "fr": "https://starnomina.com",
      "en": "https://starnomina.com",
      "ar": "https://starnomina.com",
    },
  },
  openGraph: {
    title: "Starnomina — Nommez une Étoile ✦ Cadeau Inoubliable",
    description: "Offrez une vraie étoile au nom de quelqu'un que vous aimez. Certificat 4K, coffret cadeau luxueux, livraison en Tunisie.",
    type: "website",
    url: "https://starnomina.com",
    siteName: "Starnomina",
    locale: "fr_FR",
    images: [
      {
        url: "/media/og-logo.jpg",
        width: 1536,
        height: 1024,
        alt: "Starnomina - Coffret cadeau étoile personnalisé",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Starnomina — Nommez une Étoile ✦",
    description: "Offrez le cadeau le plus unique : une vraie étoile au nom de quelqu'un que vous aimez.",
    images: ["/media/og-logo.jpg"],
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
  verification: {
    // google: "YOUR_GOOGLE_VERIFICATION_CODE", // Add after registering in Search Console
  },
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
          href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600&display=swap"
        />
      </head>
      <body className="bg-[#020108] text-white antialiased">
        {/* Tracking Pixels: Meta, Google Ads, TikTok */}
        <TrackingPixels />
        {/* Google AdSense loader */}
        <AdSenseScript />
        {/* JSON-LD Structured Data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "Organization",
                  "@id": "https://starnomina.com/#organization",
                  name: "Starnomina",
                  url: "https://starnomina.com",
                  logo: "https://starnomina.com/media/og-logo.jpg",
                  description: "Registre officiel de baptême d'étoiles en Tunisie. Nommez une étoile et offrez un cadeau inoubliable.",
                  contactPoint: {
                    "@type": "ContactPoint",
                    email: "contact@starnomina.com",
                    contactType: "customer service",
                    availableLanguage: ["French", "Arabic", "English"],
                  },
                  sameAs: [],
                },
                {
                  "@type": "WebSite",
                  "@id": "https://starnomina.com/#website",
                  url: "https://starnomina.com",
                  name: "Starnomina",
                  description: "Nommez une étoile — cadeau personnalisé unique",
                  publisher: { "@id": "https://starnomina.com/#organization" },
                  inLanguage: ["fr", "ar", "en"],
                },
                {
                  "@type": "Product",
                  name: "Baptême d'Étoile — Coffret Cadeau",
                  description: "Nommez une vraie étoile : certificat 4K personnalisé, carte du ciel, coffret cadeau luxueux et application AR gratuite.",
                  brand: { "@type": "Brand", name: "Starnomina" },
                  offers: {
                    "@type": "AggregateOffer",
                    lowPrice: "49",
                    highPrice: "89",
                    priceCurrency: "TND",
                    availability: "https://schema.org/InStock",
                    offerCount: 3,
                  },
                  aggregateRating: {
                    "@type": "AggregateRating",
                    ratingValue: "4.9",
                    reviewCount: "847",
                    bestRating: "5",
                  },
                },
                {
                  "@type": "FAQPage",
                  mainEntity: [
                    {
                      "@type": "Question",
                      name: "Que signifie nommer une étoile ?",
                      acceptedAnswer: {
                        "@type": "Answer",
                        text: "Quand vous nommez une étoile avec Star4you, le nom choisi est inscrit de façon permanente dans le Registre Star4you — un cadeau symbolique, non reconnu par l'Union astronomique internationale. L'étoile est un véritable objet astronomique du catalogue HYG v3.",
                      },
                    },
                    {
                      "@type": "Question",
                      name: "Peut-on vraiment voir l'étoile dans le ciel ?",
                      acceptedAnswer: {
                        "@type": "Answer",
                        text: "Oui ! Toutes nos étoiles sont visibles à l'œil nu (magnitude 6,5 ou plus brillante). Notre ciel 3D en ligne vous montre sa position exacte.",
                      },
                    },
                    {
                      "@type": "Question",
                      name: "Quand recevrai-je mon cadeau ?",
                      acceptedAnswer: {
                        "@type": "Answer",
                        text: "Le PDF numérique arrive en 20 minutes par e-mail. Le coffret cadeau physique est livré en 48h en Tunisie, avec paiement à la livraison.",
                      },
                    },
                  ],
                },
              ],
            }),
          }}
        />
        <AuthProvider>
          <I18nProvider>
            <LayoutShell>{children}</LayoutShell>
          </I18nProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
