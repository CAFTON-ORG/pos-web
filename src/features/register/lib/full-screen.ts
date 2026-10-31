"use client";

import { useEffect, useSyncExternalStore } from "react";

/**
 * The Register's full-screen mode: no side nav (the dashboard layout leaves it
 * out), and, where the browser allows, real full screen without tabs and the
 * address bar. Remembered per device, so a counter tablet comes back to it
 * after a reload. Browsers only enter real full screen from a tap, so after a
 * reload that part waits for one (see enterBrowserFullScreen).
 */
const KEY = "cafton.register.fullscreen";
const listeners = new Set<() => void>();

function read() {
  try {
    return localStorage.getItem(KEY) === "on";
  } catch {
    return false;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Whether this device runs the Register in full-screen mode. */
export function useRegisterFullScreen() {
  return useSyncExternalStore(subscribe, read, () => false);
}

/**
 * Call from a click or key press: entering real full screen needs one. From
 * outside the Register (Settings), `browser: false` only remembers the mode,
 * and the Register asks for real full screen with a tap.
 */
export function setRegisterFullScreen(on: boolean, { browser = true } = {}) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // Blocked storage: the mode can't be turned on (it's read from storage). Real full screen still is.
  }
  listeners.forEach((listener) => listener());
  if (!browser) return;
  if (on) enterBrowserFullScreen();
  else if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
}

/** Real full screen, where the browser has it (not iOS Safari). Leaving it with Esc keeps the mode itself. */
export function enterBrowserFullScreen() {
  if (document.fullscreenElement || !document.fullscreenEnabled) return;
  void document.documentElement.requestFullscreen().catch(() => {
    // Refused (no user gesture, or not allowed here): the in-app mode is still on.
  });
}

function subscribeBrowser(listener: () => void) {
  document.addEventListener("fullscreenchange", listener);
  return () => document.removeEventListener("fullscreenchange", listener);
}

/** Whether the browser is in real full screen right now, and whether it can be at all. */
export function useBrowserFullScreen() {
  const active = useSyncExternalStore(subscribeBrowser, () => !!document.fullscreenElement, () => false);
  const supported = useSyncExternalStore(subscribeBrowser, () => document.fullscreenEnabled, () => false);
  return { active, supported };
}

/** Keeps the screen from dimming while `on`, where the browser supports it. Re-asks after the tab comes back. */
export function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;
    const request = () => {
      if (document.visibilityState !== "visible") return;
      navigator.wakeLock
        .request("screen")
        .then((sentinel) => {
          if (cancelled) void sentinel.release();
          else lock = sentinel;
        })
        .catch(() => {
          // Refused (battery saver, permissions): the screen just dims as usual.
        });
    };
    request();
    // The browser drops the lock whenever the tab is hidden.
    document.addEventListener("visibilitychange", request);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", request);
      void lock?.release();
    };
  }, [on]);
}
