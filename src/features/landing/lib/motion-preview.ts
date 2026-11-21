"use client";

import { useSyncExternalStore } from "react";

/**
 * "Preview reduced motion" (#142; in the accessibility card and the Customize
 * panel since #154 / #157): while it's on,
 * the landing page moves as it would with the device's reduced-motion setting
 * on. Motion components read it through `LandingMotion`, the mode switch
 * checks it before wiping, and CSS transitions stop through `data-motion` on
 * <html> (globals.css). It's for this visit only, and leaving the page clears it.
 */
let preview = false;
const listeners = new Set<() => void>();

export function setMotionPreview(next: boolean) {
  if (next === preview) return;
  preview = next;
  if (next) document.documentElement.dataset.motion = "reduced";
  else delete document.documentElement.dataset.motion;
  listeners.forEach((listener) => listener());
}

export function useMotionPreview() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => preview,
    () => false,
  );
}

/** Whether the page should hold still now: the device asks for it, or the preview is on. */
export function prefersStill() {
  return preview || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
