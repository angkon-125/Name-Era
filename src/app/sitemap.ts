import type { MetadataRoute } from "next";
import { getPublicRecords } from "@/lib/data/records";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://127.0.0.1:3000";
  const staticRoutes = ["/", "/explore", "/sources", "/about", "/privacy"].map((path) => ({ url: `${base}${path}`, changeFrequency: "monthly" as const, priority: path === "/" ? 1 : 0.6 }));
  const nameRoutes = getPublicRecords().map((record) => ({ url: `${base}/name/${record.slug}`, changeFrequency: "monthly" as const, priority: 0.7 }));
  return [...staticRoutes, ...nameRoutes];
}
