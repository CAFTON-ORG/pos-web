"use client";

import { motion } from "motion/react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { SPRING } from "@/lib/motion";
import { RANGE_OPTIONS, type AnalyticsRange } from "../types";

/** The dashboard's period picker. The highlight is one shared element that
 * glides to the option you pick (a `layoutId`), instead of each option
 * switching its own background on and off. */
export function RangeFilter({ value, onChange }: { value: AnalyticsRange; onChange: (range: AnalyticsRange) => void }) {
  return (
    <ToggleGroup
      variant="outline"
      spacing={0}
      value={[value]}
      onValueChange={(next) => next[0] && onChange(next[0] as AnalyticsRange)}
      aria-label="Date range"
    >
      {RANGE_OPTIONS.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          // The pill below is the highlight, so the item's own pressed
          // background is turned off.
          className="relative isolate px-3 aria-pressed:bg-transparent data-[state=on]:bg-transparent"
        >
          {option.value === value && (
            <motion.span
              layoutId="dashboard-range-pill"
              transition={SPRING}
              aria-hidden
              className="absolute inset-0 -z-10 rounded-[inherit] bg-muted"
            />
          )}
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
