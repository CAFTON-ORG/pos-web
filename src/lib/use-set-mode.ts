"use client";

import { useCallback } from "react";
import { useTheme } from "next-themes";
import { forgetPreference, preferencesAllowed, savePreference } from "./consent";

/**
 * next-themes' `setTheme`, under consent: next-themes always saves the mode
 * on the device, so without consent to preferences it's removed again right
 * after. The mode still applies until the page reloads. Use this wherever the
 * mode is changed.
 */
export function useSetMode() {
  const { setTheme } = useTheme();
  return useCallback(
    (mode: string) => {
      setTheme(mode);
      savePreference("theme", mode);
      if (!preferencesAllowed()) forgetPreference("theme");
    },
    [setTheme],
  );
}
