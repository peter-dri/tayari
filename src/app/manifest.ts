import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Tayari — Your process, handled.",
    short_name: "Tayari",
    description: "Attachments, internships, partners, sponsors and clients — we coordinate the process for you.",
    start_url: "/",
    display: "standalone",
    background_color: "#f8faf9",
    theme_color: "#047857",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
