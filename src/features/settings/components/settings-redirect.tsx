"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ROUTES } from "@/constants/routes";
import { LEGACY_TABS, SETTINGS_MENU, SETTINGS_PARAM, type SettingsCategory } from "../lib/categories";

/**
 * The old Settings and Account pages, for links and bookmarks made before
 * Settings became a modal (#128): off to the dashboard with Settings open on
 * the matching category. `/settings?tab=setup` → Store setup, `/account` →
 * Profile, `/account#security` → Security.
 */
export function SettingsRedirect({ from }: { from: "settings" | "account" }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    let category: SettingsCategory | typeof SETTINGS_MENU = SETTINGS_MENU;
    if (from === "settings") category = LEGACY_TABS[searchParams.get("tab") ?? ""] ?? SETTINGS_MENU;
    else category = window.location.hash === "#security" ? "security" : "profile";
    router.replace(`${ROUTES.dashboard}?${SETTINGS_PARAM}=${category}`);
  }, [from, router, searchParams]);

  return null;
}
