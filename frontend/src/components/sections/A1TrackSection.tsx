"use client";

import { useEffect, useState } from "react";

type LessonBlock =
  | { type: "heading"; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; ordered?: boolean; items: string[] }
  | { type: "callout"; variant?: "example" | "note" | "tip" | "warning"; text: string }
  | { type: "table"; headers?: string[]; rows: string[][] };

interface TrackLesson {
  number?: number;
  title?: string;
  subtitle?: string;
  blocks?: LessonBlock[];
}

interface A1Response {
  level: string;
  track: string;
  total_lessons: number;
  lessons: TrackLesson[];
}

export function A1TrackSection({
  track,
  sectionLabel,
}: {
  track: "Vocabulary" | "Reading" | "Writing";
  sectionLabel: string;
}) {
  const [data, setData] = useState<A1Response | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setError(null);
    setCurrentIndex(0);
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
    fetch(`${apiUrl}/a1?track=${encodeURIComponent(track)}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json: A1Response) => setData(json))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [track]);

  if (loading) {
    return (
      <section className="mx-auto max-w-5xl px-6 pb-12">
        <p className="text-muted-foreground">Բեռնվում են A1 {sectionLabel} դասերը...</p>
      </section>
    );
  }

  if (error || !data || data.lessons.length === 0) {
    return (
      <section className="mx-auto max-w-5xl px-6 pb-12">
        <p className="text-red-600">Չհաջողվեց բեռնել A1 նյութերը՝ {error || "Տվյալներ չկան"}</p>
      </section>
    );
  }

  const lesson = data.lessons[currentIndex];
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < data.lessons.length - 1;
  const lessonNumber = lesson.number ?? currentIndex + 1;
  const lessonTitle = lesson.title || `Դաս ${lessonNumber}`;

  return (
    <section className="mx-auto max-w-5xl space-y-6 px-6 pb-14">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            A1 Մակարդակ • Դաս {lessonNumber} / {data.lessons.length}
          </span>
          <h2 className="text-2xl font-bold tracking-tight">
            {lessonNumber}. {lessonTitle}
          </h2>
          {lesson.subtitle && (
            <p className="mt-1 text-sm text-muted-foreground">{lesson.subtitle}</p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!hasPrev}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            className="rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            ← Նախորդ դաս
          </button>
          <button
            type="button"
            disabled={!hasNext}
            onClick={() => setCurrentIndex((i) => Math.min(data.lessons.length - 1, i + 1))}
            className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Հաջորդ դաս →
          </button>
        </div>
      </div>

      <div className="space-y-4 rounded-lg border p-6 shadow-sm">
        {(lesson.blocks || []).map((block, idx) => {
          if (block.type === "heading") {
            return (
              <h3 key={idx} className="pt-2 text-lg font-semibold">
                {block.text}
              </h3>
            );
          }
          if (block.type === "paragraph") {
            return (
              <p key={idx} className="leading-relaxed text-foreground/90">
                {block.text}
              </p>
            );
          }
          if (block.type === "list") {
            const ListTag = block.ordered ? "ol" : "ul";
            return (
              <ListTag
                key={idx}
                className={`space-y-1.5 pl-6 ${block.ordered ? "list-decimal" : "list-disc"}`}
              >
                {block.items.map((item, iIdx) => (
                  <li key={iIdx} className="leading-relaxed text-foreground/90">
                    {item}
                  </li>
                ))}
              </ListTag>
            );
          }
          if (block.type === "callout") {
            const isExample = block.variant === "example";
            return (
              <div
                key={idx}
                className={`rounded-md border-l-4 p-3.5 text-sm leading-relaxed ${
                  isExample
                    ? "border-emerald-500 bg-emerald-500/10 text-foreground"
                    : "border-amber-500 bg-amber-500/10 text-foreground"
                }`}
              >
                {block.text}
              </div>
            );
          }
          if (block.type === "table") {
            return (
              <div key={idx} className="overflow-x-auto rounded-md border">
                <table className="w-full border-collapse text-sm">
                  {block.headers && block.headers.length > 0 && (
                    <thead className="bg-muted/60">
                      <tr>
                        {block.headers.map((header, hIdx) => (
                          <th key={hIdx} className="border-b px-3 py-2 text-left font-semibold">
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                  )}
                  <tbody>
                    {block.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="odd:bg-background even:bg-muted/20">
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="border-t px-3 py-2">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          }
          return null;
        })}
      </div>
    </section>
  );
}
