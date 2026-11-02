"use client";

import { useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useTheme } from "next-themes";
import { ChevronsUpDown, Lock, Monitor, Moon, PanelLeft, PanelRight, RotateCcw, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item";
import { Separator } from "@/components/ui/separator";
import {
  BASE_COLORS,
  CHART_COLORS,
  DEFAULT_APPEARANCE,
  FONTS,
  SIDEBAR_SIDES,
  STYLES,
  TEXT_SIZES,
  THEMES,
  themeLock,
  type Appearance,
} from "@/lib/appearance";
import { resetAppearance, setAppearance, useAppearance } from "@/lib/appearance-store";
import { DURATION, EASE, SPRING } from "@/lib/motion";

const MODES = {
  light: { label: "Light", icon: Sun },
  dark: { label: "Dark", icon: Moon },
  system: { label: "System", icon: Monitor },
} as const;
type Mode = keyof typeof MODES;

/** next-themes only knows the saved mode in the browser: "system" until then, so the first render matches the server. */
const noop = () => () => {};
function useMounted() {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

const keys = <T extends object>(record: T) => Object.keys(record) as (keyof T & string)[];

/** A color dot: the picker's preview for base colors and themes. */
function Swatch({ color }: { color: string }) {
  return (
    <span
      aria-hidden
      className="size-4 shrink-0 rounded-full ring-1 ring-foreground/15"
      style={{ background: color }}
    />
  );
}

/** Five bars in the chart colors. */
function ChartSwatch({ colors }: { colors: readonly string[] }) {
  return (
    <span aria-hidden className="flex h-4 shrink-0 items-end gap-px">
      {colors.map((color, i) => (
        <span
          key={i}
          className="w-1 rounded-[1px]"
          style={{ background: color, height: `${[100, 70, 85, 55, 40][i]}%` }}
        />
      ))}
    </span>
  );
}

/** A small button outline in the style's corner radius. */
function StyleSwatch({ radius }: { radius: number }) {
  return (
    <span
      aria-hidden
      className="h-3.5 w-5 shrink-0 border-[1.5px] border-current"
      style={{ borderRadius: Math.min(radius, 7) }}
    />
  );
}

/** "Aa" in a font. */
function FontSwatch({ family }: { family: string }) {
  return (
    <span
      aria-hidden
      className="w-6 shrink-0 text-center text-base leading-none font-semibold"
      style={{ fontFamily: family }}
    >
      Aa
    </span>
  );
}

type Option = {
  value: string;
  label: string;
  preview?: ReactNode;
  description?: string;
  lock?: string | null;
  style?: CSSProperties;
};

/**
 * One setting: a row with its name, the current choice and a preview, which
 * opens the list of choices. Picking one applies it straight away. `indicator`
 * replaces the row's preview when the options don't carry one. When the choice
 * changes, the row's label cross-fades and its preview pops, so it's clear
 * which row changed (the whole app restyles at once anyway).
 */
function SettingRow({
  label,
  value,
  options,
  onChange,
  indicator,
}: {
  label: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
  indicator?: ReactNode;
}) {
  const current = options.find((option) => option.value === value) ?? options[0];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Item
            variant="outline"
            size="sm"
            className="cursor-pointer text-left hover:bg-muted focus-visible:bg-muted data-popup-open:bg-muted pointer-coarse:min-h-14"
            render={<button type="button" aria-label={`${label}: ${current.label}`} />}
          />
        }
      >
        <ItemContent className="min-w-0 gap-0">
          <ItemDescription className="text-xs">{label}</ItemDescription>
          <ItemTitle className="grid min-w-0" style={current.style}>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={current.value}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: DURATION.base, ease: EASE }}
                className="col-start-1 row-start-1 truncate"
              >
                {current.label}
              </motion.span>
            </AnimatePresence>
          </ItemTitle>
        </ItemContent>
        <ItemActions className="text-muted-foreground">
          {/* Pops on a change only: the presence skips the first mount. */}
          <span className="grid">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={current.value}
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.85 }}
                transition={SPRING}
                className="col-start-1 row-start-1 flex"
              >
                {indicator ?? current.preview}
              </motion.span>
            </AnimatePresence>
          </span>
          <ChevronsUpDown className="size-4" />
        </ItemActions>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{label}</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={value} onValueChange={(next: string) => onChange(next)}>
            {options.map((option) => (
              <DropdownMenuRadioItem
                key={option.value}
                value={option.value}
                disabled={!!option.lock}
                className="pointer-coarse:min-h-11"
              >
                {option.lock ? <Lock className="text-muted-foreground" /> : option.preview}
                <span className="flex min-w-0 flex-col">
                  <span style={option.style}>{option.label}</span>
                  {(option.lock ?? option.description) && (
                    <span className="text-xs text-muted-foreground">{option.lock ?? option.description}</span>
                  )}
                </span>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function SettingGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h3 className="text-xs font-medium text-muted-foreground">{title}</h3>
      <div className="flex flex-col gap-2">{children}</div>
    </section>
  );
}

/**
 * How the whole app looks on this device, in the manner of shadcn's theme
 * customizer. Every choice is a design token (lib/appearance.ts →
 * globals.css), so it applies at once to every page, here and in the device's
 * other open tabs. Receipts keep their own look.
 */
export function AppearanceSettings() {
  const appearance = useAppearance();
  const { theme, setTheme: setMode } = useTheme();
  const mode = (useMounted() && theme) || "system";
  const isDefault =
    keys(DEFAULT_APPEARANCE).every((key) => appearance[key] === DEFAULT_APPEARANCE[key]) && mode === "system";
  const set =
    <K extends keyof Appearance>(key: K) =>
    (value: string) =>
      setAppearance({ [key]: value as Appearance[K] });

  // Each name is shown in its own font; the row also shows "Aa" in the current one.
  const fontOptions = keys(FONTS).map((font) => ({
    value: font,
    label: FONTS[font].label,
    style: { fontFamily: FONTS[font].variable },
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Appearance</CardTitle>
        <CardDescription>
          The look of the whole app on this device. Changes apply straight away; receipts always print the same.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <SettingGroup title="Theme">
          <SettingRow
            label="Style"
            value={appearance.style}
            onChange={set("style")}
            options={keys(STYLES).map((style) => ({
              value: style,
              label: STYLES[style].label,
              description: STYLES[style].description,
              preview: <StyleSwatch radius={STYLES[style].radius} />,
            }))}
          />
          <SettingRow
            label="Base color"
            value={appearance.baseColor}
            onChange={set("baseColor")}
            options={keys(BASE_COLORS).map((base) => ({
              value: base,
              label: BASE_COLORS[base].label,
              preview: <Swatch color={BASE_COLORS[base].swatch} />,
            }))}
          />
          <SettingRow
            label="Theme"
            value={appearance.theme}
            onChange={set("theme")}
            options={keys(THEMES).map((theme) => ({
              value: theme,
              label: THEMES[theme].label,
              // Default is the base color's own darkest gray.
              preview: <Swatch color={THEMES[theme].swatch ?? "var(--base-900)"} />,
              description: theme === "default" ? `${BASE_COLORS[appearance.baseColor].label}'s own` : undefined,
              lock: themeLock(theme, appearance.baseColor),
            }))}
          />
          <SettingRow
            label="Chart color"
            value={appearance.chartColor}
            onChange={set("chartColor")}
            options={keys(CHART_COLORS).map((chart) => ({
              value: chart,
              label: CHART_COLORS[chart].label,
              preview: (
                <ChartSwatch
                  // The chosen one shows the live tokens (right for dark mode too).
                  colors={
                    chart === appearance.chartColor
                      ? [1, 2, 3, 4, 5].map((n) => `var(--chart-${n})`)
                      : CHART_COLORS[chart].swatches
                  }
                />
              ),
            }))}
          />
        </SettingGroup>

        <Separator />

        <SettingGroup title="Typography">
          <SettingRow
            label="Heading font"
            value={appearance.headingFont}
            onChange={set("headingFont")}
            options={fontOptions}
            indicator={<FontSwatch family={FONTS[appearance.headingFont].variable} />}
          />
          <SettingRow
            label="Body font"
            value={appearance.bodyFont}
            onChange={set("bodyFont")}
            options={fontOptions}
            indicator={<FontSwatch family={FONTS[appearance.bodyFont].variable} />}
          />
          <SettingRow
            label="Text size"
            value={appearance.textSize}
            onChange={set("textSize")}
            options={keys(TEXT_SIZES).map((size) => ({
              value: size,
              label: TEXT_SIZES[size],
              description: size === "lg" || size === "xl" ? "Buttons grow too: easier to tap" : undefined,
            }))}
          />
        </SettingGroup>

        <Separator />

        <SettingGroup title="Layout">
          <SettingRow
            label="Mode"
            value={mode}
            onChange={setMode}
            options={keys(MODES).map((value: Mode) => {
              const Icon = MODES[value].icon;
              return {
                value,
                label: MODES[value].label,
                preview: <Icon />,
                description: value === "system" ? "Follows the device" : undefined,
              };
            })}
          />
          <SettingRow
            label="Sidebar"
            value={appearance.sidebarSide}
            onChange={set("sidebarSide")}
            options={keys(SIDEBAR_SIDES).map((side) => {
              const Icon = side === "left" ? PanelLeft : PanelRight;
              return {
                value: side,
                label: SIDEBAR_SIDES[side],
                preview: <Icon />,
                description: "On phones, the menu opens from this side",
              };
            })}
          />
        </SettingGroup>
      </CardContent>
      <CardFooter>
        <Button
          variant="outline"
          className="pointer-coarse:h-11"
          disabled={isDefault}
          onClick={() => {
            resetAppearance();
            setMode("system");
          }}
        >
          <RotateCcw data-icon="inline-start" />
          Reset to defaults
        </Button>
      </CardFooter>
    </Card>
  );
}
