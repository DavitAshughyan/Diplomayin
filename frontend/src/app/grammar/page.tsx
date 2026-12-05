import { buildSectionMetadata, SectionOverviewPage } from "@/components/sections/SectionOverviewPage";

export const metadata = buildSectionMetadata("grammar");

export default function GrammarPage() {
  return <SectionOverviewPage slug="grammar" />;
}
