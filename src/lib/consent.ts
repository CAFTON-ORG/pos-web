"use client";

import { useSyncExternalStore } from "react";

/**
 * Cookie and storage consent. Two kinds of things are kept on the device:
 *
 * - **Essential**, always on: the sign-in cookie, the Register's unfinished
 *   and held sales, the chosen location, this consent itself. The app
 *   doesn't work without them.
 * - **Preferences**, only with consent: the look someone picked (mode,
 *   colors, fonts, text size), printer settings, the scan sound, full screen,
 *   and which part of the sidebar and Settings was open. Without consent
 *   they still apply, but only until the page reloads.
 *
 * Until the visitor decides, preferences aren't saved. Anything new that
 * the app keeps on the device must be added to one of these lists, and to
 * the table on /privacy.
 */
export type Consent = { preferences: boolean; decidedAt: string };

/** Bump when the categories change in a way that needs asking again. */
const VERSION = 1;
const KEY = "cafton.consent";

/** The keys under Preferences: removed when they're declined. */
export const PREFERENCE_KEYS = [
  "theme",
  "cafton.appearance",
  "cafton.printer",
  "cafton.register.sound",
  "cafton.register.fullscreen",
  "cafton.sidebar.open-group",
  "cafton.settings.category",
];

const listeners = new Set<() => void>();
let cached: { raw: string | null; consent: Consent | null } | null = null;

function read(): Consent | null {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return cached?.consent ?? null;
  }
  if (cached?.raw !== raw) {
    let consent: Consent | null = null;
    try {
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed?.version === VERSION && typeof parsed.preferences === "boolean") {
        consent = { preferences: parsed.preferences, decidedAt: String(parsed.decidedAt) };
      }
    } catch {
      // Unreadable: ask again.
    }
    cached = { raw, consent };
  }
  return cached.consent;
}

/** Whether preferences may be saved on this device right now. */
export function preferencesAllowed(): boolean {
  return read()?.preferences === true;
}

/** Removes every saved preference from this device. */
export function forgetPreferences() {
  for (const key of PREFERENCE_KEYS) forgetPreference(key);
}

/** Removes one saved preference from the device (`theme`, after next-themes wrote it). */
export function forgetPreference(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Nothing was saved.
  }
}

/** Preferences set during this visit: they apply whether or not they may be saved. */
const memory = new Map<string, string>();

/** A preference: as set during this visit, else as saved on the device, else null. */
export function readPreference(key: string): string | null {
  if (memory.has(key)) return memory.get(key)!;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * Sets a preference: for this visit always, and saved on the device only if
 * preferences are allowed. Accepting later saves it then.
 */
export function savePreference(key: string, value: string) {
  memory.set(key, value);
  if (!preferencesAllowed()) return;
  try {
    localStorage.setItem(key, value);
  } catch {
    // Blocked storage: it holds for this visit.
  }
}

/** Records the visitor's choice. Declining removes what was saved before. */
export function setConsent(preferences: boolean) {
  const consent: Consent = { preferences, decidedAt: new Date().toISOString() };
  const raw = JSON.stringify({ version: VERSION, ...consent });
  try {
    localStorage.setItem(KEY, raw);
  } catch {
    // Blocked storage: the choice holds for this visit.
  }
  cached = { raw, consent };
  if (preferences) memory.forEach((value, key) => savePreference(key, value));
  else forgetPreferences();
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** "unknown" on the server and before hydration, so nothing about consent renders until the device is read. */
const UNKNOWN = "unknown" as const;

export function useConsent(): Consent | null | typeof UNKNOWN {
  return useSyncExternalStore<Consent | null | typeof UNKNOWN>(subscribe, read, () => UNKNOWN);
}

/** Whether the Cookie settings dialog is open: any "Cookie settings" link opens it. */
let settingsOpen = false;
const settingsListeners = new Set<() => void>();

export function setCookieSettingsOpen(open: boolean) {
  if (open === settingsOpen) return;
  settingsOpen = open;
  settingsListeners.forEach((listener) => listener());
}

export function useCookieSettingsOpen() {
  return useSyncExternalStore(
    (listener) => {
      settingsListeners.add(listener);
      return () => {
        settingsListeners.delete(listener);
      };
    },
    () => settingsOpen,
    () => false,
  );
}
