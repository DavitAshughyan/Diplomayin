import { buildSectionMetadata, SectionOverviewPage } from "@/components/sections/SectionOverviewPage";

export const metadata = buildSectionMetadata("listening");

export default function ListeningPage() {
  return <SectionOverviewPage slug="listening" />;
}
