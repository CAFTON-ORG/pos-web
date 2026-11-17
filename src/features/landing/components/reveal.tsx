"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotionConfig } from "motion/react";
import { DURATION, EASE } from "@/lib/motion";

/**
 * A section's one entrance (#145, #159): a short fade and rise as it comes
 * into view, from a visible resting state, so nothing is ever hidden while
 * it waits. With reduced motion (the device's, or the page's preview) it
 * doesn't move or fade: it's simply there.
 */
export function Reveal({ className, children }: { className?: string; children: ReactNode }) {
  const still = useReducedMotionConfig();
  return (
    <motion.div
      className={className}
      // The same starting point on the server and in the browser; reduced motion skips the animation, not the markup.
      initial={{ opacity: 0.4, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={still ? { duration: 0 } : { duration: DURATION.base, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}
