"use client";

import { motion, useReducedMotion } from "motion/react";
import { EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";

const W = 100;
const H = 32;
const PAD = 2;

/** A tiny trend line for a stat tile: no axes, just the shape. It draws
 * itself left to right, and redraws when the numbers change. Decorative: the
 * tile's number is the value; the trend chart has the details.
 *
 * It starts from the same state on the server and in the browser (the server
 * can't know the device's motion setting); with reduced motion the drawing
 * just takes no time. */
export function Sparkline({ values, className }: { values: number[]; className?: string }) {
  const reduce = useReducedMotion();
  if (values.length < 2) return null;

  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const points = values.map((v, i) => {
    const x = (i / (values.length - 1)) * W;
    const y = H - PAD - ((v - min) / span) * (H - PAD * 2);
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });
  const line = `M${points.join(" L")}`;
  const area = `${line} L${W},${H} L0,${H} Z`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden className={cn("h-8 w-full", className)}>
      <motion.path
        key={`area-${area}`}
        d={area}
        className="fill-chart-1/10"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={reduce ? { duration: 0 } : { delay: 0.5, duration: 0.5 }}
      />
      <motion.path
        key={`line-${line}`}
        d={line}
        fill="none"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-chart-1"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={reduce ? { duration: 0 } : { duration: 0.9, ease: EASE, delay: 0.15 }}
      />
    </svg>
  );
}
