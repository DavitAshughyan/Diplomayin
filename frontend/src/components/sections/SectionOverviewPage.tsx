import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ArrowLeft, CheckCircle2 } from "lucide-react";

import { SectionIcon } from "@/components/layout/SectionIcon";
import { Link } from "@/i18n/navigation";
import { ALL_PUBLIC_SECTIONS, type LearningSection } from "@/lib/sections";

const CEFR_LEVELS = ["A0", "A1", "A2", "B1", "B2"] as const;

export function getSectionBySlug(slug: string): LearningSection {
  const found = ALL_PUBLIC_SECTIONS.find((item) => item.slug === slug);
  if (!found) {
    throw new Error(`Unknown learning section slug: ${slug}`);
  }
  return found;
}

export async function buildSectionMetadata(slug: string, locale: string): Promise<Metadata> {
  const section = getSectionBySlug(slug);
  const tSections = await getTranslations({ locale, namespace: "Sections" });
  const title = tSections(`${slug}.title`);
  const description = tSections(`${slug}.seoDescription`);

  return {
    title,
    description,
    openGraph: {
      title: `${title} | Learn English with AI`,
      description,
      url: `/${locale}${section.href}`,
    },
  };
}

export async function SectionOverviewPage({
  slug,
  locale,
}: {
  slug: string;
  locale: string;
}) {
  const section = getSectionBySlug(slug);
  const tCommon = await getTranslations({ locale, namespace: "Common" });
  const tSections = await getTranslations({ locale, namespace: "Sections" });

  const title = tSections(`${slug}.title`);
  const seoDescription = tSections(`${slug}.seoDescription`);
  const highlights = tSections.raw(`${slug}.highlights`) as string[];

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 space-y-8 px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 transition hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        <span>{tCommon("backToSections")}</span>
      </Link>

      <section className="space-y-6 rounded-3xl border border-zinc-200 bg-white p-6 shadow-xs sm:p-10 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950">
              <SectionIcon icon={section.icon} className="size-6" />
            </span>
            <div>
              <p className="text-xs font-medium tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
                {section.category === "core"
                  ? tCommon("coreTrackBadge")
                  : tCommon("featuredModuleBadge")}
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50">
                {title}
              </h1>
            </div>
          </div>

          <span className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-semibold text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
            {tCommon("levelsPrefix")} {section.levels}
          </span>
        </div>

        <p className="max-w-3xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
          {seoDescription}
        </p>

        <div className="grid gap-3 pt-2 sm:grid-cols-3">
          {highlights.map((highlight) => (
            <div
              key={highlight}
              className="flex items-start gap-2.5 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm text-zinc-800 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200"
            >
              <CheckCircle2
                className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
              <span>{highlight}</span>
            </div>
          ))}
        </div>

        <div className="space-y-3 border-t border-zinc-200 pt-6 dark:border-zinc-800">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {tCommon("supportedLevels")}
          </h2>
          <div className="flex flex-wrap gap-2">
            {(slug === "grammar" ? CEFR_LEVELS : CEFR_LEVELS.filter((l) => l !== "A0")).map((level) => (
              <Link
                key={level}
                href={`?level=${level}`}
                className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-400 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-500 dark:hover:bg-zinc-800"
              >
                {level}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
