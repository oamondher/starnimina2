import type { Metadata } from "next";
import { Inter, Playfair_Display, Noto_Sans_Arabic } from "next/font/google";
import "./globals.css";
import { I18nProvider } from "@/lib/i18n";
import { LayoutShell } from "@/components/LayoutShell";
import AuthProvider from "@/components/AuthProvider";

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

export const metadata: Metadata = {
  title: "StarNomina — Name a Star, Gift Forever",
  description:
    "Name a star after someone you love. Receive a personalized certificate, star map, and access to our AR Star Finder app. Official Star Registry entry included.",
  keywords: ["name a star", "star registration", "star gift", "star certificate", "binary star", "constellation"],
  openGraph: {
    title: "StarNomina — Name a Star, Gift Forever",
    description: "A unique personalized gift: name a star after someone special.",
    type: "website",
    url: "https://starnomina.com",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable} ${notoArabic.variable}`} suppressHydrationWarning>
      <body className="bg-[#060612] text-white antialiased">
        <AuthProvider>
          <I18nProvider>
            <LayoutShell>{children}</LayoutShell>
          </I18nProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
