"use client";

import type { ComponentProps } from "react";
import { motion } from "motion/react";
import { fadeIn, fadeUp, stagger } from "@/lib/motion";

type DivProps = ComponentProps<typeof motion.div>;

/** Reveals its `StaggerItem`s one after another when it mounts. */
export function Stagger({ childDelay = 0.06, delay = 0, ...props }: DivProps & { childDelay?: number; delay?: number }) {
  return <motion.div variants={stagger(childDelay, delay)} initial="hidden" animate="show" {...props} />;
}

/** One step of a `Stagger`: fades up into place. */
export function StaggerItem(props: DivProps) {
  return <motion.div variants={fadeUp} {...props} />;
}

/** A single fade (and small rise) on mount, outside any `Stagger`. */
export function FadeIn({ rise = true, ...props }: DivProps & { rise?: boolean }) {
  return <motion.div variants={rise ? fadeUp : fadeIn} initial="hidden" animate="show" {...props} />;
}
