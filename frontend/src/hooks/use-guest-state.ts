"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  type CefrLevel,
  clearGuestState,
  createDefaultGuestState,
  GUEST_STATE_CHANGE_EVENT,
  GUEST_STORAGE_KEY,
  type GuestStateV1,
  hasGuestProgress,
  markGuestLessonCompleted,
  normalizeGuestState,
  recordGuestTestScore,
  setGuestCardOrder,
  setGuestPlacementLevel,
  toggleGuestBookmarkedWord,
  toggleGuestLessonCompleted,
} from "@/lib/guest-storage";

const SERVER_SNAPSHOT: GuestStateV1 = Object.freeze(createDefaultGuestState());

let cachedRawValue: string | null = null;
let cachedParsedState: GuestStateV1 = SERVER_SNAPSHOT;

function getClientGuestSnapshot(): GuestStateV1 {
  if (typeof window === "undefined") {
    return SERVER_SNAPSHOT;
  }
  try {
    const raw = window.localStorage.getItem(GUEST_STORAGE_KEY);
    if (raw === cachedRawValue) {
      return cachedParsedState;
    }
    cachedRawValue = raw;
    cachedParsedState = raw
      ? normalizeGuestState(JSON.parse(raw))
      : SERVER_SNAPSHOT;
    return cachedParsedState;
  } catch {
    return SERVER_SNAPSHOT;
  }
}

function getServerGuestSnapshot(): GuestStateV1 {
  return SERVER_SNAPSHOT;
}

function subscribeGuestState(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === GUEST_STORAGE_KEY) {
      onStoreChange();
    }
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(GUEST_STATE_CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(GUEST_STATE_CHANGE_EVENT, onStoreChange);
  };
}

function subscribeNoop(): () => void {
  return () => {};
}

export function useGuestState() {
  const guestState = useSyncExternalStore(
    subscribeGuestState,
    getClientGuestSnapshot,
    getServerGuestSnapshot,
  );

  const isHydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );

  const updatePlacementLevel = useCallback((level: CefrLevel | null) => {
    setGuestPlacementLevel(level);
  }, []);

  const updateCardOrder = useCallback((order: string[]) => {
    setGuestCardOrder(order);
  }, []);

  const markLessonCompleted = useCallback((lessonId: string) => {
    markGuestLessonCompleted(lessonId);
  }, []);

  const toggleLessonCompleted = useCallback((lessonId: string) => {
    toggleGuestLessonCompleted(lessonId);
  }, []);

  const addTestScore = useCallback((testId: string, score: number) => {
    recordGuestTestScore(testId, score);
  }, []);

  const toggleBookmark = useCallback((wordId: string) => {
    toggleGuestBookmarkedWord(wordId);
  }, []);

  const resetGuestState = useCallback(() => {
    clearGuestState();
  }, []);

  return {
    guestState,
    isHydrated,
    hasProgress: hasGuestProgress(guestState),
    updatePlacementLevel,
    updateCardOrder,
    markLessonCompleted,
    toggleLessonCompleted,
    addTestScore,
    toggleBookmark,
    resetGuestState,
  };
}
