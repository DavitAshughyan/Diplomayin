"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useGuestState } from "@/hooks/use-guest-state";

interface AudioItem {
  id?: string;
  label: string;
  url: string;
}

interface QuizQuestion {
  id?: string;
  type?: string;
  question: string;
  options: string[];
  correct_answer: number;
  explanation?: string;
}

interface MatchPair {
  left: string;
  right: string;
}

interface WordOrderItem {
  words?: string[];
  question?: string;
  options?: string[];
  answer: string;
}

function TranslationExercise({
  startNumber,
  items,
}: {
  startNumber: number;
  items: WordOrderItem[];
}) {
  const [inputs, setInputs] = useState<Record<number, string>>({});
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const normalize = (s: string) => s.trim().replace(/[.!?]+$/, "").toLowerCase();

  return (
    <div className="space-y-4 pt-2">
      {items.map((item, idx) => {
        const val = inputs[idx] || "";
        const isChecked = !!checked[idx];
        const isCorrect = isChecked && normalize(val) === normalize(item.answer);
        const isWrong = isChecked && !isCorrect;

        return (
          <div key={idx} className="space-y-2 rounded-md border bg-muted/20 p-4">
            <p className="font-medium">
              {startNumber + idx}. Թարգմանիր անգլերեն՝ {item.question}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={val}
                onChange={(e) => {
                  setChecked((prev) => ({ ...prev, [idx]: false }));
                  setInputs((prev) => ({ ...prev, [idx]: e.target.value }));
                }}
                placeholder="Գրիր թարգմանությունը..."
                className={`min-w-60 flex-1 rounded-md border px-3 py-1.5 text-sm ${
                  isCorrect
                    ? "border-emerald-500 bg-emerald-500/15"
                    : isWrong
                      ? "border-red-500 bg-red-500/15"
                      : "bg-background"
                }`}
              />
              <button
                type="button"
                onClick={() => setChecked((prev) => ({ ...prev, [idx]: true }))}
                className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90"
              >
                Ստուգել
              </button>
            </div>
            {isWrong && (
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                Ճիշտը՝ {item.answer}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

function WordOrderExercise({
  startNumber,
  items,
}: {
  startNumber: number;
  items: WordOrderItem[];
}) {
  const [selectedIndices, setSelectedIndices] = useState<Record<number, number[]>>({});
  const [checked, setChecked] = useState<Record<number, boolean>>({});

  return (
    <div className="space-y-4 pt-2">
      {items.map((item, idx) => {
        const chosen = selectedIndices[idx] || [];
        const isChecked = !!checked[idx];
        const words = item.words || [];
        const builtSentence = chosen.map((wIdx) => words[wIdx]).join(" ");
        const normalize = (s: string) => s.trim().replace(/[.!?]+$/, "").toLowerCase();
        const isCorrect = isChecked && normalize(builtSentence) === normalize(item.answer);
        const isWrong = isChecked && !isCorrect;

        return (
          <div key={idx} className="space-y-3 rounded-md border bg-muted/20 p-4">
            <p className="font-medium">
              {startNumber + idx}. Կազմիր նախադասություն տրված բառերից՝
            </p>

            <div
              className={`min-h-10 rounded border px-3 py-2 text-sm ${
                isCorrect
                  ? "border-emerald-500 bg-emerald-500/15"
                  : isWrong
                    ? "border-red-500 bg-red-500/15"
                    : "bg-background"
              }`}
            >
              {chosen.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {chosen.map((wIdx, pos) => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() => {
                        setChecked((prev) => ({ ...prev, [idx]: false }));
                        setSelectedIndices((prev) => ({
                          ...prev,
                          [idx]: (prev[idx] || []).filter((_, i) => i !== pos),
                        }));
                      }}
                      className="rounded border bg-background px-2 py-0.5 font-medium text-foreground hover:bg-accent"
                    >
                      {words[wIdx]}
                    </button>
                  ))}
                </div>
              ) : (
                <span className="text-muted-foreground">Սեղմիր բառերի վրա՝ նախադասություն կազմելու համար</span>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(item.words || []).map((word, wIdx) => {
                const used = chosen.includes(wIdx);
                return (
                  <button
                    key={wIdx}
                    type="button"
                    disabled={used}
                    onClick={() => {
                      setChecked((prev) => ({ ...prev, [idx]: false }));
                      setSelectedIndices((prev) => ({
                        ...prev,
                        [idx]: [...(prev[idx] || []), wIdx],
                      }));
                    }}
                    className={`rounded border px-2.5 py-1 text-sm transition-colors ${
                      used
                        ? "cursor-default border-dashed opacity-40"
                        : "bg-background hover:bg-accent"
                    }`}
                  >
                    {word}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setChecked((prev) => ({ ...prev, [idx]: true }))}
                className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90"
              >
                Ստուգել
              </button>
              {isWrong && (
                <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                  Ճիշտը՝ {item.answer}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function MatchExercise({
  exerciseNumber,
  title,
  pairs,
  explanation,
}: {
  exerciseNumber: number;
  title: string;
  pairs: MatchPair[];
  explanation?: string;
}) {
  const [shuffledRights] = useState<string[]>(() => {
    const arr = pairs.map((p) => p.right);
    if (arr.length > 1) {
      return [...arr.slice(1), arr[0]];
    }
    return arr;
  });
  const [assignments, setAssignments] = useState<Record<number, number>>({});
  const [selectedRightIdx, setSelectedRightIdx] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);

  const usedRightIndices = new Set(Object.values(assignments));

  const assignToSlot = (leftIdx: number, rightIdx: number) => {
    setChecked(false);
    setAssignments((prev) => {
      const next = { ...prev };
      for (const [k, v] of Object.entries(next)) {
        if (v === rightIdx) delete next[Number(k)];
      }
      next[leftIdx] = rightIdx;
      return next;
    });
    setSelectedRightIdx(null);
  };

  return (
    <div className="space-y-3 rounded-md border bg-muted/20 p-4">
      <p className="font-medium">
        {exerciseNumber}. {title}
      </p>
      <p className="text-xs text-muted-foreground">
        Քաշիր կամ սեղմիր աջ կողմի տարբերակը և տեղադրիր համապատասխան տողում
      </p>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          {pairs.map((pair, pIdx) => {
            const assignedIdx = assignments[pIdx];
            const assigned = assignedIdx !== undefined ? shuffledRights[assignedIdx] : undefined;
            const isCorrect = checked && assigned === pair.right;
            const isWrong = checked && assigned !== pair.right;
            return (
              <div
                key={pIdx}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const droppedIdx = Number(e.dataTransfer.getData("text/plain"));
                  if (!Number.isNaN(droppedIdx)) assignToSlot(pIdx, droppedIdx);
                }}
                onClick={() => {
                  if (selectedRightIdx !== null) {
                    assignToSlot(pIdx, selectedRightIdx);
                  } else if (assignedIdx !== undefined) {
                    setChecked(false);
                    setAssignments((prev) => {
                      const next = { ...prev };
                      delete next[pIdx];
                      return next;
                    });
                  }
                }}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded border px-3 py-2 text-sm transition-colors ${
                  isCorrect
                    ? "border-emerald-500 bg-emerald-500/15"
                    : isWrong
                      ? "border-red-500 bg-red-500/15"
                      : selectedRightIdx !== null
                        ? "border-primary/60 bg-background hover:bg-accent"
                        : "bg-background"
                }`}
              >
                <span className="font-medium">{pair.left}</span>
                <div className="flex flex-col items-end gap-1">
                  <span
                    className={`rounded border px-2 py-0.5 text-xs ${
                      assigned
                        ? "border-solid font-medium text-foreground"
                        : "border-dashed text-muted-foreground"
                    }`}
                  >
                    {assigned || "Տեղադրել այստեղ"}
                  </span>
                  {isWrong && (
                    <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                      Ճիշտը՝ {pair.right}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="space-y-2">
          {shuffledRights.map((rightText, rIdx) => {
            const isUsed = usedRightIndices.has(rIdx);
            const isSelected = selectedRightIdx === rIdx;
            return (
              <div
                key={rIdx}
                draggable={!isUsed}
                onDragStart={(e) => e.dataTransfer.setData("text/plain", String(rIdx))}
                onClick={() => {
                  if (!isUsed) {
                    setSelectedRightIdx(isSelected ? null : rIdx);
                  }
                }}
                className={`rounded border px-3 py-2 text-sm transition-colors ${
                  isUsed
                    ? "cursor-default border-dashed opacity-40"
                    : isSelected
                      ? "cursor-pointer border-primary bg-primary/10 font-medium"
                      : "cursor-grab bg-background hover:bg-accent"
                }`}
              >
                {rightText}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-3 pt-1">
        <button
          type="button"
          onClick={() => setChecked(true)}
          className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90"
        >
          Ստուգել
        </button>
        {checked && explanation && (
          <p className="text-xs text-muted-foreground">{explanation}</p>
        )}
      </div>
    </div>
  );
}

type LessonBlock =
  | { type: "heading"; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; ordered?: boolean; items: string[] }
  | { type: "callout"; variant?: "example" | "note" | "tip" | "warning"; title?: string; text: string }
  | { type: "table"; headers?: string[]; rows: string[][] }
  | { type: "quiz"; title?: string; questions: QuizQuestion[] }
  | {
      type: "exercise";
      id?: string;
      exercise_type?: string;
      question?: string;
      options?: string[];
      pairs?: MatchPair[];
      items?: WordOrderItem[];
      correct_answer?: boolean | number | string | Record<string, string>;
      explanation?: string;
      title?: string;
      questions?: QuizQuestion[];
    };

interface TrackLesson {
  id?: string;
  number?: number;
  title?: string;
  subtitle?: string;
  audio?: AudioItem[];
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
  const searchParams = useSearchParams();
  const level = (searchParams.get("level") || "A1").toUpperCase();
  const { guestState, isHydrated, toggleLessonCompleted } = useGuestState();

  const [data, setData] = useState<A1Response | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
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
        <p className="text-muted-foreground">Բեռնվում են {level} {sectionLabel} դասերը...</p>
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
  const lessonStorageId =
    lesson.id || `${level.toLowerCase()}-${track.toLowerCase()}-${lessonNumber}`;
  const isLessonCompleted =
    isHydrated && guestState.completed_lessons.includes(lessonStorageId);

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

      {lesson.audio && lesson.audio.length > 0 && (
        <div className="space-y-2 rounded-lg border bg-muted/30 p-4">
          <p className="text-sm font-medium">Աուդիո նյութեր՝</p>
          <div className="space-y-2">
            {lesson.audio.map((a, aIdx) => (
              <div key={aIdx} className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-medium">{a.label}</span>
                <audio controls src={a.url} className="h-9 max-w-full" />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-4 rounded-lg border p-6 shadow-sm">
        {(() => {
          let exerciseCounter = 0;
          return (lesson.blocks || []).map((block, idx) => {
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
          if (block.type === "quiz" || block.type === "exercise") {
            if (
              block.type === "exercise" &&
              block.exercise_type === "word_order" &&
              block.items &&
              block.items.length > 0
            ) {
              const startNum = exerciseCounter + 1;
              exerciseCounter += block.items.length;
              return (
                <WordOrderExercise
                  key={idx}
                  startNumber={startNum}
                  items={block.items}
                />
              );
            }
            if (
              block.type === "exercise" &&
              block.exercise_type === "translation" &&
              block.items &&
              block.items.length > 0
            ) {
              const startNum = exerciseCounter + 1;
              exerciseCounter += block.items.length;
              return (
                <TranslationExercise
                  key={idx}
                  startNumber={startNum}
                  items={block.items}
                />
              );
            }
            if (
              block.type === "exercise" &&
              block.exercise_type === "fill_blanks" &&
              block.items &&
              block.items.length > 0
            ) {
              const fillQuestions: QuizQuestion[] = block.items.map((it, iIdx) => {
                const opts = it.options || [];
                const correctIdx = opts.findIndex(
                  (o) => o.trim().toLowerCase() === String(it.answer || "").trim().toLowerCase()
                );
                return {
                  id: `fill-${idx}-${iIdx}`,
                  question: it.question || "",
                  options: opts,
                  correct_answer: correctIdx >= 0 ? correctIdx : 0,
                };
              });
              return (
                <div key={idx} className="space-y-4 pt-2">
                  {fillQuestions.map((q, qIdx) => {
                    exerciseCounter += 1;
                    const displayNum = exerciseCounter;
                    const qKey = `${lessonNumber}-${idx}-${q.id || qIdx}`;
                    const chosen = selectedAnswers[qKey];
                    const isAnswered = chosen !== undefined;
                    return (
                      <div key={qKey} className="space-y-2 rounded-md border bg-muted/20 p-4">
                        <p className="font-medium">
                          {displayNum}. {q.question}
                        </p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {q.options.map((opt, oIdx) => {
                            const isSelected = chosen === oIdx;
                            const isCorrect = oIdx === q.correct_answer;
                            let btnClass = "border bg-background hover:bg-accent";
                            if (isAnswered) {
                              if (isCorrect) {
                                btnClass = "border-emerald-500 bg-emerald-500/15 font-medium text-emerald-900 dark:text-emerald-200";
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
                      </div>
                    );
                  })}
                </div>
              );
            }
            if (block.type === "exercise" && block.pairs && block.pairs.length > 0) {
              exerciseCounter += 1;
              return (
                <MatchExercise
                  key={idx}
                  exerciseNumber={exerciseCounter}
                  title={block.question || block.title || "Համապատասխանեցրու (Match)"}
                  pairs={block.pairs}
                  explanation={block.explanation}
                />
              );
            }

            const questionsList: QuizQuestion[] =
              block.questions && block.questions.length > 0
                ? block.questions
                : block.type === "exercise" && block.question
                  ? [
                      {
                        id: block.id,
                        type: block.exercise_type,
                        question: block.question,
                        options:
                          block.options && block.options.length > 0
                            ? block.options
                            : block.exercise_type === "true_false" || typeof block.correct_answer === "boolean"
                              ? ["True", "False"]
                              : [],
                        correct_answer:
                          typeof block.correct_answer === "boolean"
                            ? block.correct_answer
                              ? 0
                              : 1
                            : typeof block.correct_answer === "number"
                              ? block.correct_answer
                              : 0,
                        explanation: block.explanation,
                      },
                    ]
                  : [];

            return (
              <div key={idx} className="space-y-4 pt-2">
                {block.title && <h3 className="text-lg font-semibold">{block.title}</h3>}
                <div className="space-y-4">
                  {questionsList.map((q, qIdx) => {
                    exerciseCounter += 1;
                    const displayNum = exerciseCounter;
                    const qKey = `${lessonNumber}-${idx}-${q.id || qIdx}`;
                    const chosen = selectedAnswers[qKey];
                    const isAnswered = chosen !== undefined;
                    return (
                      <div key={qKey} className="space-y-2 rounded-md border bg-muted/20 p-4">
                        <p className="font-medium">
                          {displayNum}. {q.question}
                        </p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {q.options.map((opt, oIdx) => {
                            const isSelected = chosen === oIdx;
                            const isCorrect = oIdx === q.correct_answer;
                            let btnClass = "border bg-background hover:bg-accent";
                            if (isAnswered) {
                              if (isCorrect) {
                                btnClass = "border-emerald-500 bg-emerald-500/15 font-medium text-emerald-900 dark:text-emerald-200";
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
              </div>
            );
          }
          return null;
        });
        })()}
      </div>
    </section>
  );
}
