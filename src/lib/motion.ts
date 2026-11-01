import type { Transition, Variants } from "motion/react";

/**
 * Shared motion presets, so every animation in the app moves the same way.
 * Rules (see the dashboard epic, #47): animate only transform and opacity,
 * keep UI feedback 150–300 ms, never block a click on an animation, and leave
 * the Register alone. Reduced motion is handled by `MotionProvider`.
 */

/** Fast out, soft landing: the same curve as the splash screen's build. */
export const EASE = [0.16, 1, 0.3, 1] as const;

export const DURATION = { fast: 0.15, base: 0.25, slow: 0.5 } as const;

/** For things that move to a new place: sliding indicators, reordering rows. */
export const SPRING: Transition = { type: "spring", stiffness: 420, damping: 38, mass: 0.8 };

/** For hover and press feedback: quick and a little springy. */
export const PRESS_SPRING: Transition = { type: "spring", stiffness: 520, damping: 30 };

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: DURATION.slow, ease: EASE } },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: DURATION.base, ease: EASE } },
};

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.85 },
  show: { opacity: 1, scale: 1, transition: { duration: DURATION.base, ease: EASE } },
};

/** A parent that reveals its `fadeUp`/`fadeIn` children one after another. */
export function stagger(childDelay = 0.06, delay = 0): Variants {
  return {
    hidden: {},
    show: { transition: { staggerChildren: childDelay, delayChildren: delay } },
  };
}
