import { buildSectionMetadata, SectionOverviewPage } from "@/components/sections/SectionOverviewPage";

export const metadata = buildSectionMetadata("writing");

export default function WritingPage() {
  return <SectionOverviewPage slug="writing" />;
}
