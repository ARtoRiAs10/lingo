import type { MetadataRoute } from "next";
export default function sitemap(): MetadataRoute.Sitemap { const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"; const paths = ["/","/privacy","/terms","/refund-policy"]; return paths.map(p=>({ url: `${base}${p}`, lastModified: new Date(), changeFrequency: "weekly" as const, priority: p==="/" ? 1 : 0.5 })); }
