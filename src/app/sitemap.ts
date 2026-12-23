import type { MetadataRoute } from "next";
import { getActiveServices } from "@/lib/services-db";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const services = await getActiveServices();
  const serviceEntries: MetadataRoute.Sitemap = services.map((s) => ({
    url: `https://www.tayari.tech/services/${s.slug}`,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  return [
    { url: "https://www.tayari.tech", changeFrequency: "weekly", priority: 1 },
    { url: "https://www.tayari.tech/request", changeFrequency: "weekly", priority: 0.9 },
    ...serviceEntries,
    { url: "https://www.tayari.tech/track", changeFrequency: "monthly", priority: 0.6 },
    { url: "https://www.tayari.tech/terms", changeFrequency: "yearly", priority: 0.3 },
    { url: "https://www.tayari.tech/llms.txt", changeFrequency: "weekly", priority: 0.5 },
    { url: "https://www.tayari.tech/llms-full.txt", changeFrequency: "weekly", priority: 0.5 },
  ];
}
