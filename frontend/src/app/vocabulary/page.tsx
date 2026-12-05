import { buildSectionMetadata, SectionOverviewPage } from "@/components/sections/SectionOverviewPage";

export const metadata = buildSectionMetadata("vocabulary");

export default function VocabularyPage() {
  return <SectionOverviewPage slug="vocabulary" />;
}
