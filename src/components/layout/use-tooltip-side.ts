"use client";

import { useAppearanceValue } from "@/lib/appearance-store";

/** Sidebar tooltips (on the icon rail) open away from the edge the sidebar is on. */
export function useTooltipSide() {
  return useAppearanceValue("sidebarSide") === "right" ? "left" : "right";
}
