import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";

import { AiTopicSuggestionsPanel } from "@/components/sections/AiTopicSuggestionsPanel";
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
  return buildSectionMetadata("speaking", hasLocale(routing.locales, locale) ? locale : routing.defaultLocale);
}

export default async function SpeakingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const activeLocale = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
  setRequestLocale(activeLocale);
  return (
    <>
      <SectionOverviewPage slug="speaking" locale={activeLocale} />
      <AiTopicSuggestionsPanel track="speaking" />
    </>
  );
}
