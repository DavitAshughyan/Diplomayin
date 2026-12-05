import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, CheckCircle2 } from "lucide-react";

import { SectionIcon } from "@/components/layout/SectionIcon";
import { ALL_PUBLIC_SECTIONS, type LearningSection } from "@/lib/sections";

const CEFR_LEVELS = ["A0", "A1", "A2", "B1", "B2"] as const;

export function getSectionBySlug(slug: string): LearningSection {
  const found = ALL_PUBLIC_SECTIONS.find((item) => item.slug === slug);
  if (!found) {
    throw new Error(`Unknown learning section slug: ${slug}`);
  }
  return found;
}

export function buildSectionMetadata(slug: string): Metadata {
  const section = getSectionBySlug(slug);
  return {
    title: section.title,
    description: section.seoDescription,
    openGraph: {
      title: `${section.title} | Learn English with AI`,
      description: section.seoDescription,
      url: section.href,
    },
  };
}

export function SectionOverviewPage({ slug }: { slug: string }) {
  const section = getSectionBySlug(slug);

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 space-y-8 px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 transition hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        <span>Back to all sections</span>
      </Link>

      <section className="space-y-6 rounded-3xl border border-zinc-200 bg-white p-6 shadow-xs sm:p-10 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950">
              <SectionIcon icon={section.icon} className="size-6" />
            </span>
            <div>
              <p className="text-xs font-medium tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
                {section.category === "core" ? "Core Learning Track" : "Featured Module"}
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50">
                {section.title}
              </h1>
            </div>
          </div>

          <span className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-semibold text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
            Levels {section.levels}
          </span>
        </div>

        <p className="max-w-3xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
          {section.seoDescription}
        </p>

        <div className="grid gap-3 pt-2 sm:grid-cols-3">
          {section.highlights.map((highlight) => (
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
            Supported CEFR Levels
          </h2>
          <div className="flex flex-wrap gap-2">
            {CEFR_LEVELS.map((level) => (
              <span
                key={level}
                className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300"
              >
                {level}
              </span>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
