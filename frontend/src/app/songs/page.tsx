import { buildSectionMetadata, SectionOverviewPage } from "@/components/sections/SectionOverviewPage";

export const metadata = buildSectionMetadata("songs");

export default function SongsPage() {
  return <SectionOverviewPage slug="songs" />;
}
