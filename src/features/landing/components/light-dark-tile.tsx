"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ArrowUpRight, ChevronsLeftRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAppearance } from "@/lib/appearance-store";
import { cn } from "@/lib/utils";

const HOURS = [
  { hour: "7 AM", value: 34 },
  { hour: "8 AM", value: 72 },
  { hour: "9 AM", value: 58 },
  { hour: "10 AM", value: 41 },
  { hour: "11 AM", value: 63 },
  { hour: "12 PM", value: 96 },
  { hour: "1 PM", value: 80 },
];

/** One mini dashboard card, drawn in whichever mode the element around it sets. */
function Scene() {
  return (
    <div className="flex h-full flex-col gap-4 bg-background p-5 text-foreground">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="text-sm text-muted-foreground">Today&apos;s sales</span>
          <span className="text-2xl font-semibold tracking-tight tabular-nums">₱18,240.00</span>
          <span className="flex items-center gap-1 text-sm text-success">
            <ArrowUpRight className="size-4" />
            12% on yesterday
          </span>
        </div>
        <Badge variant="secondary">Example</Badge>
      </div>
      <div className="flex min-h-0 flex-1 items-end gap-2 rounded-xl border bg-card p-3">
        {HOURS.map(({ hour, value }) => (
          <span key={hour} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
            <span className="w-full rounded-t-md bg-chart-1" style={{ height: `${value}%` }} />
            <span className="hidden text-[10px] text-muted-foreground sm:block">{hour}</span>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <Button size="sm" tabIndex={-1}>
          New sale
        </Button>
        <Button size="sm" variant="outline" tabIndex={-1}>
          View sales
        </Button>
      </div>
    </div>
  );
}

/**
 * Light and dark side by side (#141): the same screen twice, light under dark,
 * with the dark one uncovered from the divider rightwards. Drag the divider,
 * or use the arrow keys on it. Both halves use the page's theme and chart
 * colors (the `.light` and `.dark` scopes in globals.css), whatever mode the
 * page itself is in.
 */
export function LightDarkTile() {
  const { theme, chartColor } = useAppearance();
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
      className="relative h-72 cursor-ew-resize touch-none overflow-hidden rounded-2xl border select-none"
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
