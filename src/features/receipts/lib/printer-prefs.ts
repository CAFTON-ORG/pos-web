"use client";

import { useSyncExternalStore } from "react";
import { readPreference, savePreference } from "@/lib/consent";

/**
 * How this register prints receipts. It belongs to the device (each one has
 * its own printer), so it lives in this browser's storage, not on the server.
 */
export type PrinterPrefs = {
  /** Roll width in millimetres: 58 (small handheld) or 80 (standard counter). */
  paperWidth: 58 | 80;
  /** Open the print dialog as soon as a sale completes. */
  autoPrint: boolean;
};

const KEY = "cafton.printer";
const DEFAULTS: PrinterPrefs = { paperWidth: 80, autoPrint: true };
const listeners = new Set<() => void>();
let cached: { raw: string | null; prefs: PrinterPrefs } | null = null;

function read(): PrinterPrefs {
  const raw = readPreference(KEY);
  if (cached?.raw === raw) return cached.prefs;
  let prefs = DEFAULTS;
  try {
    const saved = raw ? JSON.parse(raw) : null;
    prefs = {
      paperWidth: saved?.paperWidth === 58 ? 58 : 80,
      autoPrint: typeof saved?.autoPrint === "boolean" ? saved.autoPrint : DEFAULTS.autoPrint,
    };
  } catch {
    // A corrupt value: fall back to the defaults.
  }
  cached = { raw, prefs };
  return prefs;
}

export function savePrinterPrefs(prefs: PrinterPrefs) {
  // Saved on the device only with consent to preferences; it applies for this visit either way.
  savePreference(KEY, JSON.stringify(prefs));
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePrinterPrefs(): PrinterPrefs {
  return useSyncExternalStore(subscribe, read, () => DEFAULTS);
}
