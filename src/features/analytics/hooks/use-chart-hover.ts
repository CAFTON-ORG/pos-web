"use client";

import { useState } from "react";
import { useReducedMotion } from "motion/react";

/**
 * Hover state and motion settings shared by the dashboard's Recharts charts.
 * `active` is the bar or point under the pointer (null when none), so the
 * others can dim; spread `chartProps` on the chart. `animation` turns the
 * draw-in on, and off for reduced motion.
 */
export function useChartHover() {
  const [active, setActive] = useState<number | null>(null);
  const reduce = useReducedMotion();

  return {
    active,
    /** Full opacity for the hovered item (or all, when none is), dimmed for the rest. */
    opacityAt: (index: number) => (active === null || active === index ? 1 : 0.4),
    chartProps: {
      onMouseMove: (state: { activeTooltipIndex?: unknown }) => {
        const index = Number(state?.activeTooltipIndex);
        setActive(state?.activeTooltipIndex == null || Number.isNaN(index) ? null : index);
      },
      onMouseLeave: () => setActive(null),
    },
    animation: {
      isAnimationActive: !reduce,
      animationDuration: 700,
      animationEasing: "ease-out" as const,
    },
  };
}
