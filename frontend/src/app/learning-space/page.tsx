import type { Metadata } from "next";
import { LearningSpaceView } from "@/components/sections/LearningSpaceView";

export const metadata: Metadata = {
  title: "My Learning Space",
  description:
    "Personalized daily study plan, progress tracking, mistake analysis, and preferences.",
};

export default function LearningSpacePage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <LearningSpaceView />
    </main>
  );
}
