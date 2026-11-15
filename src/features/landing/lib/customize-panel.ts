"use client";

import { useSyncExternalStore } from "react";

/**
 * Whether the landing page's Customize panel is open. Several buttons open it
 * (the header, the floating button, the hero's "Make it yours"), and they sit
 * in different parts of a mostly server-rendered page, so the state lives here
 * instead of in a shared parent.
 */
let open = false;
const listeners = new Set<() => void>();

export function setCustomizeOpen(next: boolean) {
  if (next === open) return;
  open = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useCustomizeOpen() {
  return useSyncExternalStore(
    subscribe,
    () => open,
    () => false,
  );
}
