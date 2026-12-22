import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/admin/", "/request/sent", "/pay"],
    },
    sitemap: "https://www.tayari.tech/sitemap.xml",
  };
}
