"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type Ref,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import { Tabs, TabsContent, TabsTrigger } from "@/components/ui/tabs";
import { DURATION, EASE, SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";

type MotionTabsState = { value: string; dir: number; pillId: string };
const MotionTabsContext = createContext<MotionTabsState | null>(null);

function useMotionTabs() {
  const state = useContext(MotionTabsContext);
  if (!state) throw new Error("MotionTabsTrigger and MotionTabsContent go inside MotionTabs.");
  return state;
}

/**
 * `Tabs` with the app's tab motion, so every tabbed page moves the same way:
 * - the active tab's background is one shared pill that glides to the tab you
 *   pick (like the dashboard's range filter and the sidebar), via `MotionTabsTrigger`;
 * - the new panel slides in from the side you're moving towards (Back and
 *   Forward too) and fades, via `MotionTabsContent`; the old one doesn't wait;
 * - in a list that scrolls sideways (phones), the open tab is kept in view.
 *
 * `order` is the tabs' left-to-right order, which decides the direction.
 * Reduced motion keeps the fades and drops the movement (`MotionProvider`).
 */
export function MotionTabs({
  value,
  order,
  ref,
  ...props
}: Omit<ComponentProps<typeof Tabs>, "value" | "ref"> & {
  value: string;
  order: readonly string[];
  ref?: Ref<HTMLDivElement>;
}) {
  const pillId = useId();
  const reduce = useReducedMotion();
  const root = useRef<HTMLDivElement | null>(null);

  // +1 to a later tab, -1 to an earlier one; 0 on first show (nothing slides in).
  const [shown, setShown] = useState({ value, dir: 0 });
  if (shown.value !== value) {
    setShown({ value, dir: order.indexOf(value) > order.indexOf(shown.value) ? 1 : -1 });
  }

  useEffect(() => {
    root.current
      ?.querySelector("[data-slot=tabs-list] [data-active]")
      ?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: reduce ? "auto" : "smooth" });
  }, [value, reduce]);

  const setRef = useCallback(
    (node: HTMLDivElement | null) => {
      root.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  return (
    <MotionTabsContext.Provider value={{ value, dir: shown.dir, pillId }}>
      <Tabs ref={setRef} value={value} {...props} />
    </MotionTabsContext.Provider>
  );
}

/** A tab whose active background is the shared pill. Put badges and icons inside as usual. */
export function MotionTabsTrigger({
  value,
  className,
  children,
  ...props
}: ComponentProps<typeof TabsTrigger> & { value: string; children: ReactNode }) {
  const { value: active, pillId } = useMotionTabs();
  return (
    <TabsTrigger
      value={value}
      // The pill is the active background, so the trigger's own one is turned off.
      className={cn(
        "isolate data-active:bg-transparent dark:data-active:border-transparent dark:data-active:bg-transparent",
        className,
      )}
      {...props}
    >
      {active === value && (
        <motion.span
          layoutId={`tab-pill-${pillId}`}
          transition={SPRING}
          aria-hidden
          className="absolute inset-0 -z-10 rounded-[inherit] bg-background dark:border dark:border-input dark:bg-input/30"
        />
      )}
      {children}
    </TabsTrigger>
  );
}

/**
 * A panel that slides in from the direction of travel. Hidden panels are
 * unmounted (Base UI's default), so this runs each time the tab opens.
 */
export function MotionTabsContent({ children, ...props }: ComponentProps<typeof TabsContent>) {
  const { dir } = useMotionTabs();
  return (
    <TabsContent {...props}>
      <motion.div
        initial={dir === 0 ? false : { opacity: 0, x: dir * 16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: DURATION.base, ease: EASE }}
      >
        {children}
      </motion.div>
    </TabsContent>
  );
}
