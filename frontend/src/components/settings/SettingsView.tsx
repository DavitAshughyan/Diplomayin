"use client";

import { useTranslations } from "next-intl";
import { CheckCircle2, Settings, Trash2 } from "lucide-react";

import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { Button } from "@/components/ui/button";
import { useGuestState } from "@/hooks/use-guest-state";
import { Link } from "@/i18n/navigation";
import { useAuth } from "@/lib/auth-context";
import { VALID_CEFR_LEVELS } from "@/lib/guest-storage";

export function SettingsView() {
  const { user, isLoading, lastMigrationResult } = useAuth();
  const { guestState, isHydrated, hasProgress, updatePlacementLevel, resetGuestState } =
    useGuestState();
  const tSettings = useTranslations("Settings");
  const tGuest = useTranslations("Guest");
  const tAuth = useTranslations("Auth");
  const tCommon = useTranslations("Common");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950">
          <Settings className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            {tSettings("title")}
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{tSettings("subtitle")}</p>
        </div>
      </div>

      {/* Interface Language */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
            {tSettings("languageTitle")}
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{tSettings("languageDesc")}</p>
        </div>
        <LanguageSwitcher />
      </section>

      {/* Guest Progress / Account Sync */}
      {isLoading ? (
        <section className="rounded-2xl border border-zinc-200 bg-white p-6 text-sm text-zinc-500 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
          {tAuth("restoringSession")}
        </section>
      ) : !user ? (
        <section className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
              {tGuest("badge")}
            </h2>
            <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
              {tGuest("placementLabel")}:{" "}
              <strong>
                {isHydrated && guestState.placement_level
                  ? guestState.placement_level
                  : tGuest("notSet")}
              </strong>
            </span>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
              {tGuest("placementLabel")}
            </p>
            <div className="flex flex-wrap gap-2" role="group" aria-label={tGuest("placementLabel")}>
              {VALID_CEFR_LEVELS.map((lvl) => {
                const selected = isHydrated && guestState.placement_level === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => updatePlacementLevel(selected ? null : lvl)}
                    aria-pressed={selected}
                    className={`rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition ${
                      selected
                        ? "border-zinc-950 bg-zinc-950 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
                        : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800"
                    }`}
                  >
                    {lvl}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center text-sm">
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950">
              <div className="text-lg font-bold text-zinc-950 dark:text-zinc-50">
                {isHydrated ? guestState.completed_lessons.length : 0}
              </div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400">{tGuest("lessons")}</div>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950">
              <div className="text-lg font-bold text-zinc-950 dark:text-zinc-50">
                {isHydrated ? guestState.test_scores.length : 0}
              </div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400">{tGuest("tests")}</div>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950">
              <div className="text-lg font-bold text-zinc-950 dark:text-zinc-50">
                {isHydrated ? guestState.bookmarked_words.length : 0}
              </div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400">{tGuest("words")}</div>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
            {tGuest("syncHint")}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-4 dark:border-zinc-800">
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/login"
                className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary/90"
              >
                {tCommon("signIn")}
              </Link>
              <Link
                href="/register"
                className="inline-flex h-9 items-center justify-center rounded-lg border border-zinc-300 bg-white px-4 text-sm font-medium text-zinc-900 transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                {tCommon("createAccount")}
              </Link>
            </div>

            {isHydrated && hasProgress ? (
              <Button variant="outline" size="sm" onClick={resetGuestState}>
                <Trash2 className="size-3.5" aria-hidden="true" />
                {tGuest("clearProgress")}
              </Button>
            ) : null}
          </div>
        </section>
      ) : (
        <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
                {tSettings("accountTitle")}
              </h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                {user.email} • {tAuth("role")}: {user.role}
              </p>
            </div>
            <Link
              href="/profile"
              className="inline-flex h-9 items-center justify-center rounded-lg bg-zinc-950 px-4 text-xs font-medium text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              {tSettings("openProfile")}
            </Link>
          </div>

          {lastMigrationResult ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{tGuest("migratedNotice")}</span>
            </div>
          ) : null}
        </section>
      )}
    </div>
  );
}
