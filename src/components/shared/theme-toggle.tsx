"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { useTooltipSide } from "@/components/layout/use-tooltip-side";

// next-themes only knows the real theme after mount (it reads localStorage /
// the class already stamped by its inline script) — render a stand-in until
// then so server and first client render match and nothing flashes wrong.
function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- mount detection is exactly what this hook is for
    setMounted(true);
  }, []);
  return mounted;
}

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();

  if (!mounted) {
    return <Button variant="ghost" size="icon" className="opacity-0" aria-hidden disabled />;
  }

  const isDark = resolvedTheme === "dark";

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
    >
      {isDark ? <Sun /> : <Moon />}
    </Button>
  );
}

/** The sidebar's light/dark switch, as a menu item: an icon with a tooltip on the rail. */
export function ThemeToggleItem() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();
  const tooltipSide = useTooltipSide();
  const isDark = mounted && resolvedTheme === "dark";
  const label = isDark ? "Light mode" : "Dark mode";

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        tooltip={{ children: label, side: tooltipSide }}
        // Invisible until the theme is known, so it never shows the wrong one.
        className={mounted ? undefined : "opacity-0"}
        aria-hidden={!mounted || undefined}
        onClick={() => setTheme(isDark ? "light" : "dark")}
      >
        {isDark ? <Sun /> : <Moon />}
        <span>{label}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}
