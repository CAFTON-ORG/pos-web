"use client";

import { useEffect } from "react";

/**
 * Asks before leaving a page with unsaved changes. A page turns it on with
 * `useLeaveGuard(dirty)`; links that leave the page pass `confirmLeave` as
 * their `onNavigate` (Next's way to cancel a client-side navigation), and the
 * browser asks on its own before a reload or closing the tab.
 */
let message: string | null = null;

export function useLeaveGuard(active: boolean, text = "You have unsaved changes. Leave without saving them?") {
  useEffect(() => {
    if (!active) return;
    message = text;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      message = null;
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [active, text]);
}

/** For a `<Link onNavigate>`: cancels the navigation unless there's nothing to lose, or the user says to go. */
export function confirmLeave(event: { preventDefault: () => void }) {
  if (message && !window.confirm(message)) event.preventDefault();
}
