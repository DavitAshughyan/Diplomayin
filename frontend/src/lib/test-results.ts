"use client";

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "lewa_test_results_v1";

export interface TestResultEntry {
  lastScore: number;
  bestScore: number;
}

export function useTestResults() {
  const [results, setResults] = useState<Record<string, TestResultEntry>>({});

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        setResults(JSON.parse(raw));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const recordResult = useCallback((testId: string, scorePercent: number) => {
    setResults((prev) => {
      const existing = prev[testId];
      const nextEntry: TestResultEntry = {
        lastScore: scorePercent,
        bestScore: existing ? Math.max(existing.bestScore, scorePercent) : scorePercent,
      };
      const next = { ...prev, [testId]: nextEntry };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  return { results, recordResult };
}
