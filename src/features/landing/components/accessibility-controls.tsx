"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { useTheme } from "next-themes";
import { Monitor, Moon, Sun } from "lucide-react";
import { Kbd } from "@/components/ui/kbd";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { TEXT_SIZES, type TextSize } from "@/lib/appearance";
import { setAppearance, useAppearanceValue } from "@/lib/appearance-store";
import { setMotionPreview, useMotionPreview } from "../lib/motion-preview";

const noop = () => () => {};
function useMounted() {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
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

/** The "A" each size shows, in px: the sizes' root font sizes (globals.css). */
const SIZE_PX: Record<TextSize, number> = { sm: 15, md: 16, lg: 18, xl: 20 };

const MODES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

/**
 * The accessibility try-on's controls (#142). Each one changes the whole page
 * at once and is saved like the app's own settings, except the motion
 * preview, which lasts for this visit.
 *
 * Everything here is sized in px, unlike the rest of the page: changing the
 * text size grows the page around this panel, but the panel and the button
 * under the pointer stay where they are.
 */
export function AccessibilityControls() {
  const textSize = useAppearanceValue("textSize");
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();
  const mode = (mounted && theme) || "system";
  const preview = useMotionPreview();
  const deviceReduces = useDeviceReducesMotion();

  return (
    <div className="flex flex-col gap-[28px] rounded-[24px] border bg-card p-[24px] text-[14px] shadow-sm">
      <Control
        id="a11y-size"
        label="Text size"
        note={textSize === "lg" || textSize === "xl" ? "Buttons grow too: easier to tap." : "Larger text makes buttons bigger too."}
      >
        <ToggleGroup
          variant="outline"
          spacing={0}
          aria-labelledby="a11y-size"
          value={[textSize]}
          onValueChange={(value) => value[0] && setAppearance({ textSize: value[0] as TextSize })}
          className="grid w-full grid-cols-4"
        >
          {(Object.keys(TEXT_SIZES) as TextSize[]).map((size) => (
            <ToggleGroupItem
              key={size}
              value={size}
              className="h-[64px] flex-col gap-[2px] px-[4px] text-[12px] font-normal"
            >
              <span aria-hidden className="leading-none font-semibold" style={{ fontSize: SIZE_PX[size] + 4 }}>
                A
              </span>
              {TEXT_SIZES[size]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Control>

      <Control id="a11y-mode" label="Mode">
        <ToggleGroup
          variant="outline"
          spacing={0}
          aria-labelledby="a11y-mode"
          value={[mode]}
          onValueChange={(value) => value[0] && setTheme(value[0])}
          className="grid w-full grid-cols-3"
        >
          {MODES.map(({ value, label, icon: Icon }) => (
            <ToggleGroupItem key={value} value={value} className="h-[40px] text-[14px]">
              <Icon className="size-[16px]" />
              {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Control>

      <Control
        id="a11y-motion"
        label="Reduced motion"
        note={
          deviceReduces
            ? "Your device asks for reduced motion, so this page already holds still."
            : "Your device doesn't ask for reduced motion. Preview it here without changing your settings."
        }
      >
        <label className="flex h-[40px] cursor-pointer items-center justify-between gap-[12px] rounded-[14px] border px-[14px]">
          Preview reduced motion
          <Switch checked={preview || deviceReduces} disabled={deviceReduces} onCheckedChange={setMotionPreview} />
        </label>
      </Control>

      <Control id="a11y-keys" label="Keyboard">
        <p className="leading-[1.6] text-muted-foreground">
          Press <Kbd>Tab</Kbd> to move to the next control and <Kbd>Shift</Kbd> <Kbd>Tab</Kbd> to go back. Use{" "}
          <Kbd>Enter</Kbd> or <Kbd>Space</Kbd> to press it. The control you&apos;re on always shows a ring, and the
          first <Kbd>Tab</Kbd> on the page offers <span className="font-medium text-foreground">Skip to content</span>.
        </p>
      </Control>
    </div>
  );
}

function Control({ id, label, note, children }: { id: string; label: string; note?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-[10px]">
      <p id={id} className="text-[14px] font-medium">
        {label}
      </p>
      {children}
      {note && <p className="text-[13px] text-muted-foreground">{note}</p>}
    </div>
  );
}
