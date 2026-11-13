"use client";

import { useCallback, useMemo } from "react";
import { pick, useUrlState } from "@/hooks/use-url-state";
import { REPORT_PERIODS, type ReportRange } from "@/features/sales/components/report-date-range";
import { isDateKey } from "@/features/sales/lib/filters";
import type { PeriodParams } from "../types";

const DEFAULT_PERIOD = "month";

/** The dashboard's old "last N days" links, mapped to the preset nearest them. */
const LEGACY: Record<string, ReportRange["period"]> = { "1d": "today", "7d": "week", "30d": "month", "90d": "month" };

/**
 * The dashboard's period, kept in the URL like the report pages': `range`
 * (today, week, month or custom) and, for custom, `from`/`to` (YYYY-MM-DD,
 * inclusive). Every card follows it. `params` is what pos-api takes, or null
 * while custom dates are still being picked.
 */
export function useDashboardPeriod() {
  const { get, update } = useUrlState();
  const rawRange = get("range");
  const rawFrom = get("from");
  const rawTo = get("to");

  const range: ReportRange = useMemo(() => {
    const legacy = rawRange ? LEGACY[rawRange] : undefined;
    return {
      period: legacy ?? pick(rawRange, [...REPORT_PERIODS.map((p) => p.value), "custom"] as const, DEFAULT_PERIOD),
      from: isDateKey(rawFrom) ? rawFrom : null,
      to: isDateKey(rawTo) ? rawTo : null,
    };
  }, [rawRange, rawFrom, rawTo]);

  const params: PeriodParams | null = useMemo(() => {
    if (range.period !== "custom") return { preset: range.period as "today" | "week" | "month" };
    if (!range.from) return null;
    return { from: range.from, to: range.to ?? range.from };
  }, [range]);

  const setRange = useCallback(
    (next: ReportRange) =>
      update({
        range: next.period === DEFAULT_PERIOD ? null : next.period,
        from: next.period === "custom" ? next.from : null,
        to: next.period === "custom" ? next.to : null,
      }),
    [update],
  );

  return { range, params, setRange };
}
