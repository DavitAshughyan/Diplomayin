"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { LogOut, RefreshCw, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { useAuth } from "@/lib/auth-context";

export function AuthStatusPanel() {
  const { user, isLoading, logout, refreshSession, authFetch } = useAuth();
  const tAuth = useTranslations("Auth");
  const tCommon = useTranslations("Common");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleRefresh() {
    setBusy(true);
    setStatusMessage(null);
    const session = await refreshSession();
    setStatusMessage(session ? tAuth("refreshSuccess") : tAuth("refreshFailed"));
    setBusy(false);
  }

  async function handleVerifyProtected() {
    setBusy(true);
    setStatusMessage(null);
    const res = await authFetch("/api/v1/auth/me");
    if (res.ok) {
      const data = (await res.json()) as { email: string; role: string };
      setStatusMessage(`/auth/me OK: ${data.email} (${data.role})`);
    } else {
      setStatusMessage(`/auth/me -> ${res.status}`);
    }
    setBusy(false);
  }

  async function handleLogout() {
    setBusy(true);
    setStatusMessage(null);
    await logout();
    setBusy(false);
  }

  if (isLoading) {
    return (
      <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-6 text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
        {tAuth("restoringSession")}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="space-y-4 rounded-xl border border-zinc-200 bg-zinc-50 p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">
            {tAuth("notSignedIn")}
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{tAuth("notSignedInDesc")}</p>
        </div>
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
    );
  }

  return (
    <div className="space-y-4 rounded-xl border border-zinc-200 bg-zinc-50 p-6 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="space-y-1">
        <p className="text-xs font-medium tracking-wide text-emerald-600 uppercase dark:text-emerald-400">
          {tAuth("authenticatedSession")}
        </p>
        <h2 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">{user.email}</h2>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {tAuth("role")}: {user.role}
        </p>
      </div>

      {statusMessage ? (
        <p className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
          {statusMessage}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={handleVerifyProtected} disabled={busy}>
          <ShieldCheck className="size-3.5" aria-hidden="true" />
          {tAuth("testMe")}
        </Button>
        <Button variant="outline" size="sm" onClick={handleRefresh} disabled={busy}>
          <RefreshCw className="size-3.5" aria-hidden="true" />
          {tAuth("refreshToken")}
        </Button>
        <Button variant="destructive" size="sm" onClick={handleLogout} disabled={busy}>
          <LogOut className="size-3.5" aria-hidden="true" />
          {tCommon("signOut")}
        </Button>
      </div>
    </div>
  );
}
