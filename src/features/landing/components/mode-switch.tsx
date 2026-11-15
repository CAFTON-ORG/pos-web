"use client";

import { useSyncExternalStore, type MouseEvent } from "react";
import { useTheme } from "next-themes";
import { motion } from "motion/react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EASE, SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { prefersStill } from "../lib/motion-preview";

/** next-themes only knows the real mode in the browser, so the first render shows a neutral stand-in. */
const noop = () => () => {};
function useMounted() {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

const WIPE_MS = 400;
const WIPE_EASE = `cubic-bezier(${EASE.join(", ")})`;
/** 60 px track, 24 px knob, 3 px in from each end (border included). */
const KNOB_TRAVEL = 60 - 24 - 2 * 3 - 2;

/**
 * Light ⇄ dark as a switch whose knob slides between a sun and a moon (#141).
 * The new mode wipes across the page from the switch's side, with the View
 * Transitions API: the browser snapshots the page, the mode changes, and the
 * new snapshot is uncovered from one edge to the other. Without that API, or
 * with reduced motion, the mode just changes. System stays in Customize.
 */
export function ModeSwitch({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();
  const dark = mounted && resolvedTheme === "dark";

  function toggle(event: MouseEvent<HTMLElement>) {
    const next = dark ? "light" : "dark";
    const root = document.documentElement;
    if (prefersStill() || typeof document.startViewTransition !== "function") {
      setTheme(next);
      return;
    }
    // Uncover from the edge the switch is nearer to.
    const { left, right } = event.currentTarget.getBoundingClientRect();
    const fromRight = (left + right) / 2 > window.innerWidth / 2;
    root.dataset.modeWipe = "";
    const transition = document.startViewTransition(() => {
      // next-themes applies the class in an effect; set it here too so the
      // new snapshot is already in the new mode.
      root.classList.toggle("dark", next === "dark");
      root.style.colorScheme = next;
      setTheme(next);
    });
    transition.ready
      .then(() => {
        root.animate(
          { clipPath: [fromRight ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)", "inset(0 0 0 0)"] },
          { duration: WIPE_MS, easing: WIPE_EASE, pseudoElement: "::view-transition-new(root)" },
        );
      })
      .catch(() => {});
    transition.finished.finally(() => delete root.dataset.modeWipe);
  }

  return (
    <Button
      variant="outline"
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={toggle}
      // In px, like the page's frame: the knob's travel stays right at every text size.
      className={cn(
        "relative h-[32px] w-[60px] justify-between rounded-full px-[9px] text-muted-foreground",
        !mounted && "opacity-0",
        className,
      )}
    >
      <Sun aria-hidden className="size-[14px]" />
      <Moon aria-hidden className="size-[14px]" />
      {/* The knob covers the mode that's on and slides across. A motion spring,
          not a CSS transition: next-themes turns transitions off while the mode changes. */}
      <motion.span
        aria-hidden
        initial={false}
        animate={{ x: dark ? KNOB_TRAVEL : 0 }}
        transition={SPRING}
        className="absolute top-[3px] left-[3px] flex size-[24px] items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm"
      >
        {dark ? <Moon className="size-[14px]" /> : <Sun className="size-[14px]" />}
      </motion.span>
    </Button>
  );
}
