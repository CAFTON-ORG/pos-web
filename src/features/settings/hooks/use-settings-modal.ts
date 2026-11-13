"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SETTINGS_MENU, SETTINGS_PARAM, type SettingsCategory } from "../lib/categories";

/**
 * Settings opens as a modal over whatever page you're on, kept in the URL
 * (`?settings=<category>`), so refresh, Back and shared links keep it open.
 * Opening adds a history entry (Back closes it); switching categories and
 * closing replace it. Reads the URL, so render inside <Suspense>.
 */
export function useSettingsModal() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const value = searchParams.get(SETTINGS_PARAM);

  const hrefWith = useCallback(
    (next: string | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (next === null) params.delete(SETTINGS_PARAM);
      else params.set(SETTINGS_PARAM, next);
      const query = params.toString();
      return query ? `${pathname}?${query}` : pathname;
    },
    [pathname, searchParams],
  );

  /** Opens Settings at a category, or on the menu (the last category used, or the list on phones). */
  const open = useCallback(
    (category: SettingsCategory | typeof SETTINGS_MENU = SETTINGS_MENU) =>
      router.push(hrefWith(category), { scroll: false }),
    [router, hrefWith],
  );

  /** Shows another category (or the list, on phones) without adding history. */
  const show = useCallback(
    (category: SettingsCategory | typeof SETTINGS_MENU) => router.replace(hrefWith(category), { scroll: false }),
    [router, hrefWith],
  );

  const close = useCallback(() => router.replace(hrefWith(null), { scroll: false }), [router, hrefWith]);

  return { value, isOpen: value !== null, open, show, close, hrefWith };
}
