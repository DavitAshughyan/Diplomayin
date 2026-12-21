"use client";

import { useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CheckCircle2, Loader2, Mic, PenLine, Plus, UserCog, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import type { InterfaceLang, UserPreferences } from "@/lib/auth-api";
import { ApiError, useAuth } from "@/lib/auth-context";
import { type CefrLevel, VALID_CEFR_LEVELS } from "@/lib/guest-storage";

const PRESET_TOPICS = [
  "Technology",
  "Travel",
  "Business",
  "Music",
  "Movies",
  "Sports",
  "Food",
  "Science",
  "Education",
  "Health",
] as const;

const LANGUAGE_OPTIONS: { code: InterfaceLang; label: string }[] = [
  { code: "hy", label: "Հայերեն (ՀԱՅ)" },
  { code: "ru", label: "Русский (РУС)" },
  { code: "en", label: "English (ENG)" },
];

function ProfilePreferencesForm({ initialPrefs }: { initialPrefs: UserPreferences }) {
  const { updatePreferences } = useAuth();
  const activeLocale = useLocale() as InterfaceLang;
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("Profile");

  const [displayName, setDisplayName] = useState(initialPrefs.display_name ?? "");
  const [interfaceLang, setInterfaceLang] = useState<InterfaceLang>(initialPrefs.interface_lang);
  const [currentLevel, setCurrentLevel] = useState<CefrLevel>(initialPrefs.current_level);
  const [targetLevel, setTargetLevel] = useState<CefrLevel>(initialPrefs.target_level);
  const [interests, setInterests] = useState<string[]>(initialPrefs.interests);
  const [customTopic, setCustomTopic] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function hasTopic(topic: string) {
    return interests.some((item) => item.toLowerCase() === topic.toLowerCase());
  }

  function toggleTopic(topic: string) {
    setSavedSuccess(false);
    if (hasTopic(topic)) {
      setInterests((prev) => prev.filter((item) => item.toLowerCase() !== topic.toLowerCase()));
    } else {
      setInterests((prev) => [...prev, topic]);
    }
  }

  function handleAddCustomTopic() {
    const trimmed = customTopic.trim();
    if (!trimmed) return;
    setSavedSuccess(false);
    if (!hasTopic(trimmed)) {
      setInterests((prev) => [...prev, trimmed.slice(0, 60)]);
    }
    setCustomTopic("");
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setSavedSuccess(false);
    setError(null);

    try {
      const updated = await updatePreferences({
        display_name: displayName.trim() || null,
        interface_lang: interfaceLang,
        current_level: currentLevel,
        target_level: targetLevel,
        interests,
      });
      setSavedSuccess(true);
      if (updated.interface_lang !== activeLocale) {
        router.replace(pathname, { locale: updated.interface_lang });
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Failed to save preferences.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs sm:p-8 dark:border-zinc-800 dark:bg-zinc-900"
    >
      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-300"
        >
          {error}
        </div>
      ) : null}

      {savedSuccess ? (
        <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
            <span>{t("savedSuccess")}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/writing"
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-900 transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-zinc-900 dark:text-emerald-200 dark:hover:bg-zinc-800"
            >
              <PenLine className="size-3.5" aria-hidden="true" />
              <span>{t("tryWriting")}</span>
            </Link>
            <Link
              href="/speaking"
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-900 transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-zinc-900 dark:text-emerald-200 dark:hover:bg-zinc-800"
            >
              <Mic className="size-3.5" aria-hidden="true" />
              <span>{t("trySpeaking")}</span>
            </Link>
          </div>
        </div>
      ) : null}

      {/* Display Name & Email */}
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="profile-display-name"
            className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
          >
            {t("displayNameLabel")}
          </label>
          <input
            id="profile-display-name"
            type="text"
            maxLength={100}
            value={displayName}
            onChange={(e) => {
              setSavedSuccess(false);
              setDisplayName(e.target.value);
            }}
            placeholder={t("displayNamePlaceholder")}
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 outline-none transition focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:focus:border-zinc-400"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="profile-interface-lang"
            className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
          >
            {t("interfaceLangLabel")}
          </label>
          <select
            id="profile-interface-lang"
            value={interfaceLang}
            onChange={(e) => {
              setSavedSuccess(false);
              setInterfaceLang(e.target.value as InterfaceLang);
            }}
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 outline-none transition focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:focus:border-zinc-400"
          >
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Current Level & Target Level */}
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <span className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
            {t("currentLevelLabel")}
          </span>
          <div className="flex flex-wrap gap-2" role="group" aria-label={t("currentLevelLabel")}>
            {VALID_CEFR_LEVELS.map((lvl) => {
              const selected = currentLevel === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setSavedSuccess(false);
                    setCurrentLevel(lvl);
                  }}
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

        <div className="space-y-2">
          <span className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
            {t("targetLevelLabel")}
          </span>
          <div className="flex flex-wrap gap-2" role="group" aria-label={t("targetLevelLabel")}>
            {VALID_CEFR_LEVELS.map((lvl) => {
              const selected = targetLevel === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setSavedSuccess(false);
                    setTargetLevel(lvl);
                  }}
                  className={`rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition ${
                    selected
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  }`}
                >
                  {lvl}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Preferred Topics & Interests */}
      <div className="space-y-3">
        <div>
          <span className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
            {t("interestsLabel")}
          </span>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">{t("interestsHint")}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {PRESET_TOPICS.map((topic) => {
            const active = hasTopic(topic);
            return (
              <button
                key={topic}
                type="button"
                aria-pressed={active}
                onClick={() => toggleTopic(topic)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  active
                    ? "border-zinc-950 bg-zinc-950 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
                    : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800"
                }`}
              >
                {topic}
              </button>
            );
          })}
        </div>

        {/* Custom topics added beyond presets */}
        {interests.some(
          (item) => !PRESET_TOPICS.some((preset) => preset.toLowerCase() === item.toLowerCase()),
        ) ? (
          <div className="flex flex-wrap gap-2 pt-1">
            {interests
              .filter(
                (item) =>
                  !PRESET_TOPICS.some((preset) => preset.toLowerCase() === item.toLowerCase()),
              )
              .map((custom) => (
                <span
                  key={custom}
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-600/40 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200"
                >
                  <span>{custom}</span>
                  <button
                    type="button"
                    onClick={() => toggleTopic(custom)}
                    aria-label={`Remove ${custom}`}
                    className="rounded-full p-0.5 hover:bg-emerald-200/60 dark:hover:bg-emerald-800/60"
                  >
                    <X className="size-3" aria-hidden="true" />
                  </button>
                </span>
              ))}
          </div>
        ) : null}

        <div className="flex gap-2 pt-1">
          <input
            type="text"
            maxLength={60}
            value={customTopic}
            onChange={(e) => setCustomTopic(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddCustomTopic();
              }
            }}
            placeholder={t("customInterestPlaceholder")}
            className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm text-zinc-950 outline-none transition focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:focus:border-zinc-400"
          />
          <Button type="button" variant="outline" onClick={handleAddCustomTopic}>
            <Plus className="size-4" aria-hidden="true" />
            {t("addTopic")}
          </Button>
        </div>
      </div>

      <div className="flex items-center justify-end border-t border-zinc-200 pt-5 dark:border-zinc-800">
        <Button type="submit" size="lg" disabled={saving}>
          {saving ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              {t("saving")}
            </>
          ) : (
            t("saveButton")
          )}
        </Button>
      </div>
    </form>
  );
}

export function ProfilePreferencesView() {
  const { user, preferences, isLoading } = useAuth();
  const t = useTranslations("Profile");
  const tCommon = useTranslations("Common");
  const tAuth = useTranslations("Auth");

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950">
          <UserCog className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            {t("title")}
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{t("subtitle")}</p>
        </div>
      </div>

      {isLoading || (user && !preferences) ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-sm text-zinc-500 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
          {tAuth("restoringSession")}
        </div>
      ) : !user || !preferences ? (
        <div className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-8 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{t("signInRequired")}</p>
          <div className="flex flex-wrap gap-3">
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
        </div>
      ) : (
        <ProfilePreferencesForm
          key={`${preferences.user_id}-${preferences.display_name ?? ""}-${preferences.interface_lang}-${preferences.current_level}-${preferences.target_level}-${preferences.interests.join("|")}`}
          initialPrefs={preferences}
        />
      )}
    </div>
  );
}
