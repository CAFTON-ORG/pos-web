"use client";

import type { ComponentProps } from "react";
import { motion } from "motion/react";
import { PRESS_SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Hover and press feedback for something clickable, like a card that links
 * somewhere: it lifts a little on hover and gives on press. Put the actual
 * link or button inside. Reduced motion drops the movement.
 */
export function Pressable({ className, lift = 2, ...props }: ComponentProps<typeof motion.div> & { lift?: number }) {
  return (
    <motion.div
      whileHover={{ y: -lift }}
      whileTap={{ scale: 0.98, y: 0 }}
      transition={PRESS_SPRING}
      className={cn("rounded-2xl", className)}
      {...props}
    />
  );
}
