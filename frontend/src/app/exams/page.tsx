import { buildSectionMetadata, SectionOverviewPage } from "@/components/sections/SectionOverviewPage";

export const metadata = buildSectionMetadata("exams");

export default function ExamsPage() {
  return <SectionOverviewPage slug="exams" />;
}
