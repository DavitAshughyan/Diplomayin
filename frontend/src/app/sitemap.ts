import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { ALL_PUBLIC_SECTIONS } from "@/lib/sections";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const entries: MetadataRoute.Sitemap = [];

  for (const locale of routing.locales) {
    entries.push(
      {
        url: `${siteUrl}/${locale}`,
        lastModified,
        changeFrequency: "weekly",
        priority: 1,
      },
      {
        url: `${siteUrl}/${locale}/login`,
        lastModified,
        changeFrequency: "monthly",
        priority: 0.4,
      },
      {
        url: `${siteUrl}/${locale}/register`,
        lastModified,
        changeFrequency: "monthly",
        priority: 0.5,
      },
    );

    for (const section of ALL_PUBLIC_SECTIONS) {
      entries.push({
        url: `${siteUrl}/${locale}${section.href}`,
        lastModified,
        changeFrequency: "weekly",
        priority: section.category === "core" ? 0.9 : 0.8,
      });
    }
  }

  return entries;
}
