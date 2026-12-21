"use client";

import { useMemo, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";

import { useGuestState } from "@/hooks/use-guest-state";
import { useAuth } from "@/lib/auth-context";

export interface OrderedCardEntry {
  slug: string;
  node: ReactNode;
}

export function OrderedSectionCards({ items }: { items: OrderedCardEntry[] }) {
  const { user, lastMigrationResult } = useAuth();
  const { guestState, isHydrated, updateCardOrder } = useGuestState();
  const tGuest = useTranslations("Guest");

  const defaultSlugs = useMemo(() => items.map((item) => item.slug), [items]);

  const activeOrder = useMemo(() => {
    if (!isHydrated) return defaultSlugs;

    const savedOrder = user
      ? (lastMigrationResult?.card_layout_order ?? [])
      : guestState.card_order;

    if (!savedOrder || savedOrder.length === 0) {
      return defaultSlugs;
    }

    const validSet = new Set(defaultSlugs);
    const prioritized = savedOrder.filter((slug) => validSet.has(slug));
    const remaining = defaultSlugs.filter((slug) => !prioritized.includes(slug));
    return [...prioritized, ...remaining];
  }, [defaultSlugs, guestState.card_order, isHydrated, lastMigrationResult, user]);

  const orderedItems = useMemo(() => {
    const map = new Map(items.map((entry) => [entry.slug, entry]));
    return activeOrder
      .map((slug) => map.get(slug))
      .filter((entry): entry is OrderedCardEntry => Boolean(entry));
  }, [activeOrder, items]);

  const canReorderAsGuest = isHydrated && !user;
  const hasCustomGuestOrder = canReorderAsGuest && guestState.card_order.length > 0;

  function moveCard(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= activeOrder.length) return;
    const next = [...activeOrder];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    updateCardOrder(next);
  }

  return (
    <div className="space-y-3">
      {hasCustomGuestOrder ? (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => updateCardOrder([])}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <RotateCcw className="size-3" aria-hidden="true" />
            <span>{tGuest("resetOrder")}</span>
          </button>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {orderedItems.map((entry, idx) => (
          <div key={entry.slug} className="relative flex flex-col">
            <div className="flex flex-1 flex-col [&>*]:flex-1">{entry.node}</div>

            {canReorderAsGuest ? (
              <div className="absolute top-3 right-3 z-10 flex items-center gap-1 opacity-75 transition hover:opacity-100">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveCard(idx, -1)}
                  aria-label={tGuest("moveEarlier")}
                  title={tGuest("moveEarlier")}
                  className="inline-flex size-6 items-center justify-center rounded-md border border-zinc-200 bg-white/95 text-zinc-600 shadow-2xs transition hover:bg-zinc-100 hover:text-zinc-950 disabled:pointer-events-none disabled:opacity-35 dark:border-zinc-700 dark:bg-zinc-900/95 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  <ArrowLeft className="size-3" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={idx === orderedItems.length - 1}
                  onClick={() => moveCard(idx, 1)}
                  aria-label={tGuest("moveLater")}
                  title={tGuest("moveLater")}
                  className="inline-flex size-6 items-center justify-center rounded-md border border-zinc-200 bg-white/95 text-zinc-600 shadow-2xs transition hover:bg-zinc-100 hover:text-zinc-950 disabled:pointer-events-none disabled:opacity-35 dark:border-zinc-700 dark:bg-zinc-900/95 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  <ArrowRight className="size-3" aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
