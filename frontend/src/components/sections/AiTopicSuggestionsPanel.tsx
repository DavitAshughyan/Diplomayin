"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Sparkles, UserCog } from "lucide-react";

import { Link } from "@/i18n/navigation";
import type {
  SuggestionTrack,
  TopicSuggestionItem,
  TopicSuggestionsResponse,
} from "@/lib/auth-api";
import { useAuth } from "@/lib/auth-context";

const GUEST_PREVIEW_SUGGESTIONS: Record<SuggestionTrack, TopicSuggestionItem[]> = {
  writing: [
    {
      id: "guest-writing-1",
      interest: "Daily Life",
      level: "A2",
      title: "A Typical Day & Future Goals",
      prompt:
        "Write a 70–90 word paragraph describing your favorite part of the week and one skill you want to improve this year.",
    },
    {
      id: "guest-writing-2",
      interest: "Travel",
      level: "B1",
      title: "A Place Worth Visiting",
      prompt:
        "Write 120–150 words recommending a city or nature spot to a friend, giving two reasons why it stands out.",
    },
  ],
  speaking: [
    {
      id: "guest-speaking-1",
      interest: "Daily Life",
      level: "A2",
      title: "Role-Play: Meeting Someone New",
      prompt:
        "Introduce yourself in 45–60 seconds, sharing your hobbies and why you are learning English.",
    },
    {
      id: "guest-speaking-2",
      interest: "Technology",
      level: "B1",
      title: "Discussion: Helpful Apps & Tools",
      prompt:
        "Speak for 1–2 minutes about one digital tool you use every day and how it saves you time.",
    },
  ],
};

export function AiTopicSuggestionsPanel({ track }: { track: SuggestionTrack }) {
  const { user, preferences, isLoading, authFetch } = useAuth();
  const t = useTranslations("AiSuggestions");

  const [remoteData, setRemoteData] = useState<TopicSuggestionsResponse | null>(null);
  const [selectedPrompt, setSelectedPrompt] = useState<TopicSuggestionItem | null>(null);
  const [draft, setDraft] = useState("");

  const interestsSignature = preferences?.interests.join("|") ?? "";
  const targetLevel = preferences?.target_level ?? "";
  const displayName = preferences?.display_name ?? "";

  useEffect(() => {
    if (!user) return;

    let cancelled = false;
    (async () => {
      try {
        const res = await authFetch(
          `/api/v1/users/me/topic-suggestions?track=${encodeURIComponent(track)}`,
        );
        if (!res.ok || cancelled) return;
        const json = (await res.json()) as TopicSuggestionsResponse;
        if (!cancelled) {
          setRemoteData(json);
        }
      } catch {
        // Fallback smoothly if backend is unreachable
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authFetch, displayName, interestsSignature, targetLevel, track, user]);

  const activeSuggestions =
    user && remoteData ? remoteData.suggestions : GUEST_PREVIEW_SUGGESTIONS[track];
  const isPersonalized = Boolean(user && remoteData?.personalized);

  return (
    <section className="mx-auto w-full max-w-5xl px-4 pb-12 sm:px-6 lg:px-8">
      <div className="space-y-5 rounded-3xl border border-zinc-200 bg-white p-6 shadow-xs sm:p-8 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-300">
              <Sparkles className="size-3.5" aria-hidden="true" />
              <span>
                {isPersonalized ? t("personalizedBadge") : t("defaultBadge")}
                {user && remoteData ? ` • ${remoteData.effective_level}` : ""}
              </span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
              {track === "writing" ? t("writingHeading") : t("speakingHeading")}
            </h2>
          </div>

          {!isLoading && user ? (
            <Link
              href="/profile"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 hover:text-zinc-950 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
            >
              <UserCog className="size-3.5" aria-hidden="true" />
              <span>{t("customizeProfile")}</span>
            </Link>
          ) : null}
        </div>

        {!isLoading && !user ? (
          <p className="text-xs text-zinc-500 dark:text-zinc-400">{t("guestHint")}</p>
        ) : null}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {activeSuggestions.map((item) => {
            const isSelected = selectedPrompt?.id === item.id;
            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between gap-4 rounded-2xl border p-5 transition ${
                  isSelected
                    ? "border-zinc-950 bg-zinc-50 dark:border-zinc-200 dark:bg-zinc-800/60"
                    : "border-zinc-200 bg-zinc-50/50 dark:border-zinc-800 dark:bg-zinc-950/60"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="rounded-full bg-zinc-200/70 px-2.5 py-0.5 font-medium text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
                      {item.interest}
                    </span>
                    <span className="font-semibold text-zinc-500 dark:text-zinc-400">
                      {item.level}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {item.prompt}
                  </p>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPrompt(item);
                      setDraft("");
                    }}
                    className="inline-flex items-center rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-900 transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
                  >
                    {t("selectPrompt")}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {selectedPrompt ? (
          <div className="space-y-3 rounded-2xl border border-zinc-200 bg-zinc-50 p-5 dark:border-zinc-800 dark:bg-zinc-950">
            <div className="text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
              {t("activePromptLabel")}: {selectedPrompt.title} ({selectedPrompt.level})
            </div>
            <p className="text-sm text-zinc-800 dark:text-zinc-200">{selectedPrompt.prompt}</p>
            <textarea
              rows={4}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={t("draftPlaceholder")}
              className="w-full rounded-xl border border-zinc-300 bg-white p-3 text-sm text-zinc-950 outline-none transition focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}
