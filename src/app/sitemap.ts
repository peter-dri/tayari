import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: "https://www.tayari.tech", changeFrequency: "weekly", priority: 1 },
    { url: "https://www.tayari.tech/request", changeFrequency: "weekly", priority: 0.9 },
    { url: "https://www.tayari.tech/track", changeFrequency: "monthly", priority: 0.6 },
    { url: "https://www.tayari.tech/terms", changeFrequency: "yearly", priority: 0.3 },
  ];
}
