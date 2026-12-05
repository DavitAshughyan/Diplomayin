import { buildSectionMetadata, SectionOverviewPage } from "@/components/sections/SectionOverviewPage";

export const metadata = buildSectionMetadata("reading");

export default function ReadingPage() {
  return <SectionOverviewPage slug="reading" />;
}
