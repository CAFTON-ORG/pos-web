"use client";

import { useAppearance } from "@/lib/appearance-store";

/** Sidebar tooltips (on the icon rail) open away from the edge the sidebar is on. */
export function useTooltipSide() {
  return useAppearance().sidebarSide === "right" ? "left" : "right";
}
