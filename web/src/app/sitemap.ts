import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

// Bump a route's date when its content meaningfully changes; Google ignores lastmod that changes on every build.
const PAGES: { path: string; lastModified: string }[] = [
  { path: "/", lastModified: "2026-12-06" },
  { path: "/guide/offrir-une-etoile", lastModified: "2026-12-06" },
  { path: "/order", lastModified: "2026-12-06" },
  { path: "/capsule", lastModified: "2026-12-05" },
  { path: "/star-map", lastModified: "2026-12-06" },
  { path: "/sky-view", lastModified: "2026-12-06" },
  { path: "/lookup", lastModified: "2026-12-06" },
  { path: "/about", lastModified: "2026-12-06" },
  { path: "/contact", lastModified: "2026-12-06" },
  { path: "/terms", lastModified: "2026-12-06" },
  { path: "/privacy", lastModified: "2026-12-06" },
  { path: "/refunds", lastModified: "2026-12-06" },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map(({ path, lastModified }) => ({
    url: path === "/" ? SITE_URL : `${SITE_URL}${path}`,
    lastModified,
  }));
}
