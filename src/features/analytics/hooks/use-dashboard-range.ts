"use client";

import { useCallback, useState } from "react";
import { isAnalyticsRange, type AnalyticsRange } from "../types";

const STORAGE_KEY = "cafton.dashboard.range";
const DEFAULT_RANGE: AnalyticsRange = "30d";

/** The dashboard's date range, remembered on this device. A convenience only:
 * storage can be missing or blocked, and then it's just the default. */
export function useDashboardRange() {
  const [range, setRangeState] = useState<AnalyticsRange>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return isAnalyticsRange(saved) ? saved : DEFAULT_RANGE;
    } catch {
      return DEFAULT_RANGE;
    }
  });

  const setRange = useCallback((next: AnalyticsRange) => {
    setRangeState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Not remembered this time; nothing else depends on it.
    }
  }, []);

  return [range, setRange] as const;
}
