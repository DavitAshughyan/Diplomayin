"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useGuestState } from "@/hooks/use-guest-state";
import { useTestResults } from "@/lib/test-results";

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

const NUMBER_WORD_MAP: Record<string, string> = {
  zero: "0", one: "1", two: "2", three: "3", four: "4",
  five: "5", six: "6", seven: "7", eight: "8", nine: "9",
  ten: "10", eleven: "11", twelve: "12", thirteen: "13", fourteen: "14",
  fifteen: "15", sixteen: "16", seventeen: "17", eighteen: "18", nineteen: "19",
  twenty: "20", thirty: "30", forty: "40", fifty: "50",
  sixty: "60", seventy: "70", eighty: "80", ninety: "90", hundred: "100",
};

function normalizeWritingAnswer(s: string): string {
  return s
    .trim()
    .replace(/[.!?]+$/g, "")
    .toLowerCase()
    .split(/\s+/)
    .map((tok) => NUMBER_WORD_MAP[tok] ?? tok)
    .join(" ");
}

function TranslationExercise({
  startNumber,
  items,
  onResult,
}: {
  startNumber: number;
  items: WordOrderItem[];
  onResult?: (isCorrect: boolean) => void;
}) {
  const [inputs, setInputs] = useState<Record<number, string>>({});
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const normalize = normalizeWritingAnswer;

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
                disabled={isChecked}
                onChange={(e) => {
                  setChecked((prev) => ({ ...prev, [idx]: false }));
                  setInputs((prev) => ({ ...prev, [idx]: e.target.value }));
                }}
                placeholder="Գրիր թարգմանությունը..."
                className={`min-w-60 flex-1 rounded-md border px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-75 ${
                  isCorrect
                    ? "border-emerald-500 bg-emerald-500/15"
                    : isWrong
                      ? "border-red-500 bg-red-500/15"
                      : "bg-background"
                }`}
              />
              <button
                type="button"
                disabled={isChecked}
                onClick={() => {
                  setChecked((prev) => ({ ...prev, [idx]: true }));
                  onResult?.(normalize(val) === normalize(item.answer));
                }}
                className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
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
  onResult,
}: {
  startNumber: number;
  items: WordOrderItem[];
  onResult?: (isCorrect: boolean) => void;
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
                      disabled={isChecked}
                      onClick={() => {
                        if (isChecked) return;
                        setChecked((prev) => ({ ...prev, [idx]: false }));
                        setSelectedIndices((prev) => ({
                          ...prev,
                          [idx]: (prev[idx] || []).filter((_, i) => i !== pos),
                        }));
                      }}
                      className="rounded border bg-background px-2 py-0.5 font-medium text-foreground hover:bg-accent disabled:cursor-not-allowed"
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
                    disabled={used || isChecked}
                    onClick={() => {
                      if (isChecked) return;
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
                disabled={isChecked}
                onClick={() => {
                  setChecked((prev) => ({ ...prev, [idx]: true }));
                  onResult?.(normalize(builtSentence) === normalize(item.answer));
                }}
                className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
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
  onResult,
}: {
  exerciseNumber: number;
  title: string;
  pairs: MatchPair[];
  explanation?: string;
  onResult?: (isCorrect: boolean) => void;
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
                  if (checked) return;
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
                draggable={!isUsed && !checked}
                onDragStart={(e) => e.dataTransfer.setData("text/plain", String(rIdx))}
                onClick={() => {
                  if (!isUsed && !checked) {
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
          disabled={checked}
          onClick={() => {
            setChecked(true);
            const allOk = pairs.every(
              (pair, pIdx) =>
                assignments[pIdx] !== undefined && shuffledRights[assignments[pIdx]] === pair.right
            );
            onResult?.(allOk);
          }}
          className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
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
  const { results, recordResult } = useTestResults();

  const [data, setData] = useState<A1Response | null>(null);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedReadingIndex, setSelectedReadingIndex] = useState<number | null>(null);
  const [writingStep, setWritingStep] = useState(0);
  const [writingResults, setWritingResults] = useState<Record<number, boolean>>({});
  const [writingWarning, setWritingWarning] = useState<string | null>(null);
  const [showWritingSummary, setShowWritingSummary] = useState(false);
  const [audioProgress, setAudioProgress] = useState<number | null>(null);
  const [vocabDict, setVocabDict] = useState<
    Record<string, { word: string; translation?: string; ipa?: string; audioUrl?: string }>
  >({});
  const [clickedWord, setClickedWord] = useState<{
    word: string;
    translation?: string;
    ipa?: string;
    audioUrl?: string;
  } | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setError(null);
    setCurrentIndex(0);
    setSelectedReadingIndex(null);
    setWritingStep(0);
    setWritingResults({});
    setShowWritingSummary(false);
    setAudioProgress(null);
    setClickedWord(null);
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
    fetch(`${apiUrl}/a1?track=${encodeURIComponent(track)}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json: A1Response) => setData(json))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));

    if (track === "Reading") {
      fetch(`${apiUrl}/a1?track=Vocabulary`)
        .then((res) => (res.ok ? res.json() : null))
        .then((vJson) => {
          if (!vJson?.lessons) return;
          const dict: Record<
            string,
            { word: string; translation?: string; ipa?: string; audioUrl?: string }
          > = {};
          for (const vLesson of vJson.lessons) {
            for (const w of vLesson.words || []) {
              const key = String(w.word || "").trim().toLowerCase();
              if (key) {
                dict[key] = {
                  word: w.word,
                  translation: w.translation,
                  ipa: w.ipa,
                  audioUrl: w.audio?.url,
                };
              }
            }
          }
          setVocabDict(dict);
        })
        .catch(() => {});
    }
  }, [track]);

  useEffect(() => {
    if (track !== "Reading" || !data || selectedReadingIndex === null) return;
    const activeLesson = data.lessons[selectedReadingIndex];
    if (!activeLesson) return;
    const num = activeLesson.number ?? selectedReadingIndex + 1;
    const storageId =
      activeLesson.id || `${level.toLowerCase()}-${track.toLowerCase()}-${num}`;
    const qList: { key: string; correct: number }[] = [];
    (activeLesson.blocks || []).forEach((b, bIdx) => {
      if (b.type === "quiz" || b.type === "exercise") {
        if (b.type === "exercise" && b.pairs) {
          qList.push({
            key: `${num}-${bIdx}-${b.id || 0}`,
            correct: 1,
          });
          return;
        }
        const list =
          b.questions && b.questions.length > 0
            ? b.questions
            : b.type === "exercise" && b.question
              ? [
                  {
                    id: b.id,
                    correct_answer:
                      typeof b.correct_answer === "boolean"
                        ? b.correct_answer
                          ? 0
                          : 1
                        : typeof b.correct_answer === "number"
                          ? b.correct_answer
                          : 0,
                  },
                ]
              : [];
        list.forEach((q, qIdx) => {
          qList.push({
            key: `${num}-${bIdx}-${q.id || qIdx}`,
            correct: q.correct_answer,
          });
        });
      }
    });
    if (qList.length > 0) {
      const answeredCount = qList.filter(
        (it) => selectedAnswers[it.key] !== undefined
      ).length;
      if (answeredCount > 0) {
        const correctCount = qList.filter(
          (it) => selectedAnswers[it.key] === it.correct
        ).length;
        const pct = Math.round((correctCount / qList.length) * 100);
        const existing = results[storageId];
        if (!existing || existing.lastScore !== pct) {
          recordResult(storageId, pct);
        }
      }
    }
  }, [track, data, selectedReadingIndex, selectedAnswers, level, results, recordResult]);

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

  if ((track === "Reading" || track === "Writing") && selectedReadingIndex === null) {
    return (
      <section className="mx-auto w-full max-w-5xl space-y-6 px-4 pb-14 sm:px-6 lg:px-8">
        <div className="border-b pb-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {level} Մակարդակ
          </span>
          <h2 className="text-2xl font-bold tracking-tight">
            {track === "Writing" ? "Գրավոր խոսքի թեստեր" : "Ընթերցանության դասեր"}
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.lessons.map((item, idx) => {
            const num = item.number ?? idx + 1;
            const title = item.title || `${track === "Writing" ? "Թեստ" : "Դաս"} ${num}`;
            const itemStorageId =
              item.id || `${level.toLowerCase()}-${track.toLowerCase()}-${num}`;
            const completed =
              isHydrated && guestState.completed_lessons.includes(itemStorageId);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setSelectedReadingIndex(idx);
                  setAudioProgress(null);
                  setWritingStep(0);
                  setWritingResults({});
                  setShowWritingSummary(false);
                }}
                className={`flex flex-col items-start justify-between gap-2 rounded-lg border p-5 text-left shadow-sm transition-colors ${
                  completed
                    ? "border-emerald-500/50 bg-emerald-500/10 hover:bg-emerald-500/15"
                    : "bg-card hover:border-primary/50 hover:bg-accent/50"
                }`}
              >
                <div className="space-y-1">
                  <h3 className="text-lg font-semibold">{title}</h3>
                  {item.subtitle && (
                    <p className="line-clamp-2 text-sm text-muted-foreground">{item.subtitle}</p>
                  )}
                  {results[itemStorageId] && (
                    <p className="pt-1 text-xs font-medium text-muted-foreground">
                      Վերջին արդյունք՝ {results[itemStorageId].lastScore}% • Լավագույն արդյունք՝{" "}
                      {results[itemStorageId].bestScore}%
                    </p>
                  )}
                </div>
                <span
                  className={`text-xs font-medium ${
                    completed ? "text-emerald-700 dark:text-emerald-300" : "text-primary"
                  }`}
                >
                  {completed
                    ? "Ավարտված է ✓"
                    : track === "Writing"
                      ? "Բացել թեստը →"
                      : "Բացել դասը →"}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  const activeIdx =
    track === "Reading" || track === "Writing" ? (selectedReadingIndex ?? 0) : currentIndex;
  const lesson = data.lessons[activeIdx];
  const hasPrev = activeIdx > 0;
  const hasNext = activeIdx < data.lessons.length - 1;
  const lessonNumber = lesson.number ?? activeIdx + 1;
  const lessonTitle = lesson.title || `Դաս ${lessonNumber}`;
  const lessonStorageId =
    lesson.id || `${level.toLowerCase()}-${track.toLowerCase()}-${lessonNumber}`;
  const isLessonCompleted =
    isHydrated && guestState.completed_lessons.includes(lessonStorageId);

  return (
    <section className="mx-auto w-full max-w-5xl space-y-6 px-4 pb-14 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {level} Մակարդակ • {track === "Writing" ? "Թեստ" : "Դաս"} {lessonNumber} /{" "}
            {data.lessons.length}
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
          {(track === "Reading" || track === "Writing") && (
            <button
              type="button"
              onClick={() => {
                setSelectedReadingIndex(null);
                setAudioProgress(null);
              }}
              className="rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-accent"
            >
              {track === "Writing" ? "← Բոլոր թեստերը" : "← Բոլոր դասերը"}
            </button>
          )}
          <button
            type="button"
            disabled={!hasPrev}
            onClick={() => {
              if (track === "Reading" || track === "Writing") {
                setSelectedReadingIndex((i) => Math.max(0, (i ?? 0) - 1));
                setAudioProgress(null);
                setWritingStep(0);
                setWritingResults({});
                setShowWritingSummary(false);
              } else {
                setCurrentIndex((i) => Math.max(0, i - 1));
              }
            }}
            className="rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            {track === "Writing" ? "← Նախորդ" : "← Նախորդ դաս"}
          </button>
          <button
            type="button"
            disabled={!hasNext}
            onClick={() => {
              if (track === "Reading" || track === "Writing") {
                setSelectedReadingIndex((i) => Math.min(data.lessons.length - 1, (i ?? 0) + 1));
                setAudioProgress(null);
                setWritingStep(0);
                setWritingResults({});
                setShowWritingSummary(false);
              } else {
                setCurrentIndex((i) => Math.min(data.lessons.length - 1, i + 1));
              }
            }}
            className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {track === "Writing" ? "Հաջորդ →" : "Հաջորդ դաս →"}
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
                <audio
                  controls
                  src={a.url}
                  className="h-9 max-w-full"
                  onTimeUpdate={(e) => {
                    const el = e.currentTarget;
                    if (el.duration > 0) {
                      const adjusted = Math.max(0, el.currentTime - 1.5) / Math.max(0.1, el.duration - 1.5);
                      setAudioProgress(Math.min(1, adjusted));
                    }
                  }}
                  onEnded={() => setAudioProgress(null)}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {clickedWord && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/40 bg-primary/5 px-4 py-2.5 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-primary">{clickedWord.word}</span>
            {clickedWord.ipa && (
              <span className="text-muted-foreground">{clickedWord.ipa}</span>
            )}
            <span>—</span>
            <span className="font-medium">
              {clickedWord.translation || "Թարգմանությունը բառարանում չի գտնվել"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {clickedWord.audioUrl && (
              <button
                type="button"
                onClick={() => new Audio(clickedWord.audioUrl).play().catch(() => {})}
                className="rounded border bg-background px-2 py-0.5 text-xs hover:bg-accent"
              >
                🔊 Լսել
              </button>
            )}
            <button
              type="button"
              onClick={() => setClickedWord(null)}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      <div className="space-y-4 rounded-lg border p-6 shadow-sm">
        {(() => {
          let exerciseCounter = 0;
          let hasReachedExercises = false;
          const isEnglishReadingPara = (text: string) =>
            /[A-Za-z]{3,}/.test(text) && !/[\u0531-\u0587]{5,}/.test(text);
          const englishParas =
            track === "Reading"
              ? (lesson.blocks || [])
                  .map((b, i) => ({ b, i }))
                  .filter(({ b }) => b.type === "paragraph" && isEnglishReadingPara(b.text))
              : [];
          const totalEnglishChars = englishParas.reduce(
            (sum, { b }) => sum + (b.type === "paragraph" ? b.text.length : 0),
            0
          );
          const charOffsets = new Map<number, number>();
          let runningOffset = 0;
          for (const { b, i } of englishParas) {
            charOffsets.set(i, runningOffset);
            runningOffset += b.type === "paragraph" ? b.text.length : 0;
          }
          const activeCharIndex =
            audioProgress !== null && totalEnglishChars > 0
              ? Math.floor(audioProgress * totalEnglishChars)
              : -1;
          const writingBlocks = (lesson.blocks || []).filter(
            (b) =>
              b.type === "exercise" &&
              (b.exercise_type === "word_order" ||
                b.exercise_type === "fill_blanks" ||
                b.exercise_type === "translation") &&
              b.items &&
              b.items.length > 0
          );
          const hasMixedWriting = track === "Writing" && writingBlocks.length > 1;
          let mixedWritingRendered = false;

          return (lesson.blocks || []).map((block, idx) => {
          if (block.type === "heading") {
            if (/exercise|վարժություն/i.test(block.text)) {
              hasReachedExercises = true;
            }
            let readingProgressEl = null;
            if (track === "Reading" && /exercise|վարժություն/i.test(block.text)) {
              const rKeys: string[] = [];
              (lesson.blocks || []).forEach((b, bIdx) => {
                if (b.type === "quiz" || b.type === "exercise") {
                  if (b.questions && b.questions.length > 0) {
                    b.questions.forEach((q, qIdx) =>
                      rKeys.push(`${lessonNumber}-${bIdx}-${q.id || qIdx}`)
                    );
                  } else if (b.type === "exercise" && (b.question || b.pairs)) {
                    rKeys.push(`${lessonNumber}-${bIdx}-${b.id || 0}`);
                  }
                }
              });
              if (rKeys.length > 0) {
                const ansCount = rKeys.filter((k) => selectedAnswers[k] !== undefined).length;
                const pct = Math.round((ansCount / rKeys.length) * 100);
                const correctCount = (lesson.blocks || []).reduce((acc, b, bIdx) => {
                  if (b.type === "quiz" || b.type === "exercise") {
                    if (b.questions && b.questions.length > 0) {
                      b.questions.forEach((q, qIdx) => {
                        if (selectedAnswers[`${lessonNumber}-${bIdx}-${q.id || qIdx}`] === q.correct_answer) {
                          acc += 1;
                        }
                      });
                    } else if (b.type === "exercise" && b.pairs) {
                      if (selectedAnswers[`${lessonNumber}-${bIdx}-${b.id || 0}`] === 1) {
                        acc += 1;
                      }
                    } else if (b.type === "exercise" && b.question) {
                      const expected =
                        typeof b.correct_answer === "boolean"
                          ? b.correct_answer
                            ? 0
                            : 1
                          : typeof b.correct_answer === "number"
                            ? b.correct_answer
                            : 0;
                      if (selectedAnswers[`${lessonNumber}-${bIdx}-${b.id || 0}`] === expected) {
                        acc += 1;
                      }
                    }
                  }
                  return acc;
                }, 0);
                const correctPct = Math.round((correctCount / rKeys.length) * 100);
                readingProgressEl = (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
                      <span>
                        Պատասխանված՝ {ansCount} / {rKeys.length} ({pct}%)
                      </span>
                      {ansCount > 0 && (
                        <span className="text-emerald-600 dark:text-emerald-400">
                          Ճիշտ պատասխաններ՝ {correctCount} / {rKeys.length} ({correctPct}%)
                        </span>
                      )}
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full bg-primary transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              }
            }
            return (
              <div key={idx} className="space-y-2 pt-2">
                <h3 className="text-lg font-semibold">{block.text}</h3>
                {readingProgressEl}
              </div>
            );
          }
          if (block.type === "paragraph") {
            const paraOffset = charOffsets.get(idx);
            const findVocabEntry = (raw: string) => {
              const clean = raw.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, "");
              if (!clean) return null;
              const lower = clean.toLowerCase();
              const candidates = [
                lower,
                lower.replace(/ies$/, "y"),
                lower.replace(/es$/, ""),
                lower.replace(/s$/, ""),
                lower.replace(/ed$/, ""),
                lower.replace(/ing$/, ""),
              ];
              for (const cand of candidates) {
                if (vocabDict[cand]) {
                  return vocabDict[cand];
                }
              }
              return null;
            };

            const renderClickableText = (text: string) =>
              text.split(/(\s+)/).map((token, tIdx) => {
                if (!/[A-Za-z]/.test(token)) return token;
                const entry = findVocabEntry(token);
                if (!entry) return token;
                return (
                  <button
                    key={tIdx}
                    type="button"
                    onClick={() => setClickedWord(entry)}
                    className="cursor-pointer rounded px-0.5 underline decoration-primary/40 decoration-dotted underline-offset-4 transition-colors hover:bg-primary/15 hover:text-primary"
                  >
                    {token}
                  </button>
                );
              });

            if (paraOffset !== undefined && activeCharIndex >= 0) {
              const sentences = block.text.match(/[^.!?]+[.!?]*\s*/g) || [block.text];
              let sOffset = paraOffset;
              return (
                <p key={idx} className="leading-relaxed text-foreground/90">
                  {sentences.map((sent, sIdx) => {
                    const start = sOffset;
                    const end = sOffset + sent.length;
                    sOffset = end;
                    const isActive = activeCharIndex >= start && activeCharIndex < end;
                    return (
                      <span
                        key={sIdx}
                        className={
                          isActive
                            ? "rounded bg-amber-200/80 px-1 text-zinc-950 transition-colors dark:bg-amber-500/35 dark:text-zinc-50"
                            : "transition-colors"
                        }
                      >
                        {renderClickableText(sent)}
                      </span>
                    );
                  })}
                </p>
              );
            }
            if (track === "Reading" && !hasReachedExercises && isEnglishReadingPara(block.text)) {
              return (
                <p key={idx} className="leading-relaxed text-foreground/90">
                  {renderClickableText(block.text)}
                </p>
              );
            }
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
              hasMixedWriting &&
              block.type === "exercise" &&
              (block.exercise_type === "word_order" ||
                block.exercise_type === "fill_blanks" ||
                block.exercise_type === "translation")
            ) {
              if (mixedWritingRendered) return null;
              mixedWritingRendered = true;

              const groups = writingBlocks.map((wb) => ({
                kind: wb.type === "exercise" ? wb.exercise_type! : "",
                items: wb.type === "exercise" && wb.items ? wb.items : [],
              }));
              const maxLen = Math.max(...groups.map((g) => g.items.length));
              const interleaved: { kind: string; item: WordOrderItem }[] = [];
              for (let i = 0; i < maxLen; i++) {
                for (let g = 0; g < groups.length; g++) {
                  const gIdx = (g + i + lessonNumber) % groups.length;
                  if (i < groups[gIdx].items.length) {
                    interleaved.push({
                      kind: groups[gIdx].kind,
                      item: groups[gIdx].items[i],
                    });
                  }
                }
              }

              const totalItems = interleaved.length;
              const safeStep = Math.min(writingStep, Math.max(0, totalItems - 1));
              const entry = interleaved[safeStep];
              const num = safeStep + 1;
              const hasNextItem = safeStep < totalItems - 1;

              const progressPercent = totalItems > 0 ? Math.round((num / totalItems) * 100) : 0;
              const correctCount = Object.values(writingResults).filter(Boolean).length;
              const correctPercent = totalItems > 0 ? Math.round((correctCount / totalItems) * 100) : 0;
              const isLastAnswered = !hasNextItem && writingResults[safeStep] !== undefined;

              if (showWritingSummary) {
                return (
                  <div
                    key={`mixed-writing-summary-${idx}`}
                    className="space-y-4 rounded-lg border bg-muted/20 p-6 text-center"
                  >
                    <h3 className="text-xl font-bold">Արդյունքներ</h3>
                    <p className="text-lg font-semibold text-emerald-600 dark:text-emerald-400">
                      Ճիշտ պատասխաններ՝ {correctCount} / {totalItems} ({correctPercent}%)
                    </p>
                    <div className="flex justify-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setWritingResults({});
                          setSelectedAnswers({});
                          setWritingStep(0);
                          setShowWritingSummary(false);
                        }}
                        className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
                      >
                        Կրկին փորձել
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <div key={`mixed-writing-${idx}`} className="space-y-4 pt-2">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                      <span>
                        Առաջադրանք {num} / {totalItems}
                      </span>
                      <span>{progressPercent}%</span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full bg-primary transition-all duration-300"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-start">
                    <button
                      type="button"
                      disabled={safeStep === 0}
                      onClick={() => setWritingStep((s) => Math.max(0, s - 1))}
                      aria-label="Նախորդ հարց"
                      className="rounded-md border px-2.5 py-1 text-sm font-medium text-foreground hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      ←
                    </button>
                  </div>

                  {entry.kind === "word_order" ? (
                    <WordOrderExercise
                      key={`wo-${lessonNumber}-${safeStep}`}
                      startNumber={num}
                      items={[entry.item]}
                      onResult={(ok) => {
                        setWritingWarning(null);
                        setWritingResults((prev) => ({ ...prev, [safeStep]: ok }));
                      }}
                    />
                  ) : entry.kind === "translation" ? (
                    <TranslationExercise
                      key={`tr-${lessonNumber}-${safeStep}`}
                      startNumber={num}
                      items={[entry.item]}
                      onResult={(ok) => {
                        setWritingWarning(null);
                        setWritingResults((prev) => ({ ...prev, [safeStep]: ok }));
                      }}
                    />
                  ) : (
                    (() => {
                      const opts = entry.item.options || [];
                      const correctIdx = opts.findIndex(
                        (o) =>
                          o.trim().toLowerCase() ===
                          String(entry.item.answer || "").trim().toLowerCase()
                      );
                      const qKey = `${lessonNumber}-mixed-fill-${safeStep}`;
                      const chosen = selectedAnswers[qKey];
                      const isAnswered = chosen !== undefined;
                      return (
                        <div key={qKey} className="space-y-2 rounded-md border bg-muted/20 p-4">
                          <p className="font-medium">
                            {num}. {entry.item.question || ""}
                          </p>
                          <div className="grid gap-2 sm:grid-cols-2">
                            {opts.map((opt, oIdx) => {
                              const isSelected = chosen === oIdx;
                              const isCorrect = oIdx === (correctIdx >= 0 ? correctIdx : 0);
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
                                  onClick={() => {
                                    setWritingWarning(null);
                                    setSelectedAnswers((prev) => ({ ...prev, [qKey]: oIdx }));
                                    setWritingResults((prev) => ({
                                      ...prev,
                                      [safeStep]: oIdx === (correctIdx >= 0 ? correctIdx : 0),
                                    }));
                                  }}
                                  className={`rounded-md px-3 py-2 text-left text-sm transition-colors ${btnClass}`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()
                  )}

                  {writingWarning && (
                    <p className="text-right text-xs font-medium text-amber-600 dark:text-amber-400">
                      {writingWarning}
                    </p>
                  )}

                  <div className="flex justify-end">
                    {hasNextItem ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (writingResults[safeStep] === undefined) {
                            setWritingWarning(
                              entry.kind === "word_order" || entry.kind === "translation"
                                ? "Խնդրում ենք նախ պատասխանել և սեղմել «Ստուգել» կոճակը"
                                : "Խնդրում ենք նախ պատասխանել հարցին"
                            );
                            return;
                          }
                          setWritingWarning(null);
                          setWritingStep((s) => Math.min(totalItems - 1, s + 1));
                        }}
                        className="rounded-md bg-primary px-4 py-1.5 text-sm font-medium text-primary-foreground hover:opacity-90"
                      >
                        Հաջորդ հարց →
                      </button>
                    ) : isLastAnswered ? (
                      <button
                        type="button"
                        onClick={() => {
                          recordResult(lessonStorageId, correctPercent);
                          setShowWritingSummary(true);
                        }}
                        className="rounded-md bg-emerald-600 px-4 py-1.5 text-sm font-medium text-white hover:opacity-90"
                      >
                        Տեսնել արդյունքը
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            }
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
                                disabled={isAnswered}
                                onClick={() => {
                                  if (isAnswered) return;
                                  setSelectedAnswers((prev) => ({ ...prev, [qKey]: oIdx }));
                                }}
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
                  onResult={(ok) =>
                    setSelectedAnswers((prev) => ({
                      ...prev,
                      [`${lessonNumber}-${idx}-${block.id || 0}`]: ok ? 1 : 0,
                    }))
                  }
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
                                disabled={isAnswered}
                                onClick={() => {
                                  if (isAnswered) return;
                                  setSelectedAnswers((prev) => ({ ...prev, [qKey]: oIdx }));
                                }}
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
