"use client";

import { useEffect, type ReactNode } from "react";
import { MotionConfig } from "motion/react";
import { DURATION, EASE } from "@/lib/motion";
import { setMotionPreview, useMotionPreview } from "../lib/motion-preview";

/**
 * The landing page's motion settings: like `MotionProvider` (movement follows
 * the device's reduced-motion setting), and also held still while the
 * accessibility try-on previews reduced motion (#142).
 */
export function LandingMotion({ children }: { children: ReactNode }) {
  const preview = useMotionPreview();
  // The preview is for this page only.
  useEffect(() => () => setMotionPreview(false), []);
  return (
    <MotionConfig
      reducedMotion={preview ? "always" : "user"}
      transition={{ duration: DURATION.base, ease: EASE }}
    >
      {children}
    </MotionConfig>
  );
}
