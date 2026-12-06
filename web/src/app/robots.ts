import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

// Private pages (account, auth, capsules, shop) stay crawlable so Google can read their noindex tag.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/admin/", "/embed/"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
