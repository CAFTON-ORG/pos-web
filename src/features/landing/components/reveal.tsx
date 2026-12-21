"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotionConfig, type Variants } from "motion/react";
import { DURATION, EASE } from "@/lib/motion";

/**
 * The landing page's scroll entrances (#145, #159): a short fade and rise as
 * things come into view, from a visible resting state, so nothing is ever
 * hidden while it waits (or if the page's JavaScript never runs). With
 * reduced motion (the device's, or the page's preview) nothing moves or
 * fades: it's simply there.
 *
 * The markup is the same on the server and in the browser; reduced motion
 * skips the animation, not the starting point, so hydration never disagrees.
 */

/** Where an entrance starts: dimmed and a little low, never invisible. */
const HIDDEN = { opacity: 0.4, y: 24 };

/** When an entrance plays: once, when a little of it is on screen, clear of the bottom edge. */
const VIEWPORT = { once: true, amount: 0.15, margin: "0px 0px -8% 0px" } as const;

function entrance(still: boolean): Variants {
  return {
    hidden: HIDDEN,
    show: { opacity: 1, y: 0, transition: still ? { duration: 0 } : { duration: DURATION.slow, ease: EASE } },
  };
}

/** One block's entrance: a section's heading, a story card, the closing call to action. */
export function Reveal({ className, children }: { className?: string; children: ReactNode }) {
  const still = useReducedMotionConfig() ?? false;
  return (
    <motion.div
      className={className}
      variants={entrance(still)}
      initial="hidden"
      whileInView="show"
      viewport={VIEWPORT}
    >
      {children}
    </motion.div>
  );
}

const GROUP_TAGS = { div: motion.div, ul: motion.ul, ol: motion.ol, dl: motion.dl } as const;
const ITEM_TAGS = { div: motion.div, li: motion.li, article: motion.article } as const;

/**
 * A row or list whose `RevealItem`s come in one after another as it scrolls
 * into view: the bento cards, the sale's four steps, the local details, the
 * questions.
 */
export function RevealGroup({
  as = "div",
  step = 0.08,
  className,
  children,
}: {
  as?: keyof typeof GROUP_TAGS;
  /** Seconds between one item and the next. */
  step?: number;
  className?: string;
  children: ReactNode;
}) {
  const still = useReducedMotionConfig() ?? false;
  const Tag = GROUP_TAGS[as] as typeof motion.div;
  return (
    <Tag
      className={className}
      variants={{ hidden: {}, show: { transition: { staggerChildren: still ? 0 : step } } }}
      initial="hidden"
      whileInView="show"
      viewport={VIEWPORT}
    >
      {children}
    </Tag>
  );
}

/** One item of a `RevealGroup`: it plays when the group does, in its turn. */
export function RevealItem({
  as = "div",
  className,
  children,
}: {
  as?: keyof typeof ITEM_TAGS;
  className?: string;
  children: ReactNode;
}) {
  const still = useReducedMotionConfig() ?? false;
  const Tag = ITEM_TAGS[as] as typeof motion.div;
  return (
    <Tag className={className} variants={entrance(still)}>
      {children}
    </Tag>
  );
}
