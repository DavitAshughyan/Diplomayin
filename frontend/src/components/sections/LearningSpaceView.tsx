"use client";

import Link from "next/link";
import { BookMarked, Flame, LayoutDashboard, Settings, Target } from "lucide-react";

import { useAuth } from "@/lib/auth-context";

const SUBSECTIONS = [
  {
    title: "Learning Path",
    description: "Completed lessons, topic quizzes, submitted answers, and study statistics.",
    icon: BookMarked,
  },
  {
    title: "User Progress",
    description: "Mastered skills, CEFR milestones, and areas needing extra practice.",
    icon: Target,
  },
  {
    title: "Mistake Analysis & Review",
    description: "Categorized error log with AI-assisted explanations and spaced review.",
    icon: Flame,
  },
  {
    title: "Profile & Preferences",
    description: "Interface language, current & target CEFR levels, and topic interests.",
    icon: Settings,
  },
];

export function LearningSpaceView() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
        Loading your learning space...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-8 dark:border-zinc-800 dark:bg-zinc-900">
        <h1 className="text-2xl font-bold text-zinc-950 dark:text-zinc-50">My Learning Space</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Sign in or create an account to access your personalized daily plan, progress tracking,
          and mistake analysis.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/login"
            className="inline-flex h-9 items-center justify-center rounded-lg bg-zinc-950 px-4 text-sm font-medium text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="inline-flex h-9 items-center justify-center rounded-lg border border-zinc-300 bg-white px-4 text-sm font-medium text-zinc-900 transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          >
            Create account
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center gap-3">
          <span className="inline-flex size-11 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <LayoutDashboard className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
              My Learning Space
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">Signed in as {user.email}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {SUBSECTIONS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="space-y-2 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="flex items-center gap-2.5">
                <Icon className="size-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <h2 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                  {item.title}
                </h2>
              </div>
              <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                {item.description}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
