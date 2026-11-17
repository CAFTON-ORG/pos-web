"use client";

import { useSyncExternalStore } from "react";

/**
 * A setting the Customize panel can open at (#157): it opens that setting's
 * group, scrolls the setting into view and focuses it.
 */
export type CustomizeTarget = "mode" | "style" | "theme" | "chart" | "fonts" | "text-size" | "sidebar";

/**
 * Whether the landing page's Customize panel is open, and at which setting.
 * Several buttons open it (the header, the hero's quiet link, the four
 * customization cards), and they sit in different parts of a mostly
 * server-rendered page, so the state lives here instead of in a shared parent.
 */
type State = { open: boolean; target: CustomizeTarget | null };

let state: State = { open: false, target: null };
const listeners = new Set<() => void>();

export function setCustomizeOpen(open: boolean, target: CustomizeTarget | null = null) {
  if (open === state.open && (!open || target === state.target)) return;
  // Closing keeps the target, so the panel doesn't jump to another group while it slides out.
  state = { open, target: open ? target : state.target };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const CLOSED: State = { open: false, target: null };

export function useCustomizePanel() {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => CLOSED,
  );
}
