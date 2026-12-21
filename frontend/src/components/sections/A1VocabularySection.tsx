"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

type LessonBlock =
  | { type: "heading"; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; ordered?: boolean; items: string[] }
  | { type: "callout"; variant?: "example" | "note" | "tip" | "warning"; text: string }
  | { type: "table"; headers?: string[]; rows: string[][] };

interface AudioItem {
  id?: string;
  label: string;
  url: string;
}

interface WordEntry {
  word: string;
  type?: string;
  translation?: string;
  ipa?: string;
  explanation?: string;
  example?: string;
  audio?: { label?: string; url?: string };
}

interface VocabLesson {
  number?: number;
  title?: string;
  subtitle?: string;
  audio?: AudioItem[];
  words?: WordEntry[];
  blocks?: LessonBlock[];
}

interface A1Response {
  level: string;
  track: string;
  total_lessons: number;
  lessons: VocabLesson[];
}

export function A1VocabularySection() {
  const searchParams = useSearchParams();
  const level = (searchParams.get("level") || "A1").toUpperCase();

  const [data, setData] = useState<A1Response | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
    fetch(`${apiUrl}/a1?track=Vocabulary`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json: A1Response) => setData(json))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <section className="mx-auto max-w-5xl px-6 pb-12">
        <p className="text-muted-foreground">Բեռնվում են {level} բառապաշարի դասերը...</p>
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

  if (selectedIndex === null) {
    return (
      <section className="mx-auto max-w-5xl space-y-6 px-6 pb-14">
        <div className="border-b pb-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {level} Մակարդակ • {data.lessons.length} Բաժին
          </span>
          <h2 className="text-2xl font-bold tracking-tight">Բառապաշարի բաժիններ</h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.lessons.map((item, idx) => {
            const title = item.title || `Բաժին ${idx + 1}`;
            const count = item.words?.length ?? 0;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                className="flex flex-col items-start justify-between gap-2 rounded-lg border bg-card p-5 text-left shadow-sm transition-colors hover:border-primary/50 hover:bg-accent/50"
              >
                <div className="space-y-1">
                  <h3 className="text-lg font-semibold">{title}</h3>
                  {item.subtitle && (
                    <p className="text-sm text-muted-foreground">{item.subtitle}</p>
                  )}
                </div>
                <span className="text-xs font-medium text-primary">
                  {count} բառ →
                </span>
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  const lesson = data.lessons[selectedIndex];
  const hasPrev = selectedIndex > 0;
  const hasNext = selectedIndex < data.lessons.length - 1;
  const lessonNumber = lesson.number ?? selectedIndex + 1;
  const lessonTitle = lesson.title || `Դաս ${lessonNumber}`;

  const playAudio = (url: string) => {
    const audio = new Audio(url);
    audio.play().catch((err) => console.error("Audio playback failed:", err));
  };

  const audioByLabel = new Map<string, string>();
  (lesson.audio || []).forEach((a) => {
    audioByLabel.set(a.label.trim().toLowerCase(), a.url);
    if (a.id) {
      audioByLabel.set(a.id.trim().toLowerCase(), a.url);
    }
  });

  const findAudioForCell = (cellText: string): string | undefined => {
    const clean = cellText
      .replace(/\/[^/]+\//g, "")
      .replace(/\([^)]*\)/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
    if (!clean) return undefined;
    return audioByLabel.get(clean);
  };

  return (
    <section className="mx-auto max-w-5xl space-y-6 px-6 pb-14">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {level} Մակարդակ
          </span>
          <h2 className="text-2xl font-bold tracking-tight">{lessonTitle}</h2>
          {lesson.subtitle && (
            <p className="mt-1 text-sm text-muted-foreground">{lesson.subtitle}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedIndex(null)}
            className="rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-accent"
          >
            ← Բոլոր բաժինները
          </button>
          <button
            type="button"
            disabled={!hasPrev}
            onClick={() => setSelectedIndex((i) => Math.max(0, (i ?? 0) - 1))}
            className="rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            ← Նախորդ
          </button>
          <button
            type="button"
            disabled={!hasNext}
            onClick={() => setSelectedIndex((i) => Math.min(data.lessons.length - 1, (i ?? 0) + 1))}
            className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Հաջորդ →
          </button>
        </div>
      </div>

      <div className="space-y-4 rounded-lg border p-6 shadow-sm">
        {lesson.words && lesson.words.length > 0 && (
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full border-collapse text-sm">
              <thead className="bg-muted/60">
                <tr>
                  <th className="border-b px-3 py-2 text-left font-semibold">Բառ</th>
                  <th className="border-b px-3 py-2 text-left font-semibold">IPA</th>
                  <th className="border-b px-3 py-2 text-left font-semibold">Թարգմանություն</th>
                  <th className="border-b px-3 py-2 text-left font-semibold">Օրինակ</th>
                </tr>
              </thead>
              <tbody>
                {lesson.words.map((w, wIdx) => (
                  <tr key={wIdx} className="odd:bg-background even:bg-muted/20">
                    <td className="border-t px-3 py-2 font-medium">
                      {w.audio?.url ? (
                        <button
                          type="button"
                          onClick={() => playAudio(w.audio!.url!)}
                          className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
                          title="Լսել բրիտանական արտասանությունը"
                        >
                          <span>{w.word}</span>
                          <span className="text-xs">🔊</span>
                        </button>
                      ) : (
                        w.word
                      )}
                    </td>
                    <td className="border-t px-3 py-2 text-muted-foreground">{w.ipa || "—"}</td>
                    <td className="border-t px-3 py-2">{w.translation || "—"}</td>
                    <td className="border-t px-3 py-2 text-muted-foreground">{w.example || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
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
                        {row.map((cell, cIdx) => {
                          const audioUrl = findAudioForCell(cell);
                          return (
                            <td key={cIdx} className="border-t px-3 py-2">
                              {audioUrl ? (
                                <button
                                  type="button"
                                  onClick={() => playAudio(audioUrl)}
                                  className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
                                  title="Լսել բրիտանական արտասանությունը"
                                >
                                  <span>{cell}</span>
                                  <span className="text-xs">🔊</span>
                                </button>
                              ) : (
                                cell
                              )}
                            </td>
                          );
                        })}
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
