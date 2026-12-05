import { buildSectionMetadata, SectionOverviewPage } from "@/components/sections/SectionOverviewPage";

export const metadata = buildSectionMetadata("speaking");

export default function SpeakingPage() {
  return <SectionOverviewPage slug="speaking" />;
}
