import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/admin/", "/auth/", "/account/", "/embed/"],
      },
    ],
    sitemap: "https://starnomina.tn/sitemap.xml",
  };
}
