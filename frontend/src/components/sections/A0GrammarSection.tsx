"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useGuestState } from "@/hooks/use-guest-state";
import { Link } from "@/i18n/navigation";

interface AudioItem {
  label: string;
  url: string;
}

interface AlphabetAudioItem {
  letter: string;
  url: string;
}

type LessonBlock =
  | { type: "heading"; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; ordered?: boolean; items: string[] }
  | { type: "callout"; variant?: "example" | "note" | "tip" | "warning"; title?: string; text: string }
  | { type: "table"; headers?: string[]; rows: string[][] }
  | { type: "faq"; title?: string; items: { question: string; answer: string }[] }
  | {
      type: "common_mistakes";
      title?: string;
      items: { incorrect: string; correct: string; explanation?: string }[];
    };

interface QuizQuestion {
  id?: number | string;
  type?: string;
  question: string;
  options: string[];
  correct_answer: number;
  explanation?: string;
}

interface AssessmentBlock {
  type?: string;
  title?: string;
  description?: string;
  question_count?: number;
  passing_score?: number;
  questions: QuizQuestion[];
}

interface GrammarLesson {
  id?: string;
  number: number;
  level: string;
  track: string;
  title: string;
  blocks: LessonBlock[];
  assessment?: AssessmentBlock;
  audio?: AudioItem[];
  alphabet_audio?: AlphabetAudioItem[];
}

interface A0Response {
  level: string;
  total_lessons: number;
  grammar: GrammarLesson[];
}

export function A0GrammarSection() {
  const searchParams = useSearchParams();
  const level = (searchParams.get("level") || "A0").toUpperCase();
  const { guestState, isHydrated, toggleLessonCompleted } = useGuestState();

  const [data, setData] = useState<A0Response | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedA1Index, setSelectedA1Index] = useState<number | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setError(null);
    setCurrentIndex(0);
    setSelectedA1Index(null);
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
    const endpoint = level === "A1" ? `${apiUrl}/a1?track=Grammar` : `${apiUrl}/a0`;

    fetch(endpoint)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json) => {
        const lessons = json.grammar || json.lessons || [];
        setData({
          level: json.level || level,
          total_lessons: json.total_lessons || lessons.length,
          grammar: lessons,
        });
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [level]);

  const playAudio = (url: string) => {
    const audio = new Audio(url);
    audio.play().catch((err) => console.error("Audio playback failed:", err));
  };

  if (loading) {
    return (
      <section className="mx-auto max-w-5xl px-6 pb-12">
        <p className="text-muted-foreground">Բեռնվում են {level} քերականության դասերը...</p>
      </section>
    );
  }

  if (error || !data || data.grammar.length === 0) {
    return (
      <section className="mx-auto max-w-5xl px-6 pb-12">
        <p className="text-red-600">Չհաջողվեց բեռնել A0 նյութերը՝ {error || "Տվյալներ չկան"}</p>
      </section>
    );
  }

  if ((level === "A0" || level === "A1") && selectedA1Index === null) {
    const completedCount = data.grammar.filter((item) => {
      const id = item.id || `${level.toLowerCase()}-${item.track.toLowerCase()}-${item.number}`;
      return isHydrated && guestState.completed_lessons.includes(id);
    }).length;
    const totalCount = data.grammar.length;
    const pathPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
    const nextIdx = data.grammar.findIndex((item) => {
      const id = item.id || `${level.toLowerCase()}-${item.track.toLowerCase()}-${item.number}`;
      return !(isHydrated && guestState.completed_lessons.includes(id));
    });

    return (
      <section className="mx-auto w-full max-w-5xl space-y-8 px-4 pb-14 sm:px-6 lg:px-8">
        <div className="space-y-4 border-b pb-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {level} Մակարդակ • {totalCount} Դաս
              </span>
              <h2 className="text-2xl font-bold tracking-tight">Քերականության ուսումնական ճանապարհ</h2>
            </div>
            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              Ավարտված՝ {completedCount} / {totalCount} ({pathPercent}%)
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${pathPercent}%` }}
            />
          </div>
        </div>

        <div className="relative mx-auto max-w-3xl space-y-6">
          <div className="absolute top-6 bottom-6 left-6 w-1 -translate-x-1/2 rounded-full bg-gradient-to-b from-emerald-500/60 via-primary/40 to-muted md:left-1/2" />
          {data.grammar.map((item, idx) => {
            const itemStorageId =
              item.id || `${level.toLowerCase()}-${item.track.toLowerCase()}-${item.number}`;
            const completed = isHydrated && guestState.completed_lessons.includes(itemStorageId);
            const isCurrent = idx === nextIdx;
            const isRight = idx % 2 === 1;

            return (
              <div
                key={`${item.number}-${idx}`}
                className={`relative flex items-center pl-14 md:pl-0 ${
                  isRight ? "md:justify-end" : "md:justify-start"
                }`}
              >
                <div
                  className={`absolute left-6 z-10 flex h-10 w-10 -translate-x-1/2 items-center justify-center rounded-full border-2 text-sm font-bold shadow-sm transition-transform md:left-1/2 ${
                    completed
                      ? "border-emerald-500 bg-emerald-500 text-white"
                      : isCurrent
                        ? "scale-110 border-primary bg-primary text-primary-foreground ring-4 ring-primary/20"
                        : "border-muted-foreground/30 bg-background text-muted-foreground"
                  }`}
                >
                  {completed ? "✓" : item.number}
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedA1Index(idx)}
                  className={`group flex w-full flex-col gap-2 rounded-xl border p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md md:w-[44%] ${
                    completed
                      ? "border-emerald-500/40 bg-emerald-500/5"
                      : isCurrent
                        ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                        : "bg-card hover:border-primary/40"
                  }`}
                >
                  <div className="flex items-center justify-end gap-2">
                    {completed ? (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                        Ավարտված
                      </span>
                    ) : isCurrent ? (
                      <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground">
                        Հաջորդ քայլ
                      </span>
                    ) : null}
                  </div>
                  <h3 className="text-base font-semibold group-hover:text-primary">{item.title}</h3>
                  <span className="text-xs font-medium text-primary">
                    {completed ? "Կրկնել դասը →" : "Բացել դասը →"}
                  </span>
                </button>
              </div>
            );
          })}

          {(level === "A0" || level === "A1") && (
            <div className="relative flex items-center pl-14 pt-6 md:justify-center md:pl-0 md:pt-14">
              <div className="absolute top-0 left-6 z-10 flex h-10 w-10 -translate-x-1/2 items-center justify-center rounded-full border-2 border-amber-500 bg-amber-500 text-sm font-bold text-white shadow-sm md:left-1/2">
                ★
              </div>
              <Link
                href="/exams"
                className="flex w-full flex-col gap-1.5 rounded-xl border-2 border-amber-500/50 bg-amber-500/10 p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md md:w-[60%] md:text-center"
              >
                <h3 className="text-base font-bold">
                  {level} Քերականության ամփոփիչ թեստ
                </h3>
                <span className="text-xs font-medium text-primary">Անցնել թեստին →</span>
              </Link>
            </div>
          )}
        </div>
      </section>
    );
  }

  const activeIdx = level === "A0" || level === "A1" ? (selectedA1Index ?? 0) : currentIndex;
  const lesson = data.grammar[activeIdx];
  const hasPrev = activeIdx > 0;
  const hasNext = activeIdx < data.grammar.length - 1;
  const lessonStorageId =
    lesson.id || `${data.level.toLowerCase()}-grammar-${lesson.number}`;
  const isLessonCompleted =
    isHydrated && guestState.completed_lessons.includes(lessonStorageId);

  const alphabetByLetter = new Map<string, string>();
  (lesson.alphabet_audio || []).forEach((a) => {
    alphabetByLetter.set(a.letter.trim().toUpperCase(), a.url);
  });

  const audioByLabel = new Map<string, string>();
  (lesson.audio || []).forEach((a) => {
    audioByLabel.set(a.label.trim().toLowerCase(), a.url);
    const anyA = a as unknown as { id?: string };
    if (anyA.id) {
      audioByLabel.set(String(anyA.id).trim().toLowerCase(), a.url);
    }
  });

  const getCellText = (cell: unknown): string => {
    if (typeof cell === "string") return cell;
    if (Array.isArray(cell)) {
      return cell.map((item) => getCellText(item)).join(", ");
    }
    if (cell && typeof cell === "object") {
      const obj = cell as { text?: unknown; word?: unknown; label?: unknown };
      if (obj.text !== undefined) return String(obj.text);
      if (obj.word !== undefined) return String(obj.word);
      if (obj.label !== undefined) return String(obj.label);
    }
    return cell == null ? "" : String(cell);
  };

  const findAudioForCell = (cell: unknown): string | undefined => {
    if (cell && typeof cell === "object" && "audio_id" in cell) {
      const aid = String((cell as { audio_id?: unknown }).audio_id ?? "").trim().toLowerCase();
      if (aid && audioByLabel.has(aid)) return audioByLabel.get(aid);
    }
    const clean = getCellText(cell).trim().toLowerCase();
    if (!clean) return undefined;
    if (audioByLabel.has(clean)) return audioByLabel.get(clean);
    const firstWord = clean.split(/[\s(/,]+/)[0];
    return audioByLabel.get(firstWord);
  };

  const parkUkUrl = lesson.audio?.find((a) => a.label.toLowerCase().includes("british"))?.url;
  const parkUsUrl = lesson.audio?.find((a) => a.label.toLowerCase().includes("american"))?.url;

  const renderParkButtons = (text: string) => {
    if (lesson.number !== 1 || !text.toLowerCase().includes("park") || (!parkUkUrl && !parkUsUrl)) {
      return null;
    }
    return (
      <span className="ml-2 inline-flex flex-wrap items-center gap-1.5">
        {parkUkUrl && (
          <button
            type="button"
            onClick={() => playAudio(parkUkUrl)}
            className="inline-flex items-center gap-1 rounded border bg-background px-2 py-0.5 text-xs font-medium text-primary hover:bg-accent"
            title="Լսել British English արտասանությունը"
          >
            <span>UK</span>
            <span>🔊</span>
          </button>
        )}
        {parkUsUrl && (
          <button
            type="button"
            onClick={() => playAudio(parkUsUrl)}
            className="inline-flex items-center gap-1 rounded border bg-background px-2 py-0.5 text-xs font-medium text-primary hover:bg-accent"
            title="Լսել American English արտասանությունը"
          >
            <span>US</span>
            <span>🔊</span>
          </button>
        )}
      </span>
    );
  };

  return (
    <section className="mx-auto max-w-5xl space-y-6 px-6 pb-14">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {data.level} Մակարդակ • Դաս {lesson.number} / {data.grammar.length}
          </span>
          <h2 className="text-2xl font-bold tracking-tight">
            {lesson.number}. {lesson.title}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => toggleLessonCompleted(lessonStorageId)}
            className={`rounded-md border px-3 py-1.5 text-sm font-medium transition ${
              isLessonCompleted
                ? "border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700"
                : "hover:bg-accent"
            }`}
          >
            {isLessonCompleted ? "Ավարտված է ✓" : "Նշել ավարտված"}
          </button>
          {(level === "A0" || level === "A1") && (
            <button
              type="button"
              onClick={() => setSelectedA1Index(null)}
              className="rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-accent"
            >
              ← Ճանապարհ
            </button>
          )}
          <button
            type="button"
            disabled={!hasPrev}
            onClick={() => {
              if (level === "A0" || level === "A1") {
                setSelectedA1Index((i) => Math.max(0, (i ?? 0) - 1));
              } else {
                setCurrentIndex((i) => Math.max(0, i - 1));
              }
            }}
            className="rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            ← Նախորդ դաս
          </button>
          <button
            type="button"
            disabled={!hasNext}
            onClick={() => {
              if (level === "A0" || level === "A1") {
                setSelectedA1Index((i) => Math.min(data.grammar.length - 1, (i ?? 0) + 1));
              } else {
                setCurrentIndex((i) => Math.min(data.grammar.length - 1, i + 1));
              }
            }}
            className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Հաջորդ դաս →
          </button>
        </div>
      </div>

      {lesson.audio && lesson.audio.length > 0 && (
        <div className="hidden space-y-2 rounded-lg border bg-muted/30 p-4">
          <p className="text-sm font-medium">Աուդիո նյութեր՝</p>
          <div className="flex flex-wrap gap-2">
            {lesson.audio.map((a) => (
              <button
                key={a.label}
                type="button"
                onClick={() => playAudio(a.url)}
                className="rounded-md border bg-background px-3 py-1.5 text-sm hover:bg-accent"
              >
                ▶ {a.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {lesson.alphabet_audio && lesson.alphabet_audio.length > 0 && (
        <div className="space-y-2 rounded-lg border bg-muted/30 p-4">
          <p className="text-sm font-medium">Այբուբեն (A–Z)՝</p>
          <div className="flex flex-wrap gap-1.5">
            {lesson.alphabet_audio.map((item) => (
              <button
                key={item.letter}
                type="button"
                onClick={() => playAudio(item.url)}
                className="h-9 w-9 rounded border bg-background text-sm font-semibold hover:bg-accent"
              >
                {item.letter}
              </button>
            ))}
          </div>
        </div>
      )}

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
            const isWarning = block.variant === "warning";
            return (
              <div
                key={idx}
                className={`rounded-md border-l-4 p-3.5 text-sm leading-relaxed ${
                  isExample
                    ? "border-emerald-500 bg-emerald-500/10 text-foreground"
                    : isWarning
                      ? "border-red-500 bg-red-500/10 text-foreground"
                      : "border-amber-500 bg-amber-500/10 text-foreground"
                }`}
              >
                {block.title && <p className="mb-1 font-semibold">{block.title}</p>}
                <p>{block.text}</p>
              </div>
            );
          }
          if (block.type === "common_mistakes") {
            return (
              <div key={idx} className="space-y-3 pt-2">
                {block.title && <h3 className="text-lg font-semibold">{block.title}</h3>}
                <div className="space-y-3">
                  {(block.items || []).map((item, mIdx) => (
                    <div key={mIdx} className="space-y-1.5 rounded-md border bg-muted/20 p-3.5 text-sm">
                      <p className="text-red-600 dark:text-red-400">
                        <span className="font-semibold">✗ Սխալ՝</span> {item.incorrect}
                      </p>
                      <p className="text-emerald-600 dark:text-emerald-400">
                        <span className="font-semibold">✓ Ճիշտ՝</span> {item.correct}
                      </p>
                      {item.explanation && (
                        <p className="pt-0.5 text-xs leading-relaxed text-muted-foreground">
                          {item.explanation}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          }
          if (block.type === "faq") {
            return (
              <div key={idx} className="space-y-3 pt-2">
                {block.title && <h3 className="text-lg font-semibold">{block.title}</h3>}
                <div className="space-y-2">
                  {block.items.map((item, fIdx) => (
                    <details key={fIdx} className="rounded-md border bg-muted/20 p-3">
                      <summary className="cursor-pointer font-medium">{item.question}</summary>
                      <p className="mt-2 text-sm leading-relaxed text-foreground/90">{item.answer}</p>
                    </details>
                  ))}
                </div>
              </div>
            );
          }
          if (block.type === "table") {
            const headerText = (block.headers || []).join(" ").toLowerCase();
            const isGrammarInflectionTable =
              headerText.includes("եզակի թիվ") ||
              headerText.includes("հոգնակի թիվ") ||
              headerText.includes("նոր բառ") ||
              headerText.includes("մակբայ") ||
              headerText.includes("կանոն") ||
              headerText.includes("երրորդ դեմք");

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
                          const cellText = getCellText(cell).trim();
                          if (
                            lesson.number === 1 &&
                            headerText.includes("british english") &&
                            cellText.toLowerCase() === "park"
                          ) {
                            const url = cIdx === 0 ? parkUkUrl : parkUsUrl;
                            if (url) {
                              return (
                                <td key={cIdx} className="border-t px-3 py-2">
                                  <button
                                    type="button"
                                    onClick={() => playAudio(url)}
                                    className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
                                    title={cIdx === 0 ? "British English" : "American English"}
                                  >
                                    <span>{cellText}</span>
                                    <span className="text-xs">🔊</span>
                                  </button>
                                </td>
                              );
                            }
                          }
                          if (
                            lesson.number === 1 &&
                            cIdx === 0 &&
                            headerText.includes("տառ") &&
                            alphabetByLetter.has(cellText.toUpperCase())
                          ) {
                            const letterUrl = alphabetByLetter.get(cellText.toUpperCase())!;
                            return (
                              <td key={cIdx} className="border-t px-3 py-2">
                                <button
                                  type="button"
                                  onClick={() => playAudio(letterUrl)}
                                  className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline"
                                  title={`Լսել ${cellText} տառը`}
                                >
                                  <span>{cellText}</span>
                                  <span className="text-xs">🔊</span>
                                </button>
                              </td>
                            );
                          }
                          if (
                            lesson.number === 3 &&
                            headerText.includes("բրիտանական արտասանություն") &&
                            (cIdx === 1 || cIdx === 2)
                          ) {
                            const carUrl =
                              cIdx === 1
                                ? audioByLabel.get("car (british english)") ||
                                  audioByLabel.get("car_uk") ||
                                  audioByLabel.get("car (uk)")
                                : audioByLabel.get("car (american english)") ||
                                  audioByLabel.get("car_us") ||
                                  audioByLabel.get("car (us)");
                            if (carUrl) {
                              return (
                                <td key={cIdx} className="border-t px-3 py-2">
                                  <button
                                    type="button"
                                    onClick={() => playAudio(carUrl)}
                                    className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
                                    title={cIdx === 1 ? "British English" : "American English"}
                                  >
                                    <span>{cellText}</span>
                                    <span className="text-xs">🔊</span>
                                  </button>
                                </td>
                              );
                            }
                          }
                          const isCombinationCol =
                            cIdx === 0 &&
                            (block.headers?.[0] || "").toLowerCase().includes("համակցություն");
                          if (isCombinationCol) {
                            return (
                              <td key={cIdx} className="border-t px-3 py-2">
                                {getCellText(cell)}
                              </td>
                            );
                          }
                          if (Array.isArray(cell)) {
                            return (
                              <td key={cIdx} className="border-t px-3 py-2">
                                <div className="flex flex-wrap gap-1.5">
                                  {cell.map((item, iIdx) => {
                                    const itemLabel = getCellText(item);
                                    const itemAudio = findAudioForCell(item);
                                    return itemAudio ? (
                                      <button
                                        key={iIdx}
                                        type="button"
                                        onClick={() => playAudio(itemAudio)}
                                        className="inline-flex items-center gap-1 rounded border bg-background px-2 py-0.5 text-xs font-medium text-primary hover:bg-accent"
                                        title="Լսել արտասանությունը"
                                      >
                                        <span>{itemLabel}</span>
                                        <span>🔊</span>
                                      </button>
                                    ) : (
                                      <span key={iIdx} className="text-sm">
                                        {itemLabel}
                                        {iIdx < cell.length - 1 ? "," : ""}
                                      </span>
                                    );
                                  })}
                                </div>
                              </td>
                            );
                          }
                          const cellLabel = getCellText(cell);
                          if (!isGrammarInflectionTable && typeof cell === "string" && cell.includes(",")) {
                            const parts = cell.split(",").map((p) => p.trim()).filter(Boolean);
                            const anyAudio = parts.some((p) => findAudioForCell(p));
                            if (anyAudio) {
                              return (
                                <td key={cIdx} className="border-t px-3 py-2">
                                  <div className="flex flex-wrap gap-1.5">
                                    {parts.map((part, pIdx) => {
                                      const partAudio = findAudioForCell(part);
                                      return partAudio ? (
                                        <button
                                          key={pIdx}
                                          type="button"
                                          onClick={() => playAudio(partAudio)}
                                          className="inline-flex items-center gap-1 rounded border bg-background px-2 py-0.5 text-xs font-medium text-primary hover:bg-accent"
                                          title="Լսել արտասանությունը"
                                        >
                                          <span>{part}</span>
                                          <span>🔊</span>
                                        </button>
                                      ) : (
                                        <span key={pIdx} className="text-sm">
                                          {part}
                                        </span>
                                      );
                                    })}
                                  </div>
                                </td>
                              );
                            }
                          }
                          const audioUrl = isGrammarInflectionTable ? undefined : findAudioForCell(cell);
                          return (
                            <td key={cIdx} className="border-t px-3 py-2">
                              {audioUrl ? (
                                <button
                                  type="button"
                                  onClick={() => playAudio(audioUrl)}
                                  className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
                                  title="Լսել արտասանությունը"
                                >
                                  <span>{cellLabel}</span>
                                  <span className="text-xs">🔊</span>
                                </button>
                              ) : (
                                cellLabel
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

      {lesson.assessment && lesson.assessment.questions && lesson.assessment.questions.length > 0 && (
        <div className="space-y-4 rounded-lg border p-6 shadow-sm">
          <div className="space-y-1 border-b pb-3">
            <h3 className="text-xl font-semibold">
              {lesson.assessment.title || "Ստուգիր գիտելիքներդ"}
            </h3>
            {lesson.assessment.description && (
              <p className="text-sm text-muted-foreground">{lesson.assessment.description}</p>
            )}
          </div>
          {(() => {
            const totalQ = lesson.assessment.questions.length;
            const answeredQ = lesson.assessment.questions.filter(
              (q, qIdx) => selectedAnswers[`${level}-${lesson.number}-${q.id ?? qIdx}`] !== undefined
            ).length;
            const percent = totalQ > 0 ? Math.round((answeredQ / totalQ) * 100) : 0;
            return (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                  <span>
                    Պատասխանված՝ {answeredQ} / {totalQ}
                  </span>
                  <span>{percent}%</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>
            );
          })()}
          <div className="space-y-4">
            {lesson.assessment.questions.map((q, qIdx) => {
              const qKey = `${level}-${lesson.number}-${q.id ?? qIdx}`;
              const chosen = selectedAnswers[qKey];
              const isAnswered = chosen !== undefined;
              return (
                <div key={qKey} className="space-y-2 rounded-md border bg-muted/20 p-4">
                  <p className="font-medium">
                    {qIdx + 1}. {q.question}
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt, oIdx) => {
                      const isSelected = chosen === oIdx;
                      const isCorrect = oIdx === q.correct_answer;
                      let btnClass = "border bg-background hover:bg-accent";
                      if (isAnswered) {
                        if (isCorrect) {
                          btnClass =
                            "border-emerald-500 bg-emerald-500/15 font-medium text-emerald-900 dark:text-emerald-200";
                        } else {
                          btnClass = isSelected
                            ? "border-red-500 bg-red-500/20 font-medium text-red-900 dark:text-red-200"
                            : "border-red-300 bg-red-500/10 text-red-900/80 dark:text-red-200/80";
                        }
                      }
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() =>
                            setSelectedAnswers((prev) => ({ ...prev, [qKey]: oIdx }))
                          }
                          className={`rounded-md px-3 py-2 text-left text-sm transition-colors ${btnClass}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {isAnswered && q.explanation && (
                    <p className="pt-1 text-xs text-muted-foreground">{q.explanation}</p>
                  )}
                </div>
              );
            })}
          </div>
          {(() => {
            const totalQ = lesson.assessment.questions.length;
            const answeredQ = lesson.assessment.questions.filter(
              (q, qIdx) => selectedAnswers[`${level}-${lesson.number}-${q.id ?? qIdx}`] !== undefined
            ).length;
            if (answeredQ === 0) return null;
            const correctQ = lesson.assessment.questions.filter(
              (q, qIdx) =>
                selectedAnswers[`${level}-${lesson.number}-${q.id ?? qIdx}`] === q.correct_answer
            ).length;
            const correctPercent = totalQ > 0 ? Math.round((correctQ / totalQ) * 100) : 0;
            return (
              <div className="border-t pt-3 text-sm font-medium text-emerald-600 dark:text-emerald-400">
                Ճիշտ պատասխաններ՝ {correctQ} / {totalQ} ({correctPercent}%)
              </div>
            );
          })()}
        </div>
      )}

      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          disabled={!hasPrev}
          onClick={() => {
            if (level === "A0" || level === "A1") {
              setSelectedA1Index((i) => Math.max(0, (i ?? 0) - 1));
            } else {
              setCurrentIndex((i) => Math.max(0, i - 1));
            }
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
        >
          ← Նախորդ դաս
        </button>
        <button
          type="button"
          disabled={!hasNext}
          onClick={() => {
            if (level === "A0" || level === "A1") {
              setSelectedA1Index((i) => Math.min(data.grammar.length - 1, (i ?? 0) + 1));
            } else {
              setCurrentIndex((i) => Math.min(data.grammar.length - 1, i + 1));
            }
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Հաջորդ դաս →
        </button>
      </div>
    </section>
  );
}
