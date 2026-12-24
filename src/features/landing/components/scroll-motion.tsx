"use client";

import { useRef, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { motion, useReducedMotionConfig, useScroll, useTransform } from "motion/react";

/**
 * Movement tied to the scroll position, for the landing page's screens and
 * devices. Everything here is a transform or opacity, follows the scroll
 * one-to-one (it never plays on its own), and holds still at its resting
 * pose with reduced motion (the device's, or the page's preview).
 *
 * The tilts work through a CSS variable, `--tilt`: the element keeps its own
 * Tailwind `rotate-*` classes, written as `calc(<angle> * var(--tilt, 1))`, so
 * each breakpoint keeps its angle and the scroll only scales it.
 */

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

const noop = () => () => {};

/**
 * Whether the scroll should drive movement now: not with reduced motion, and
 * not before hydration. The server and the first browser render both draw the
 * resting pose, so the markup always agrees; the scroll takes over right after.
 */
function useLive() {
  const still = useReducedMotionConfig() ?? false;
  const hydrated = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  return hydrated && !still;
}

/** How far the page scrolls (px) while the hero's terminal comes up to face the reader. */
const HERO_TILT_SCROLL = 520;

/**
 * The hero's terminal: tilted back on its stand at the top of the page, it
 * turns up to face the reader over the first few hundred pixels of scroll.
 * `--tilt` goes from 1 (the designed tilt) to 0 (flat).
 */
export function HeroTilt({ className, children }: { className?: string; children: ReactNode }) {
  const live = useLive();
  const { scrollY } = useScroll();
  const tilt = useTransform(scrollY, (y) => (live ? 1 - clamp01(y / HERO_TILT_SCROLL) : 1));
  return (
    <motion.div className={className} style={{ "--tilt": tilt } as unknown as CSSProperties}>
      {children}
    </motion.div>
  );
}

/**
 * The big CAFTON behind the hero: it drifts up more slowly than the page
 * and fades, so the hero has depth as it leaves.
 */
export function HeroWatermark({ className, children }: { className?: string; children: ReactNode }) {
  const live = useLive();
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, (v) => (live ? Math.min(v, 600) * 0.35 : 0));
  const opacity = useTransform(scrollY, (v) => (live ? 1 - clamp01(v / 600) * 0.6 : 1));
  return (
    <motion.div aria-hidden className={className} style={{ y, opacity }}>
      {children}
    </motion.div>
  );
}

/**
 * A device that settles into its pose as it scrolls up to the middle of the
 * screen: `--tilt` goes from `from` (more turned away) to 1 (the designed
 * pose).
 */
export function SettleTilt({
  from = 1.8,
  className,
  children,
}: {
  from?: number;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const live = useLive();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const tilt = useTransform(scrollYProgress, (p) => (live ? from + (1 - from) * clamp01(p) : 1));
  return (
    <motion.div ref={ref} className={className} style={{ "--tilt": tilt } as unknown as CSSProperties}>
      {children}
    </motion.div>
  );
}

/**
 * A gentle parallax: the element drifts `distance` px against the scroll
 * while it crosses the screen, from `distance` below its place to `distance`
 * above. A negative distance drifts the other way.
 */
export function Parallax({
  distance = 24,
  className,
  children,
}: {
  distance?: number;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const live = useLive();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, (p) => (live ? distance * (1 - 2 * clamp01(p)) : 0));
  return (
    <motion.div ref={ref} className={className} style={{ y }}>
      {children}
    </motion.div>
  );
}
