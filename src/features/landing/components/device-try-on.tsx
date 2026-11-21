"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent } from "react";
import { Monitor, Smartphone, Tablet } from "lucide-react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import { RegisterMock, registerLayout, type RegisterLayout } from "./register-mock";

const DEVICES = {
  phone: { label: "Phone", width: 360, icon: Smartphone },
  tablet: { label: "Tablet", width: 768, icon: Tablet },
  desktop: { label: "Desktop", width: 1280, icon: Monitor },
} as const;
type Device = keyof typeof DEVICES;

const MIN = 320;
const MAX = 1440;
/**
 * The smallest the frame is ever drawn: 75%, so the Register's 14 px text
 * stays at about 11 px or more. A device that would need less is cropped (it
 * scrolls sideways) on a tablet or laptop, and not offered on a phone.
 */
const MIN_SCALE = 0.75;
/** Narrower than this, the visitor is on a phone. */
const PHONE_SPACE = 600;
/** The Register's height in its own px: taller as a phone, which is held upright. */
const HEIGHT: Record<RegisterLayout, number> = { phone: 720, tablet: 620, desktop: 620 };
const LAYOUT_LABELS: Record<RegisterLayout, string> = { phone: "Phone", tablet: "Tablet", desktop: "Desktop" };

const clamp = (width: number) => Math.round(Math.min(MAX, Math.max(MIN, width)));

/** 1 rem in px: follows the text size (the `data-text-size` attribute on <html>) and the browser's own default. */
function useRem() {
  return useSyncExternalStore(
    (listener) => {
      const observer = new MutationObserver(listener);
      observer.observe(document.documentElement, { attributeFilter: ["data-text-size"] });
      return () => observer.disconnect();
    },
    () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16,
    () => 16,
  );
}

/**
 * The Register on a phone, a tablet and a desktop (#140, #150). The chips
 * set the frame to that device's width; the handle (or the arrow keys on it)
 * sets any width between. The Register lays itself out by the frame's width
 * (container queries), so what shows is the real layout at that width.
 *
 * Readable first: a frame wider than the space is scaled down, but never
 * below 75%. Past that it keeps 75% and scrolls sideways (tablets, laptops),
 * and on a phone the devices that would need it are turned off with a note,
 * so a phone shows the phone Register at real size, not a 28% desktop.
 */
export function DeviceTryOn() {
  const outer = useRef<HTMLDivElement>(null);
  const [space, setSpace] = useState<number | null>(null);
  /** The width the visitor picked; until then, the widest device that fits. */
  const [chosen, setChosen] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ x: number; width: number } | null>(null);

  useEffect(() => {
    const el = outer.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setSpace(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const onPhone = space !== null && space < PHONE_SPACE;
  /** Shown without going under 75%. */
  const fits = (d: Device) => space === null || DEVICES[d].width * MIN_SCALE <= space;
  const offered = (d: Device) => !onPhone || fits(d);
  const auto = (["desktop", "tablet", "phone"] as Device[]).find(fits) ?? "phone";
  // A pick that no longer fits (the window became phone-sized) falls back to what does.
  const width = chosen !== null && (!onPhone || chosen * MIN_SCALE <= space) ? chosen : DEVICES[auto].width;
  const setWidth = (next: number) => setChosen(next);

  const rem = useRem();
  const scale = space ? Math.min(1, Math.max(MIN_SCALE, space / width)) : 1;
  const cropped = space !== null && width * scale > space + 1;
  const device = (Object.keys(DEVICES) as Device[]).find((d) => DEVICES[d].width === width);
  const unavailable = (Object.keys(DEVICES) as Device[]).filter((d) => !offered(d));
  const layout = registerLayout(width, rem);
  const height = HEIGHT[layout];
  // A device chip whose layout the text size has moved (e.g. Tablet at Extra large shows the phone layout).
  const shifted = device !== undefined && device !== layout;

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, width };
    setDragging(true);
  }
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    // The frame is centred, so each px the handle moves widens it by two; scaled frames move further.
    setWidth(clamp(drag.current.width + ((event.clientX - drag.current.x) * 2) / scale));
  }
  function onPointerUp() {
    drag.current = null;
    setDragging(false);
  }
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? 64 : 16;
    const next =
      event.key === "ArrowRight" || event.key === "ArrowUp"
        ? width + step
        : event.key === "ArrowLeft" || event.key === "ArrowDown"
          ? width - step
          : event.key === "Home"
            ? MIN
            : event.key === "End"
              ? MAX
              : null;
    if (next === null) return;
    event.preventDefault();
    setWidth(clamp(next));
  }

  // Moving between chips animates; dragging follows the pointer.
  const animate = !dragging && "transition-[width,transform,height] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]";

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ToggleGroup
          variant="outline"
          spacing={0}
          aria-label="Device"
          value={device ? [device] : []}
          onValueChange={(value) => value[0] && setWidth(DEVICES[value[0] as Device].width)}
        >
          {(Object.keys(DEVICES) as Device[]).map((d) => {
            const { label, icon: Icon } = DEVICES[d];
            return (
              <ToggleGroupItem
                key={d}
                value={d}
                disabled={!offered(d)}
                aria-describedby={offered(d) ? undefined : "try-on-wider"}
                className="h-10 px-3"
              >
                <Icon />
                {label}
              </ToggleGroupItem>
            );
          })}
        </ToggleGroup>
        <p className="font-mono text-sm text-muted-foreground tabular-nums" aria-live="polite">
          {width} px · {LAYOUT_LABELS[layout]} layout
          {scale < 1 && <span> · shown at {Math.round(scale * 100)}%</span>}
        </p>
      </div>
      {unavailable.length > 0 && (
        <p id="try-on-wider" className="-mt-2 text-sm text-muted-foreground">
          {unavailable.map((d) => DEVICES[d].label).join(" and ")} need a wider screen to show at a readable size. Open
          this page on a tablet or a laptop to try {unavailable.length > 1 ? "them" : "it"}.
        </p>
      )}
      {cropped && (
        <p className="-mt-2 text-sm text-muted-foreground">
          Shown at 75% so the text stays readable: scroll sideways to see the rest.
        </p>
      )}
      {shifted && (
        <p className="-mt-2 text-sm text-muted-foreground">
          With this text size, the {LAYOUT_LABELS[layout].toLowerCase()} layout reaches {DEVICES[device].width} px, as
          it does in the app: bigger text needs more room before the layout spreads out.
        </p>
      )}

      <div ref={outer} className="relative">
        {/* Scrolls sideways only when the frame is cropped (wider than the space even at 75%). */}
        <div className={cn("pb-2", cropped ? "overflow-x-auto" : "overflow-x-clip")}>
          {/* The frame's size as drawn: a transform doesn't change layout, so this box holds the
              scaled width and height, and the scroll width is what's actually shown. */}
          <div
            className={cn("relative mx-auto motion-reduce:transition-none", animate)}
            style={
              space ? { width: width * scale, height: (height + 2) * scale } : { width: "100%", height: height + 2 }
            }
          >
            <div
              className={cn(
                "absolute top-0 left-0 overflow-hidden border bg-background shadow-xl motion-reduce:transition-none",
                // A phone's rounder corners.
                layout === "phone" ? "rounded-[28px]" : "rounded-2xl",
                animate,
              )}
              style={{
                // Until the space is measured (first paint), fill it.
                width: space ? width : "100%",
                height: height + 2,
                transform: `scale(${scale})`,
                transformOrigin: "top left",
              }}
            >
              <RegisterMock />
            </div>
          </div>
        </div>

        {/* The handle on the frame's right edge (pointers that can drag precisely). */}
        <div
          role="slider"
          tabIndex={0}
          aria-label="Register width"
          aria-orientation="horizontal"
          aria-valuemin={MIN}
          aria-valuemax={MAX}
          aria-valuenow={width}
          aria-valuetext={`${width} pixels`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onKeyDown}
          className={cn(
            "absolute top-1/2 hidden h-16 w-3 -translate-y-1/2 cursor-ew-resize touch-none rounded-full border bg-background shadow-sm outline-none select-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/30 sm:block pointer-coarse:hidden",
            "after:absolute after:inset-y-3 after:left-1/2 after:w-px after:-translate-x-1/2 after:bg-muted-foreground/50",
            animate,
            dragging && "bg-muted",
          )}
          style={{
            left: space ? `calc(50% + ${(Math.min(width * scale, space) / 2) | 0}px + 6px)` : "calc(100% - 6px)",
          }}
        />
      </div>
    </div>
  );
}
