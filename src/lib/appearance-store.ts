"use client";

import { useSyncExternalStore } from "react";
import {
  APPEARANCE_KEY,
  applyAppearance,
  DEFAULT_APPEARANCE,
  normalizeAppearance,
  parseAppearance,
  type Appearance,
} from "./appearance";

const listeners = new Set<() => void>();
let cached: { raw: string | null; appearance: Appearance } | null = null;

function read(): Appearance {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(APPEARANCE_KEY);
  } catch {
    // Blocked storage: whatever was set this visit (cached), else the defaults.
    return cached?.appearance ?? DEFAULT_APPEARANCE;
  }
  if (cached?.raw !== raw) cached = { raw, appearance: parseAppearance(raw) };
  return cached.appearance;
}

/**
 * Changes this device's appearance: applied at once, and in its other open
 * tabs. A theme the new base color doesn't allow falls back to Default.
 */
export function setAppearance(patch: Partial<Appearance>) {
  const appearance = normalizeAppearance({ ...read(), ...patch });
  const raw = JSON.stringify(appearance);
  try {
    localStorage.setItem(APPEARANCE_KEY, raw);
  } catch {
    // Can't persist; it still applies until the page reloads.
  }
  cached = { raw, appearance };
  applyAppearance(appearance);
  listeners.forEach((listener) => listener());
}

export function resetAppearance() {
  setAppearance(DEFAULT_APPEARANCE);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab changed it: apply it here too.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== APPEARANCE_KEY) return;
    applyAppearance(read());
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useAppearance(): Appearance {
  return useSyncExternalStore(subscribe, read, () => DEFAULT_APPEARANCE);
}

/**
 * One setting only: re-renders when that one changes, not on every pick. The
 * layout reads the sidebar side this way, so a text size change just reflows
 * it (no re-render, so its animated highlights don't spring after the resize).
 */
export function useAppearanceValue<K extends keyof Appearance>(key: K): Appearance[K] {
  return useSyncExternalStore(
    subscribe,
    () => read()[key],
    () => DEFAULT_APPEARANCE[key],
  );
}
