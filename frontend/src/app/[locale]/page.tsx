import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight, Sparkles } from "lucide-react";

import { AuthStatusPanel } from "@/components/auth/AuthStatusPanel";
import { OrderedSectionCards } from "@/components/home/OrderedSectionCards";
import { SectionCard } from "@/components/home/SectionCard";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { CORE_TRACKS, SPECIAL_SECTIONS } from "@/lib/sections";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const activeLocale = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
  const t = await getTranslations({ locale: activeLocale, namespace: "Home" });

  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
  };
}

export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const activeLocale = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
  setRequestLocale(activeLocale);

  const t = await getTranslations({ locale: activeLocale, namespace: "Home" });
  const tSections = await getTranslations({ locale: activeLocale, namespace: "Sections" });

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-14 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      {/* Hero */}
      <section className="grid gap-8 rounded-3xl border border-zinc-200 bg-white p-6 shadow-xs sm:p-10 lg:grid-cols-[1.35fr_1fr] lg:items-center dark:border-zinc-800 dark:bg-zinc-900">
        <div className="min-w-0 space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            <Sparkles className="size-3.5" aria-hidden="true" />
            <span>{t("badge")}</span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl lg:text-5xl dark:text-zinc-50">
            {t("heroTitle")}
          </h1>

          <p className="max-w-2xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
            {t("heroSubtitle")}
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href="/grammar"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-zinc-950 px-5 text-sm font-medium text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              <span>{t("startLearning")}</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/exams"
              className="inline-flex h-10 items-center justify-center rounded-xl border border-zinc-300 bg-white px-5 text-sm font-medium text-zinc-900 transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-800"
            >
              {t("takePlacementTest")}
            </Link>
          </div>
        </div>

        <AuthStatusPanel />
      </section>

      {/* 6 Core Learning Tracks */}
      <section aria-labelledby="core-tracks-heading" className="space-y-6">
        <div className="space-y-1">
          <h2
            id="core-tracks-heading"
            className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
          >
            {t("coreTracksHeading")}
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {t("coreTracksSubtitle")}
          </p>
        </div>

        <OrderedSectionCards
          columns={3}
          items={CORE_TRACKS.map((track) => ({
            slug: track.slug,
            title: tSections(`${track.slug}.title`),
            node: <SectionCard section={track} locale={activeLocale} />,
          }))}
        />
      </section>

      {/* Songs & Tests/Exams */}
      <section aria-labelledby="featured-modules-heading" className="space-y-6">
        <div className="space-y-1">
          <h2
            id="featured-modules-heading"
            className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
          >
            {t("featuredHeading")}
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {t("featuredSubtitle")}
          </p>
        </div>

        <OrderedSectionCards
          columns={2}
          items={SPECIAL_SECTIONS.map((section) => ({
            slug: section.slug,
            title: tSections(`${section.slug}.title`),
            node: <SectionCard section={section} locale={activeLocale} />,
          }))}
        />
      </section>
    </main>
  );
}
