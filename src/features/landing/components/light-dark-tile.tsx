"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ArrowUpRight, ChevronsLeftRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { ChartColor, Theme } from "@/lib/appearance";
import { cn } from "@/lib/utils";

/** Today's sales by category: five bars, one per chart color. */
const CATEGORIES = [
  { label: "Coffee", value: 92 },
  { label: "Meals", value: 46 },
  { label: "Non-coffee", value: 38 },
  { label: "Pastries", value: 64 },
  { label: "Add-ons", value: 22 },
];

/**
 * One mini dashboard card, drawn in whichever mode the element around it sets.
 * The theme shows where the app uses it: the main button, the badge and the
 * progress bar (and the divider's line); the bars are the chart colors.
 */
function Scene() {
  return (
    // Room at the bottom for the Light and Dark labels.
    <div className="flex h-full flex-col gap-3 bg-background p-4 pb-11 text-foreground">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="flex items-center gap-2 text-sm text-muted-foreground">
            Today&apos;s sales
            <Badge>Example</Badge>
          </span>
          <span className="text-2xl font-semibold tracking-tight tabular-nums">₱18,240.00</span>
          <span className="flex items-center gap-1 text-sm text-success">
            <ArrowUpRight className="size-4" />
            12% on yesterday
          </span>
        </div>
        <Button size="sm" tabIndex={-1} className="shrink-0">
          New sale
        </Button>
      </div>
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="shrink-0">Daily goal</span>
        <Progress value={76} aria-label="Daily goal (example)" className="flex-1" />
        <span className="shrink-0 font-medium text-foreground tabular-nums">76%</span>
      </div>
      <div className="flex min-h-0 flex-1 items-end gap-2 rounded-xl border bg-card p-3">
        {CATEGORIES.map(({ label, value }, i) => (
          <span key={label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
            <span
              className="w-full rounded-t-md transition-colors"
              style={{ height: `${value}%`, background: `var(--chart-${i + 1})` }}
            />
            <span className="hidden w-full truncate text-center text-[10px] text-muted-foreground sm:block">
              {label}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Light and dark side by side (#141, #154): the same screen twice, light
 * under dark, with the dark one uncovered from the divider rightwards. Drag
 * the divider, or use the arrow keys on it. Both halves are drawn in the
 * theme and chart colors given (the `.light` and `.dark` scopes in
 * globals.css), whatever mode the page itself is in.
 */
export function LightDarkTile({
  theme,
  chartColor,
  className,
}: {
  theme: Theme;
  chartColor: ChartColor;
  className?: string;
}) {
  const [split, setSplit] = useState(50);
  const box = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const moveTo = (clientX: number) => {
    const rect = box.current?.getBoundingClientRect();
    if (!rect) return;
    setSplit(Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100)));
  };
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragging.current = true;
    moveTo(event.clientX);
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (dragging.current) moveTo(event.clientX);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 25 : 5;
    const next =
      event.key === "ArrowRight" ? split + step
      : event.key === "ArrowLeft" ? split - step
      : event.key === "Home" ? 0
      : event.key === "End" ? 100
      : null;
    if (next === null) return;
    event.preventDefault();
    setSplit(Math.min(100, Math.max(0, next)));
  };

  return (
    <div
      ref={box}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={() => (dragging.current = false)}
      onPointerCancel={() => (dragging.current = false)}
      className={cn("relative h-64 cursor-ew-resize touch-none overflow-hidden rounded-2xl border select-none", className)}
    >
      <div aria-hidden className="light absolute inset-0" data-accent={theme} data-chart={chartColor}>
        <Scene />
      </div>
      <div
        aria-hidden
        className="dark absolute inset-0"
        data-accent={theme}
        data-chart={chartColor}
        style={{ clipPath: `inset(0 0 0 ${split}%)` }}
      >
        <Scene />
      </div>
      <span className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-background/80 px-2 py-0.5 text-xs font-medium text-foreground backdrop-blur light">
        Light
      </span>
      <span className="pointer-events-none absolute right-3 bottom-3 rounded-full bg-background/80 px-2 py-0.5 text-xs font-medium text-foreground backdrop-blur dark">
        Dark
      </span>
      <div
        role="slider"
        tabIndex={0}
        aria-label="Light and dark split"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(split)}
        aria-valuetext={`${Math.round(split)}% light`}
        onKeyDown={onKeyDown}
        className={cn(
          "group absolute inset-y-0 w-0 outline-none",
          "before:absolute before:inset-y-0 before:-left-px before:w-0.5 before:bg-primary",
        )}
        style={{ left: `${split}%` }}
      >
        <span className="absolute top-1/2 left-0 flex size-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border bg-background text-foreground shadow-md group-focus-visible:ring-3 group-focus-visible:ring-ring/30">
          <ChevronsLeftRight className="size-4" />
        </span>
      </div>
    </div>
  );
}
