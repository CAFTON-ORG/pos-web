"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/**
 * A window around a preview of one of the app's screens (#146): a title bar,
 * then the screen drawn by the app's own components with sample data, so it
 * follows the visitor's theme and can't go out of date.
 *
 * - **Static:** the screen is `inert`, so nothing in it can be clicked,
 *   focused or read out piece by piece; `description` is what a screen
 *   reader hears instead. (The working demo is the Register section.)
 * - **Cropped:** the screen keeps its real size and the frame shows part of
 *   it, fading out at the bottom, so its text stays readable on a phone. It's
 *   never shrunk to fit.
 * - **Fixed height:** the frame is sized before its contents load, so
 *   nothing moves when they do. Below the fold, the contents only mount when
 *   the frame comes near the screen (`eager` for the first screen).
 */
export function PreviewFrame({
  title,
  description,
  height,
  eager = false,
  fade = true,
  className,
  contentClassName,
  children,
}: {
  /** In the title bar: the app screen this is ("Dashboard"). */
  title: string;
  /** What the preview shows, for screen readers. */
  description: string;
  /** In px; or leave it out and size the frame with `className` (e.g. a height per breakpoint). */
  height?: number;
  eager?: boolean;
  /** Fade the bottom edge where the screen is cut off. Off for a card shown whole. */
  fade?: boolean;
  className?: string;
  contentClassName?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const [near, setNear] = useState(eager);

  useEffect(() => {
    if (near) return;
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: "400px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [near]);

  return (
    <figure
      ref={ref}
      className={cn("flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-background shadow-xl", className)}
      style={height === undefined ? undefined : ({ height } as CSSProperties)}
    >
      <figcaption className="sr-only">{description}</figcaption>
      <div aria-hidden className="flex h-10 shrink-0 items-center gap-3 border-b bg-muted/50 px-4">
        <span className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-muted-foreground/25" />
          <span className="size-2.5 rounded-full bg-muted-foreground/25" />
          <span className="size-2.5 rounded-full bg-muted-foreground/25" />
        </span>
        <span className="truncate text-xs font-medium text-muted-foreground">{title}</span>
        <Badge variant="secondary" className="ml-auto">
          Example
        </Badge>
      </div>
      <div
        inert
        aria-hidden
        className={cn(
          "min-h-0 flex-1 overflow-hidden",
          fade && "[mask-image:linear-gradient(to_bottom,black_85%,transparent)]",
          contentClassName,
        )}
      >
        {near ? children : <div className="size-full animate-pulse bg-muted/40 motion-reduce:animate-none" />}
      </div>
    </figure>
  );
}
