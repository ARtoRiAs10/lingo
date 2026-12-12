import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest { return { name: "Lingo", short_name: "Lingo", description: "Learn languages with bite-size lessons.", start_url: "/learn", display: "standalone", background_color: "#ffffff", theme_color: "#58cc02", icons: [{ src: "/mascot.svg", sizes: "any", type: "image/svg+xml" }] }; }
