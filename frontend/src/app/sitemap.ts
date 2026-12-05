import type { MetadataRoute } from "next";
import { ALL_PUBLIC_SECTIONS } from "@/lib/sections";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}/`,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${siteUrl}/login`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${siteUrl}/register`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];

  const sectionRoutes: MetadataRoute.Sitemap = ALL_PUBLIC_SECTIONS.map((section) => ({
    url: `${siteUrl}${section.href}`,
    lastModified,
    changeFrequency: "weekly",
    priority: section.category === "core" ? 0.9 : 0.8,
  }));

  return [...staticRoutes, ...sectionRoutes];
}
