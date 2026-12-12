import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Lingo",
    short_name: "Lingo",
    description: "Learn languages with bite-size lessons.",
    start_url: "/learn",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#58cc02",
    icons: [
      { src: "/logo.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/logo-512.png", sizes: "512x512", type: "image/png" },
      { src: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
