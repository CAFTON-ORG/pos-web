"use client";

import type { ReactNode } from "react";
import { MotionConfig } from "motion/react";
import { DURATION, EASE } from "@/lib/motion";

/** Every animation under this follows the device's reduced-motion setting:
 * movement is dropped, opacity changes stay. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ duration: DURATION.base, ease: EASE }}>
      {children}
    </MotionConfig>
  );
}
