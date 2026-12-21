"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useGuestState } from "@/hooks/use-guest-state";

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
  | { type: "faq"; title?: string; items: { question: string; answer: string }[] };

interface GrammarLesson {
  id?: string;
  number: number;
  level: string;
  track: string;
  title: string;
  blocks: LessonBlock[];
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
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setError(null);
    setCurrentIndex(0);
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

  const lesson = data.grammar[currentIndex];
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < data.grammar.length - 1;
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
            onClick={() => setCurrentIndex((i) => Math.min(data.grammar.length - 1, i + 1))}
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
        {lesson.blocks.map((block, idx) => {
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

      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          disabled={!hasPrev}
          onClick={() => {
            setCurrentIndex((i) => Math.max(0, i - 1));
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
            setCurrentIndex((i) => Math.min(data.grammar.length - 1, i + 1));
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
