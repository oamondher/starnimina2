import type { Metadata } from "next";

export const SITE_URL = "https://starnomina.com";
export const BRAND = "StarNomina";
export const LEGACY_BRAND = "Star4you";
export const DEFAULT_OG_IMAGE = "/media/og-starnomina.jpg";

export const SOCIAL_PROFILES = [
  "https://www.instagram.com/starnomina.tn/",
  "https://facebook.com/star4you",
  "https://www.tiktok.com/@star4you36",
];

type PageSeo = {
  title: string;
  description: string;
  path: string;
  image?: string;
  noindex?: boolean;
  type?: "website" | "article";
  absoluteTitle?: boolean;
};

export function pageMetadata({ title, description, path, image = DEFAULT_OG_IMAGE, noindex, type = "website", absoluteTitle }: PageSeo): Metadata {
  const url = path === "/" ? SITE_URL : `${SITE_URL}${path}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type,
      siteName: BRAND,
      locale: "fr_TN",
      images: image === DEFAULT_OG_IMAGE ? [{ url: image, width: 1200, height: 630, alt: title }] : [{ url: image, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}

export const NOINDEX: Metadata = { robots: { index: false, follow: true } };

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Accueil", path: "/" }, ...items].map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.path === "/" ? SITE_URL : `${SITE_URL}${item.path}`,
    })),
  };
}
