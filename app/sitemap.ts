import type { MetadataRoute } from "next";
import { verticals } from "@/content/services";

const base = process.env.NEXT_PUBLIC_SITE_URL || "https://nobicorporation.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "monthly", priority: 1 },
    ...verticals.map((v) => ({
      url: `${base}/services/${v.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    { url: `${base}/about`, lastModified: now, priority: 0.6 },
    { url: `${base}/contact`, lastModified: now, priority: 0.7 },
    { url: `${base}/privacy`, lastModified: now, priority: 0.2 },
  ];
}
