import { AuthStatusPanel } from "@/components/auth/AuthStatusPanel";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-zinc-50 px-4 py-16 font-sans dark:bg-zinc-950">
      <main className="w-full max-w-2xl space-y-8 rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="space-y-2">
          <p className="text-xs font-medium tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
            Learn English with AI
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            Authentication &amp; Session Workspace
          </h1>
          <p className="text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            Short-lived JWT access tokens are kept in memory while refresh tokens are managed
            via HttpOnly cookies.
          </p>
        </div>

        <AuthStatusPanel />
      </main>
    </div>
  );
}
