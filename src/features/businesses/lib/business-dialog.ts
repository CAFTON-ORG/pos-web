"use client";

import { useSyncExternalStore } from "react";

/**
 * Which business modal is open inside the app (pos-web#174): "all" (your
 * businesses and invitations) or "new" (create a business). Opened from the
 * sidebar's business switcher and Settings → Business, which sit in different
 * parts of the page, so the state lives here instead of in a shared parent.
 */
export type BusinessDialogView = "all" | "new";

let view: BusinessDialogView | null = null;
const listeners = new Set<() => void>();

export function openBusinessDialog(next: BusinessDialogView | null) {
  if (next === view) return;
  view = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useBusinessDialog() {
  return useSyncExternalStore(
    subscribe,
    () => view,
    () => null,
  );
}
