export const GUEST_STORAGE_KEY = "lewa_guest_state_v1";
export const GUEST_STATE_CHANGE_EVENT = "lewa-guest-state-change";

export const VALID_CEFR_LEVELS = ["A0", "A1", "A2", "B1", "B2"] as const;
export type CefrLevel = (typeof VALID_CEFR_LEVELS)[number];

export interface GuestTestScore {
  test_id: string;
  score: number;
}

export interface GuestStateV1 {
  version: 1;
  placement_level: CefrLevel | null;
  card_order: string[];
  completed_lessons: string[];
  test_scores: GuestTestScore[];
  bookmarked_words: string[];
}

export function createDefaultGuestState(): GuestStateV1 {
  return {
    version: 1,
    placement_level: null,
    card_order: [],
    completed_lessons: [],
    test_scores: [],
    bookmarked_words: [],
  };
}

function isCefrLevel(value: unknown): value is CefrLevel {
  return (
    typeof value === "string" &&
    (VALID_CEFR_LEVELS as readonly string[]).includes(value)
  );
}

function dedupeStrings(items: unknown): string[] {
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of items) {
    if (typeof raw !== "string") continue;
    const trimmed = raw.trim();
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      out.push(trimmed);
    }
  }
  return out;
}

function sanitizeTestScores(items: unknown): GuestTestScore[] {
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  const out: GuestTestScore[] = [];
  for (const entry of items) {
    if (!entry || typeof entry !== "object") continue;
    const candidate = entry as { test_id?: unknown; score?: unknown };
    if (typeof candidate.test_id !== "string" || !candidate.test_id.trim()) continue;
    const numericScore = Number(candidate.score);
    if (!Number.isFinite(numericScore)) continue;
    const clampedScore = Math.min(100, Math.max(0, Math.round(numericScore * 100) / 100));
    const id = candidate.test_id.trim();
    const dedupeKey = `${id}:${clampedScore}`;
    if (!seen.has(dedupeKey)) {
      seen.add(dedupeKey);
      out.push({ test_id: id, score: clampedScore });
    }
  }
  return out;
}

export function normalizeGuestState(raw: unknown): GuestStateV1 {
  if (!raw || typeof raw !== "object") {
    return createDefaultGuestState();
  }
  const obj = raw as Record<string, unknown>;
  return {
    version: 1,
    placement_level: isCefrLevel(obj.placement_level) ? obj.placement_level : null,
    card_order: dedupeStrings(obj.card_order),
    completed_lessons: dedupeStrings(obj.completed_lessons),
    test_scores: sanitizeTestScores(obj.test_scores),
    bookmarked_words: dedupeStrings(obj.bookmarked_words),
  };
}

export function getGuestState(): GuestStateV1 {
  if (typeof window === "undefined") {
    return createDefaultGuestState();
  }
  try {
    const raw = window.localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return createDefaultGuestState();
    return normalizeGuestState(JSON.parse(raw));
  } catch {
    return createDefaultGuestState();
  }
}

function notifyGuestStateChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(GUEST_STATE_CHANGE_EVENT));
  }
}

export function saveGuestState(next: GuestStateV1): GuestStateV1 {
  const normalized = normalizeGuestState(next);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(normalized));
      notifyGuestStateChanged();
    } catch {
      // Ignore quota / storage errors in restricted browsing modes
    }
  }
  return normalized;
}

export function clearGuestState(): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(GUEST_STORAGE_KEY);
      notifyGuestStateChanged();
    } catch {
      // Ignore storage access errors
    }
  }
}

export function hasGuestProgress(state: GuestStateV1 = getGuestState()): boolean {
  return Boolean(
    state.placement_level !== null ||
      state.card_order.length > 0 ||
      state.completed_lessons.length > 0 ||
      state.test_scores.length > 0 ||
      state.bookmarked_words.length > 0,
  );
}

export function setGuestPlacementLevel(level: CefrLevel | null): GuestStateV1 {
  const current = getGuestState();
  return saveGuestState({ ...current, placement_level: level });
}

export function setGuestCardOrder(cardOrder: string[]): GuestStateV1 {
  const current = getGuestState();
  return saveGuestState({ ...current, card_order: cardOrder });
}

export function toggleGuestLessonCompleted(lessonId: string): GuestStateV1 {
  const current = getGuestState();
  const id = lessonId.trim();
  if (!id) return current;
  const exists = current.completed_lessons.includes(id);
  const completed_lessons = exists
    ? current.completed_lessons.filter((item) => item !== id)
    : [...current.completed_lessons, id];
  return saveGuestState({ ...current, completed_lessons });
}

export function markGuestLessonCompleted(lessonId: string): GuestStateV1 {
  const current = getGuestState();
  const id = lessonId.trim();
  if (!id || current.completed_lessons.includes(id)) return current;
  return saveGuestState({
    ...current,
    completed_lessons: [...current.completed_lessons, id],
  });
}

export function recordGuestTestScore(testId: string, score: number): GuestStateV1 {
  const current = getGuestState();
  const id = testId.trim();
  if (!id) return current;
  return saveGuestState({
    ...current,
    test_scores: [...current.test_scores, { test_id: id, score }],
  });
}

export function toggleGuestBookmarkedWord(wordId: string): GuestStateV1 {
  const current = getGuestState();
  const id = wordId.trim();
  if (!id) return current;
  const exists = current.bookmarked_words.includes(id);
  const bookmarked_words = exists
    ? current.bookmarked_words.filter((item) => item !== id)
    : [...current.bookmarked_words, id];
  return saveGuestState({ ...current, bookmarked_words });
}
