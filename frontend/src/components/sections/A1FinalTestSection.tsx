"use client";

import { useEffect, useState } from "react";
import { useGuestState } from "@/hooks/use-guest-state";
import { useTestResults } from "@/lib/test-results";

interface FinalTestQuestion {
  id?: number | string;
  difficulty?: string;
  topic?: string;
  question: string;
  audio_url?: string;
  options: string[];
  correct_answer: number;
  explanation?: string;
}

interface FinalTestResponse {
  level: string;
  title: string;
  total_questions: number;
  questions: FinalTestQuestion[];
}

export function A1FinalTestSection() {
  const { guestState, isHydrated, toggleLessonCompleted } = useGuestState();
  const { results, recordResult } = useTestResults();

  const [activeLevel, setActiveLevel] = useState<"A0" | "A1" | null>(null);
  const [data, setData] = useState<FinalTestResponse | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loadTest = (lvl: "A0" | "A1") => {
    setActiveLevel(lvl);
    setLoading(true);
    setError(null);
    setSelectedAnswers({});
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
    const endpoint = lvl === "A0" ? `${apiUrl}/a0/final-test` : `${apiUrl}/a1/final-test`;
    fetch(endpoint)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json: FinalTestResponse) => setData(json))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  };

  if (activeLevel === null) {
    const exams: { level: "A0" | "A1"; id: string; title: string; desc: string }[] = [
      {
        level: "A0",
        id: "a0-grammar-final-test",
        title: "A0 Քերականության ամփոփիչ թեստ",
        desc: "Ամփոփիչ թեստ A0 մակարդակի դասերի համար",
      },
      {
        level: "A1",
        id: "a1-grammar-final-test",
        title: "A1 Քերականության ամփոփիչ թեստ",
        desc: "30 պատահական հարց (10 հեշտ, 10 միջին, 10 դժվար)",
      },
    ];

    return (
      <section className="mx-auto w-full max-w-5xl space-y-6 px-4 pb-14 sm:px-6 lg:px-8">
        <div className="border-b pb-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Հասանելի թեստեր
          </span>
          <h2 className="text-2xl font-bold tracking-tight">Թեստեր և քննություններ</h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {exams.map((ex) => {
            const done = isHydrated && guestState.completed_lessons.includes(ex.id);
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => loadTest(ex.level)}
                className={`flex flex-col items-start justify-between gap-3 rounded-lg border p-5 text-left shadow-sm transition-colors ${
                  done
                    ? "border-emerald-500/50 bg-emerald-500/10 hover:bg-emerald-500/15"
                    : "bg-card hover:border-primary/50 hover:bg-accent/50"
                }`}
              >
                <div className="space-y-1">
                  <span className="rounded bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                    {ex.level} Մակարդակ
                  </span>
                  <h3 className="pt-1 text-lg font-semibold">{ex.title}</h3>
                  <p className="text-sm text-muted-foreground">{ex.desc}</p>
                  {results[ex.id] && (
                    <p className="pt-1 text-xs font-medium text-muted-foreground">
                      Վերջին արդյունք՝ {results[ex.id].lastScore}% • Լավագույն արդյունք՝{" "}
                      {results[ex.id].bestScore}%
                    </p>
                  )}
                </div>
                <span
                  className={`text-xs font-medium ${
                    done ? "text-emerald-700 dark:text-emerald-300" : "text-primary"
                  }`}
                >
                  {done ? "Ավարտված է ✓" : "Սկսել թեստը →"}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  const finalTestId = `${activeLevel.toLowerCase()}-grammar-final-test`;
  const isCompleted = isHydrated && guestState.completed_lessons.includes(finalTestId);

  if (loading) {
    return (
      <section className="mx-auto w-full max-w-5xl px-4 pb-12 sm:px-6 lg:px-8">
        <p className="text-muted-foreground">Բեռնվում է A1 ամփոփիչ թեստը...</p>
      </section>
    );
  }

  if (error || !data || data.questions.length === 0) {
    return (
      <section className="mx-auto w-full max-w-5xl px-4 pb-12 sm:px-6 lg:px-8">
        <p className="text-red-600">Չհաջողվեց բեռնել թեստը՝ {error || "Հարցեր չկան"}</p>
      </section>
    );
  }

  const totalQ = data.questions.length;
  const answeredQ = Object.keys(selectedAnswers).length;
  const correctQ = data.questions.filter(
    (q, idx) => selectedAnswers[idx] === q.correct_answer
  ).length;
  const progressPercent = totalQ > 0 ? Math.round((answeredQ / totalQ) * 100) : 0;
  const correctPercent = totalQ > 0 ? Math.round((correctQ / totalQ) * 100) : 0;

  return (
    <section className="mx-auto w-full max-w-5xl space-y-6 px-4 pb-14 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {activeLevel} Մակարդակ •{" "}
            {activeLevel === "A0"
              ? `${totalQ} Հարց (10 հեշտ, 7 միջին, 3 դժվար)`
              : `${totalQ} Հարց (10 հեշտ, 10 միջին, 10 դժվար)`}
          </span>
          <h2 className="text-2xl font-bold tracking-tight">{data.title}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => toggleLessonCompleted(finalTestId)}
            className={`rounded-md border px-3 py-1.5 text-sm font-medium transition-colors ${
              isCompleted
                ? "border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700"
                : "hover:bg-accent"
            }`}
          >
            {isCompleted ? "Ավարտված է ✓" : "Նշել ավարտված"}
          </button>
          <button
            type="button"
            onClick={() => setActiveLevel(null)}
            className="rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-accent"
          >
            ← Բոլոր թեստերը
          </button>
          <button
            type="button"
            onClick={() => loadTest(activeLevel)}
            className="rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-accent"
          >
            Նոր թեստ (խառնել)
          </button>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
          <span>
            Պատասխանված՝ {answeredQ} / {totalQ}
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

      <div className="space-y-4">
        {data.questions.map((q, qIdx) => {
          const chosen = selectedAnswers[qIdx];
          const isAnswered = chosen !== undefined;
          return (
            <div key={qIdx} className="space-y-2 rounded-md border bg-muted/20 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">
                  {qIdx + 1}. {q.question}
                </p>
                {q.difficulty && (
                  <span className="rounded bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                    {q.difficulty}
                  </span>
                )}
              </div>
              {isAnswered && q.audio_url && (
                <audio controls src={q.audio_url} className="h-9 max-w-full" />
              )}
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
                      onClick={() => {
                        const nextAns = { ...selectedAnswers, [qIdx]: oIdx };
                        setSelectedAnswers(nextAns);
                        if (Object.keys(nextAns).length === totalQ) {
                          const cCount = data.questions.filter(
                            (qq, i) => nextAns[i] === qq.correct_answer
                          ).length;
                          recordResult(finalTestId, Math.round((cCount / totalQ) * 100));
                        }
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

      {answeredQ > 0 && (
        <div className="border-t pt-4 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
          Ճիշտ պատասխաններ՝ {correctQ} / {totalQ} ({correctPercent}%)
        </div>
      )}
    </section>
  );
}
