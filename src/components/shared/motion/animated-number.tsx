"use client";

import { useEffect, useRef } from "react";
import { animate, useMotionValue, useMotionValueEvent, useReducedMotion } from "motion/react";
import { EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A number that counts up when it first shows and tweens from its old value
 * when it changes, rendered through `format` (e.g. `formatPeso`). The text is
 * written straight to the DOM each frame, so counting never re-renders React.
 * Screen readers get only the final value. With reduced motion it just shows
 * the value.
 */
export function AnimatedNumber({
  value,
  format,
  decimals = 0,
  duration = 0.9,
  className,
}: {
  value: number;
  format: (value: number) => string;
  /** Decimal places kept while counting (2 for centavos); the rest are rounded off. */
  decimals?: number;
  duration?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const factor = 10 ** decimals;
  const round = (v: number) => Math.round(v * factor) / factor;
  const current = useMotionValue(reduce ? value : 0);
  const ref = useRef<HTMLSpanElement>(null);

  useMotionValueEvent(current, "change", (v) => {
    if (ref.current) ref.current.textContent = format(round(v));
  });

  useEffect(() => {
    if (reduce) {
      current.jump(value);
      return;
    }
    const controls = animate(current, value, { duration, ease: EASE });
    return () => controls.stop();
  }, [value, reduce, duration, current]);

  return (
    <span className={cn("tabular-nums", className)}>
      <span className="sr-only">{format(value)}</span>
      <span ref={ref} aria-hidden>
        {format(round(current.get()))}
      </span>
    </span>
  );
}
