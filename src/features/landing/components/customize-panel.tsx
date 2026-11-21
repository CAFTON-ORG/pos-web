"use client";

import { useEffect, useId, useSyncExternalStore, type ReactNode } from "react";
import { Palette } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import {
  BaseColorSetting,
  BodyFontSetting,
  ChartColorSetting,
  HeadingFontSetting,
  ModeSetting,
  ResetAppearanceButton,
  SidebarSetting,
  StyleSetting,
  TextSizeSetting,
  ThemeSetting,
} from "@/features/settings/components/appearance-settings";
import { cn } from "@/lib/utils";
import { setCustomizeOpen, useCustomizePanel, type CustomizeTarget } from "../lib/customize-panel";
import { setMotionPreview, useMotionPreview } from "../lib/motion-preview";

type GroupId = "appearance" | "colors" | "typography" | "layout" | "accessibility";

/**
 * The panel's groups (#157). Text size is under Accessibility only: one
 * control per setting, and that's where someone looking for bigger text goes.
 */
const GROUPS: { id: GroupId; title: string; description: string; content: ReactNode }[] = [
  {
    id: "appearance",
    title: "Appearance",
    description: "Mode and style",
    content: (
      <>
        <ModeSetting />
        <StyleSetting />
      </>
    ),
  },
  {
    id: "colors",
    title: "Colors",
    description: "Base color, theme and charts",
    content: (
      <>
        <BaseColorSetting />
        <ThemeSetting />
        <ChartColorSetting />
      </>
    ),
  },
  {
    id: "typography",
    title: "Typography",
    description: "Heading and body fonts",
    content: (
      <>
        <HeadingFontSetting />
        <BodyFontSetting />
      </>
    ),
  },
  {
    id: "layout",
    title: "Layout",
    description: "Sidebar side",
    content: <SidebarSetting />,
  },
  {
    id: "accessibility",
    title: "Accessibility",
    description: "Text size and motion",
    content: (
      <>
        <TextSizeSetting />
        <ReducedMotionRow />
      </>
    ),
  },
];

/** Space left between the panel's header and what a link scrolls to, in px. */
const GAP = 16;

/**
 * Scrolls the panel's body to a setting and returns the control to land on:
 * the chosen option of a radio group, a select, a slider, or else its first
 * button.
 *
 * The body scrolls under the panel's header (the standard modal frame), so
 * the setting is placed just below the header, not at the top of the body.
 * When the setting's group heading fits on screen with it, the heading shows
 * too, so the visitor sees which group they're in.
 */
function controlOf(target: CustomizeTarget): HTMLElement | null {
  const row = document.querySelector<HTMLElement>(`[data-customize] [data-setting="${target}"]`);
  const body = row?.closest<HTMLElement>("[data-slot=sheet-body]");
  if (!row || !body) return null;
  const header = body.parentElement?.querySelector<HTMLElement>("[data-slot=sheet-header]");
  const top = (header?.getBoundingClientRect().bottom ?? body.getBoundingClientRect().top) + GAP;
  const group = row.closest<HTMLElement>("[data-group]");
  const room = body.getBoundingClientRect().bottom - top;
  const rowRect = row.getBoundingClientRect();
  const from = group && rowRect.bottom - group.getBoundingClientRect().top <= room ? group : row;
  body.scrollTop += from.getBoundingClientRect().top - top;
  return row.querySelector<HTMLElement>(
    '[role="radio"][aria-checked="true"], [role="combobox"], input[type="range"], [role="switch"], button',
  );
}

/**
 * The landing page's Customize panel (#139, #157): the app's own Appearance
 * settings (Settings → This device), applied to the whole page as they're
 * picked. Same store, same saved value, so the app opens looking the same
 * after sign-in on this device. Only the presentation is the landing page's
 * own: every setting at once, under five headed groups, and opening at the
 * setting a link talks about.
 *
 * Opened from the header and the hero's quiet link (at the top), and from
 * the four customization cards (at their setting). No floating button: it
 * covered the phone Register's cart. The sign-in pages mount it too, behind
 * their header's Customize button.
 */
export function CustomizePanel() {
  const { open, target } = useCustomizePanel();
  // The reduced-motion preview is for the page it was turned on in: leaving that page ends it.
  useEffect(() => () => setMotionPreview(false), []);
  return (
    <Sheet open={open} onOpenChange={(next) => setCustomizeOpen(next)}>
      <SheetContent
        side="right"
        size="md"
        className="data-[side=right]:w-full"
        initialFocus={() => (target && controlOf(target)) || true}
      >
        <SheetHeader>
          <SheetTitle className="text-lg">Customize</SheetTitle>
          <SheetDescription>Saved on this device. The app opens looking like this.</SheetDescription>
          <ResetAppearanceButton className="mt-2 w-fit" />
        </SheetHeader>
        {/* No padding of its own: the frame's padding starts the content below the header. */}
        <SheetBody>
          <div data-customize className="@container/appearance flex flex-col gap-10 pt-3">
            {GROUPS.map((group) => (
              <section
                key={group.id}
                data-group={group.id}
                aria-labelledby={`customize-${group.id}`}
                className="flex flex-col gap-4"
              >
                <div className="flex flex-col gap-0.5 border-b pb-3">
                  <h3 id={`customize-${group.id}`} className="text-base font-semibold">
                    {group.title}
                  </h3>
                  <p className="text-sm text-muted-foreground">{group.description}</p>
                </div>
                <div className="flex flex-col">{group.content}</div>
              </section>
            ))}
          </div>
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}

const REDUCE = "(prefers-reduced-motion: reduce)";
function useDeviceReducesMotion() {
  return useSyncExternalStore(
    (listener) => {
      const query = window.matchMedia(REDUCE);
      query.addEventListener("change", listener);
      return () => query.removeEventListener("change", listener);
    },
    () => window.matchMedia(REDUCE).matches,
    () => false,
  );
}

/**
 * Reduced motion is the device's setting, not the app's, so here it's a
 * preview for this visit (#142) and a note on where the real one lives.
 * Laid out like the settings' rows.
 */
export function ReducedMotionRow() {
  const id = useId();
  const preview = useMotionPreview();
  const deviceReduces = useDeviceReducesMotion();
  return (
    <div
      data-setting="motion"
      className="grid scroll-mt-4 gap-3 border-t py-5 @2xl/appearance:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @2xl/appearance:gap-8"
    >
      <div className="flex flex-col gap-0.5">
        <span id={id} className="text-sm font-medium">
          Reduced motion
        </span>
        <span className="text-sm text-muted-foreground">
          {deviceReduces
            ? "Your device asks for reduced motion, so nothing slides or springs."
            : "Turned on in your device's settings. Preview it here for this visit."}
        </span>
      </div>
      <label className="flex h-10 cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 text-sm">
        Preview reduced motion
        <Switch
          aria-labelledby={id}
          checked={preview || deviceReduces}
          disabled={deviceReduces}
          onCheckedChange={setMotionPreview}
        />
      </label>
    </div>
  );
}

/** "Customize" for the header or its phone menu: opens the panel at the top, or at `target`. */
export function CustomizeButton({
  label = "Customize",
  variant = "outline",
  size = "default",
  target = null,
  labelClassName,
  className,
}: {
  label?: string;
  /** E.g. `sr-only` up to a breakpoint, for an icon-only button where room is short. */
  labelClassName?: string;
  variant?: "outline" | "ghost" | "secondary";
  size?: "default" | "lg";
  target?: CustomizeTarget | null;
  className?: string;
}) {
  return (
    <Button
      variant={variant}
      size={size}
      onClick={() => setCustomizeOpen(true, target)}
      className={cn(size === "lg" && "h-11 px-5 text-base", className)}
    >
      <Palette data-icon="inline-start" />
      <span className={labelClassName}>{label}</span>
    </Button>
  );
}

/** Opens the panel from running text: the hero's quiet link, a customization card's link. */
export function CustomizeLink({
  target = null,
  className,
  children,
}: {
  target?: CustomizeTarget | null;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Button
      variant="link"
      onClick={() => setCustomizeOpen(true, target)}
      className={cn("h-auto p-0 font-normal no-underline hover:no-underline", className)}
    >
      {children}
    </Button>
  );
}
