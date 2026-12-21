"use client";

import { useId, useMemo, type CSSProperties, type ReactNode } from "react";
import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useTranslations } from "next-intl";
import { GripVertical, RotateCcw } from "lucide-react";

import { useGuestState } from "@/hooks/use-guest-state";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

export interface OrderedCardEntry {
  slug: string;
  title: string;
  node: ReactNode;
}

function SortableCardItem({
  entry,
  dragLabel,
  enabled,
}: {
  entry: OrderedCardEntry;
  dragLabel: string;
  enabled: boolean;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: entry.slug,
    disabled: !enabled,
  });

  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "relative flex flex-col rounded-2xl",
        isDragging && "z-20 opacity-90 shadow-xl ring-2 ring-zinc-900 dark:ring-zinc-200",
      )}
    >
      <div className="flex flex-1 flex-col [&>*]:flex-1">{entry.node}</div>

      {enabled ? (
        <button
          ref={setActivatorNodeRef}
          type="button"
          aria-label={dragLabel}
          title={dragLabel}
          {...attributes}
          {...listeners}
          className="absolute top-3 right-3 z-10 inline-flex size-7 cursor-grab touch-none items-center justify-center rounded-lg border border-zinc-200 bg-white/95 text-zinc-500 shadow-2xs transition hover:border-zinc-400 hover:bg-zinc-100 hover:text-zinc-950 focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:outline-none active:cursor-grabbing dark:border-zinc-700 dark:bg-zinc-900/95 dark:text-zinc-400 dark:hover:border-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 dark:focus-visible:ring-zinc-200"
        >
          <GripVertical className="size-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

export function OrderedSectionCards({
  items,
  columns = 3,
}: {
  items: OrderedCardEntry[];
  columns?: 2 | 3;
}) {
  const dndContextId = useId();
  const { user, preferences, lastMigrationResult, updatePreferences } = useAuth();
  const { guestState, isHydrated, updateCardOrder } = useGuestState();
  const tGuest = useTranslations("Guest");

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 180, tolerance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const defaultSlugs = useMemo(() => items.map((item) => item.slug), [items]);
  const groupSlugSet = useMemo(() => new Set(defaultSlugs), [defaultSlugs]);

  const fullSavedOrder = useMemo(() => {
    if (!isHydrated) return [];
    return user
      ? (preferences?.card_layout_order ?? lastMigrationResult?.card_layout_order ?? [])
      : guestState.card_order;
  }, [guestState.card_order, isHydrated, lastMigrationResult, preferences, user]);

  const activeOrder = useMemo(() => {
    if (!isHydrated || fullSavedOrder.length === 0) {
      return defaultSlugs;
    }
    const prioritized = fullSavedOrder.filter((slug) => groupSlugSet.has(slug));
    if (prioritized.length === 0) {
      return defaultSlugs;
    }
    const remaining = defaultSlugs.filter((slug) => !prioritized.includes(slug));
    return [...prioritized, ...remaining];
  }, [defaultSlugs, fullSavedOrder, groupSlugSet, isHydrated]);

  const orderedItems = useMemo(() => {
    const map = new Map(items.map((entry) => [entry.slug, entry]));
    return activeOrder
      .map((slug) => map.get(slug))
      .filter((entry): entry is OrderedCardEntry => Boolean(entry));
  }, [activeOrder, items]);

  const hasCustomGroupOrder = useMemo(() => {
    if (!isHydrated) return false;
    return activeOrder.some((slug, idx) => slug !== defaultSlugs[idx]);
  }, [activeOrder, defaultSlugs, isHydrated]);

  function persistGroupOrder(nextGroupOrder: string[] | null) {
    const otherSlugs = fullSavedOrder.filter((slug) => !groupSlugSet.has(slug));
    const mergedOrder = nextGroupOrder ? [...nextGroupOrder, ...otherSlugs] : otherSlugs;

    if (user) {
      void updatePreferences({ card_layout_order: mergedOrder });
    } else {
      updateCardOrder(mergedOrder);
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = activeOrder.indexOf(String(active.id));
    const newIndex = activeOrder.indexOf(String(over.id));
    if (oldIndex === -1 || newIndex === -1) return;

    const nextGroupOrder = arrayMove(activeOrder, oldIndex, newIndex);
    persistGroupOrder(nextGroupOrder);
  }

  const gridClass =
    columns === 2
      ? "grid grid-cols-1 gap-5 md:grid-cols-2"
      : "grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3";

  return (
    <div className="space-y-3">
      {hasCustomGroupOrder ? (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => persistGroupOrder(null)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-950 focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 dark:focus-visible:ring-zinc-200"
          >
            <RotateCcw className="size-3" aria-hidden="true" />
            <span>{tGuest("resetOrder")}</span>
          </button>
        </div>
      ) : null}

      <DndContext
        id={dndContextId}
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
        accessibility={{
          screenReaderInstructions: {
            draggable: tGuest("dndInstructions"),
          },
        }}
      >
        <SortableContext items={activeOrder} strategy={rectSortingStrategy}>
          <div className={gridClass}>
            {orderedItems.map((entry) => (
              <SortableCardItem
                key={entry.slug}
                entry={entry}
                dragLabel={tGuest("dragHandle", { title: entry.title })}
                enabled={isHydrated}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}
