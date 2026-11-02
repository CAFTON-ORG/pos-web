"use client";

import { useLayoutEffect, useRef } from "react";
import { CaftonMark } from "@/components/shared/cafton-mark";

/** A splash that takes over from another within this long carries on its
 * animation instead of starting it again. */
const CONTINUE_WITHIN_MS = 500;

// One app start shows several splashes in a row (root page → loading.tsx →
// dashboard layout waiting for the session, then for `me`). Each is a fresh
// element, so on its own each would rebuild the mark from scratch, which
// reads as a stutter. These track the current run so the next one picks up
// where the last left off.
let runStartedAt: number | null = null;
let mountedCount = 0;
let lastUnmountedAt = -Infinity;

/** Full-screen brand screen shown while the app boots and the auth session is
 * being resolved. Covers the whole viewport so no half-rendered UI flashes.
 * The Cafton mark builds itself from its three triangles (CSS, see
 * globals.css), so it plays even before the app has hydrated, and it simply
 * fades in for anyone who prefers reduced motion. */
export function SplashScreen() {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const now = performance.now();
    const continuing = mountedCount > 0 || now - lastUnmountedAt < CONTINUE_WITHIN_MS;

    if (!continuing || runStartedAt === null) {
      // A new run. If this splash was server-rendered, its animation has been
      // playing since first paint, so count from then, not from hydration.
      const playing = el.getAnimations?.({ subtree: true })[0];
      const alreadyPlayed = typeof playing?.currentTime === "number" ? playing.currentTime : 0;
      runStartedAt = now - alreadyPlayed;
    } else {
      // Jump this splash's animations to where the run is (set before paint).
      el.style.setProperty("--splash-elapsed", `${now - runStartedAt}ms`);
    }

    mountedCount++;
    return () => {
      mountedCount--;
      lastUnmountedAt = performance.now();
    };
  }, []);

  return (
    <div
      ref={ref}
      role="status"
      aria-label="Loading Cafton POS"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-background"
    >
      <CaftonMark animated className="h-24" />
      <div className="cafton-splash-text flex flex-col items-center gap-1">
        <span className="font-heading text-2xl font-semibold tracking-tight">Cafton POS</span>
        <span className="text-sm text-muted-foreground">Point of sale</span>
      </div>
      <div aria-hidden className="cafton-splash-progress relative h-0.5 w-28 overflow-hidden rounded-full bg-muted">
        <div className="absolute inset-y-0 left-0 w-2/5 rounded-full bg-foreground/60" />
      </div>
    </div>
  );
}
