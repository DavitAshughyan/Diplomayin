import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

import { AuthStatusPanel } from "@/components/auth/AuthStatusPanel";
import { SectionCard } from "@/components/home/SectionCard";
import { CORE_TRACKS, SPECIAL_SECTIONS } from "@/lib/sections";

export const metadata: Metadata = {
  title: "Learn English with AI — Interactive Tracks from A0 to B2",
  description:
    "Explore Grammar, Vocabulary, Listening, Reading, Writing, Speaking, Learning English through Songs, and Tests & Exams from A0 to B2.",
};

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-14 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      {/* Hero */}
      <section className="grid gap-8 rounded-3xl border border-zinc-200 bg-white p-6 shadow-xs sm:p-10 lg:grid-cols-[1.35fr_1fr] lg:items-center dark:border-zinc-800 dark:bg-zinc-900">
        <div className="space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            <Sparkles className="size-3.5" aria-hidden="true" />
            <span>CEFR Levels A0 – B2 • Open &amp; Personalized</span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl lg:text-5xl dark:text-zinc-50">
            Master English across all core skills with AI guidance.
          </h1>

          <p className="max-w-2xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
            Start learning immediately with open Grammar, Vocabulary, Listening, Reading, Writing,
            Speaking, Songs, and Exams—or sign in to unlock your personalized My Learning Space.
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href="/grammar"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-zinc-950 px-5 text-sm font-medium text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              <span>Start Learning</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/exams"
              className="inline-flex h-10 items-center justify-center rounded-xl border border-zinc-300 bg-white px-5 text-sm font-medium text-zinc-900 transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-800"
            >
              Take Placement Test
            </Link>
          </div>
        </div>

        <AuthStatusPanel />
      </section>

      {/* 6 Core Learning Tracks */}
      <section aria-labelledby="core-tracks-heading" className="space-y-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div className="space-y-1">
            <h2
              id="core-tracks-heading"
              className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
            >
              Core Learning Tracks
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Six structured skill tracks from beginner (A0) to upper-intermediate (B2).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {CORE_TRACKS.map((track) => (
            <SectionCard key={track.slug} section={track} />
          ))}
        </div>
      </section>

      {/* Songs & Tests/Exams */}
      <section aria-labelledby="featured-modules-heading" className="space-y-6">
        <div className="space-y-1">
          <h2
            id="featured-modules-heading"
            className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
          >
            Songs &amp; Comprehensive Exams
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Combine real-world music immersion with level-wide assessment hubs.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {SPECIAL_SECTIONS.map((section) => (
            <SectionCard key={section.slug} section={section} />
          ))}
        </div>
      </section>
    </main>
  );
}
