import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { Suspense } from "react";

import { A1VocabularySection } from "@/components/sections/A1VocabularySection";
import {
  buildSectionMetadata,
  SectionOverviewPage,
} from "@/components/sections/SectionOverviewPage";
import { routing } from "@/i18n/routing";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return buildSectionMetadata("vocabulary", hasLocale(routing.locales, locale) ? locale : routing.defaultLocale);
}

export default async function VocabularyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const activeLocale = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
  setRequestLocale(activeLocale);
  return (
    <>
      <SectionOverviewPage slug="vocabulary" locale={activeLocale} />
      <Suspense fallback={null}>
        <A1VocabularySection />
      </Suspense>
    </>
  );
}
