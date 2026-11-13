"use client";

import { useState } from "react";
import { CalendarDays } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import { formatCustomRange, fromDateKey, toDateKey } from "../lib/filters";

export type ReportPeriod = "today" | "week" | "month" | "quarter" | "year" | "custom";

type PresetPeriod = { value: Exclude<ReportPeriod, "custom">; label: string };

export const REPORT_PERIODS: PresetPeriod[] = [
  { value: "today", label: "Today" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
];

/** The longer ones too, for reports that look at a whole quarter or year (Business Reports). */
export const LONG_REPORT_PERIODS: PresetPeriod[] = [
  ...REPORT_PERIODS,
  { value: "quarter", label: "This quarter" },
  { value: "year", label: "This year" },
];

export type ReportRange = { period: ReportPeriod; from: string | null; to: string | null };

/**
 * The window a report covers, as pos-api takes it (ISO, `to` exclusive), on
 * this device's clock: today, this week from Monday, this month from the 1st,
 * this quarter or year from its first day, or custom first and last days. Null
 * when custom dates aren't picked yet.
 */
export function reportWindow({ period, from, to }: ReportRange): { from: string; to: string } | null {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);

  if (period === "custom") {
    if (!from) return null;
    const last = fromDateKey(to ?? from);
    last.setDate(last.getDate() + 1);
    return { from: fromDateKey(from).toISOString(), to: last.toISOString() };
  }
  if (period === "week") start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  if (period === "month") start.setDate(1);
  if (period === "quarter") start.setMonth(start.getMonth() - (start.getMonth() % 3), 1);
  if (period === "year") start.setMonth(0, 1);
  return { from: start.toISOString(), to: end.toISOString() };
}

/** "today", "this week", "Oct 4 – Oct 10": the period in a sentence. */
export function reportPeriodPhrase(range: ReportRange) {
  if (range.period === "custom") return formatCustomRange(range.from, range.to);
  return LONG_REPORT_PERIODS.find((p) => p.value === range.period)!.label.toLowerCase();
}

/**
 * Today / This week / This month, or custom dates from a calendar (future
 * days can't be picked). Shared by the report pages and the dashboard. With
 * `maxDays`, a custom range can't be picked any longer than that.
 */
export function ReportDateRange({
  value,
  onChange,
  periods = REPORT_PERIODS,
  maxDays,
}: {
  value: ReportRange;
  onChange: (next: ReportRange) => void;
  periods?: PresetPeriod[];
  maxDays?: number;
}) {
  const [open, setOpen] = useState(false);
  const custom = value.period === "custom";
  const selected: DateRange | undefined =
    custom && value.from
      ? { from: fromDateKey(value.from), to: value.to ? fromDateKey(value.to) : undefined }
      : undefined;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <ToggleGroup
        variant="outline"
        spacing={0}
        value={custom ? [] : [value.period]}
        onValueChange={(v) => v[0] && onChange({ period: v[0] as ReportPeriod, from: null, to: null })}
        aria-label="Period"
      >
        {periods.map((p) => (
          <ToggleGroupItem key={p.value} value={p.value} className="px-3">
            {p.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button variant="outline" className={cn(custom && "border-ring bg-muted")} aria-pressed={custom}>
              <CalendarDays data-icon="inline-start" />
              {custom ? formatCustomRange(value.from, value.to) : "Custom range"}
            </Button>
          }
        />
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="range"
            numberOfMonths={1}
            selected={selected}
            defaultMonth={selected?.from}
            disabled={{ after: new Date() }}
            max={maxDays ? maxDays - 1 : undefined}
            onSelect={(range) => {
              onChange({
                period: "custom",
                from: range?.from ? toDateKey(range.from) : null,
                to: range?.to ? toDateKey(range.to) : null,
              });
              if (range?.from && range?.to && range.from.getTime() !== range.to.getTime()) setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
