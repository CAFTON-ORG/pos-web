"use client";

import { useSyncExternalStore } from "react";
import { businessKey, onBusinessChange } from "./current-business";

/**
 * The store or warehouse this device is working at, chosen in the sidebar's
 * location switcher and remembered per device and business (locations belong
 * to a business). Null means "the default": the
 * API then uses the default location (or the person's own). Checkout and the
 * inventory calls send it as `locationId`; see `withLocation`.
 *
 * Kept outside React so services can read it; components subscribe through
 * `useCurrentLocationId`. Storage can be blocked (private mode): then the
 * choice lasts until reload.
 */
const KEY = () => businessKey("cafton.location");
const listeners = new Set<() => void>();
let memory: string | null = null;

export function getCurrentLocationId(): string | null {
  try {
    return localStorage.getItem(KEY());
  } catch {
    return memory;
  }
}

export function setCurrentLocationId(id: string | null) {
  memory = id;
  try {
    if (id) localStorage.setItem(KEY(), id);
    else localStorage.removeItem(KEY());
  } catch {
    // Blocked storage: `memory` holds it for this session.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab switched location.
  const onStorage = (event: StorageEvent) => event.key === KEY() && listener();
  window.addEventListener("storage", onStorage);
  // Another business: its own location.
  const offBusiness = onBusinessChange(listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
    offBusiness();
  };
}

export function useCurrentLocationId() {
  return useSyncExternalStore(subscribe, getCurrentLocationId, () => null);
}

/** `{ ...body, locationId }` when this device picked a location; the body unchanged otherwise. */
export function withLocation<T extends object>(body: T): T & { locationId?: string } {
  const locationId = getCurrentLocationId();
  return locationId ? { ...body, locationId } : body;
}
