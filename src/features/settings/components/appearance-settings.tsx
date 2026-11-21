"use client";

import { useId, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { motion } from "motion/react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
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
  type Font,
  type TextSize,
} from "@/lib/appearance";
import { resetAppearance, setAppearance, useAppearance, useAppearanceValue } from "@/lib/appearance-store";
import { SPRING } from "@/lib/motion";
import { useStaticModals } from "@/lib/modal-frame";
import { cn } from "@/lib/utils";

const MODES = {
  light: { label: "Light", description: "Always light" },
  dark: { label: "Dark", description: "Always dark" },
  system: { label: "System", description: "Follows the device" },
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

const INSTANT = { duration: 0 };

/* ---------- Previews: miniatures drawn from each option's own values (corners, colors) and the theme's tokens. ---------- */

/** A tiny app window: a sidebar strip and a few content lines, in the given surface colors. */
function MiniApp({
  surface,
  panel,
  line,
  side = "left",
  accent = "var(--primary)",
}: {
  surface: string;
  panel: string;
  line: string;
  side?: "left" | "right";
  accent?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn("flex size-full gap-1.5 p-1.5", side === "right" && "flex-row-reverse")}
      style={{ background: surface }}
    >
      <span className="flex w-1/4 flex-col gap-1 rounded-[3px] p-1" style={{ background: panel }}>
        <span className="h-1 w-3/4 rounded-full" style={{ background: accent }} />
        <span className="h-1 w-2/3 rounded-full" style={{ background: line }} />
        <span className="h-1 w-1/2 rounded-full" style={{ background: line }} />
      </span>
      <span className="flex flex-1 flex-col gap-1 pt-0.5">
        <span className="h-1.5 w-1/2 rounded-full" style={{ background: line }} />
        <span className="flex-1 rounded-[3px]" style={{ background: panel }} />
      </span>
    </span>
  );
}

const LIGHT = { surface: "var(--base-50)", panel: "var(--base-200)", line: "var(--base-300)" };
const DARK = { surface: "var(--base-950)", panel: "var(--base-800)", line: "var(--base-700)" };

function ModePreview({ mode }: { mode: Mode }) {
  if (mode !== "system") return <MiniApp {...(mode === "light" ? LIGHT : DARK)} />;
  return (
    <span aria-hidden className="relative block size-full">
      <MiniApp {...LIGHT} />
      <span className="absolute inset-0 [clip-path:polygon(55%_0,100%_0,100%_100%,45%_100%)]">
        <MiniApp {...DARK} />
      </span>
    </span>
  );
}

/** A card, a field and a button in the style's corners. */
function StylePreview({ radius }: { radius: number }) {
  const r = (max: number) => ({ borderRadius: Math.min(radius, max) });
  return (
    <span aria-hidden className="flex size-full items-center justify-center bg-muted/60 p-2">
      <span className="flex w-full flex-col gap-1.5 border bg-card p-2 shadow-xs" style={r(10)}>
        <span className="h-1.5 w-2/3 rounded-full bg-foreground/60" />
        <span className="h-3 border border-field-border bg-field" style={r(6)} />
        <span className="flex justify-end">
          <span className="h-3 w-1/3 bg-primary" style={r(6)} />
        </span>
      </span>
    </span>
  );
}

/** The palette as a little bar chart. */
function ChartPreview({ colors }: { colors: readonly string[] }) {
  return (
    <span aria-hidden className="flex size-full items-end justify-center gap-1 bg-muted/60 px-3 pt-3 pb-2">
      {colors.map((color, i) => (
        <span
          key={i}
          className="w-full rounded-t-[2px]"
          style={{ background: color, height: `${[85, 60, 100, 45, 70][i]}%` }}
        />
      ))}
    </span>
  );
}

/* ---------- Building blocks ---------- */

/**
 * One option as a card: its preview, then its name and what it does. A real
 * radio (shadcn's choice card), so arrow keys move between a group's cards,
 * but it shows no dot: the chosen card just gets the accent border, which
 * slides over from the previous one.
 */
function ChoiceCard({
  group,
  value,
  checked,
  label,
  description,
  preview,
  disabled,
  snap,
}: {
  group: string;
  value: string;
  checked: boolean;
  label: string;
  description?: string;
  preview: ReactNode;
  disabled?: boolean;
  /** Follow a resize at once (the text size changed) instead of springing after it. */
  snap?: boolean;
}) {
  const id = useId();
  const still = useStaticModals();
  return (
    <FieldLabel
      htmlFor={id}
      className="relative min-w-0 overflow-hidden has-data-checked:bg-transparent *:data-[slot=field]:p-1.5"
    >
      <Field data-disabled={disabled || undefined} className="gap-1.5">
        <span className="relative block aspect-[16/10] overflow-hidden rounded-xl border bg-muted">
          {preview}
          {/* The radio itself is hidden: the border says which is chosen, and it still takes arrow keys and focus. */}
          <RadioGroupItem value={value} id={id} disabled={disabled} className="sr-only" />
        </span>
        <span className="flex min-w-0 flex-col px-1 pb-0.5">
          <span className="truncate text-sm font-medium">{label}</span>
          {description && <span className="truncate text-xs text-muted-foreground">{description}</span>}
        </span>
      </Field>
      {checked && (
        <motion.span
          layoutId={still ? undefined : `appearance-${group}`}
          transition={snap ? INSTANT : SPRING}
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[inherit] ring-2 ring-primary"
        />
      )}
    </FieldLabel>
  );
}

/** A group of choice cards, as many to a row as fit. */
function ChoiceCards({
  name,
  labelledBy,
  value,
  onChange,
  children,
}: {
  name: string;
  labelledBy: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <RadioGroup
      name={name}
      aria-labelledby={labelledBy}
      value={value}
      onValueChange={(next) => typeof next === "string" && onChange(next)}
      className="grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-3"
    >
      {children}
    </RadioGroup>
  );
}

/**
 * Round color swatches as a radio group, the chosen one ringed (no dot inside). The name of
 * each is its accessible label; the chosen one's name shows beside them. A
 * locked option is dimmed with a lock, and the reason is written under them.
 */
function Swatches({
  name,
  labelledBy,
  value,
  onChange,
  options,
}: {
  name: string;
  labelledBy: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string; color: string; lock?: string | null }[];
}) {
  const current = options.find((o) => o.value === value);
  const locked = options.find((o) => o.lock);
  return (
    <div className="flex flex-col gap-2">
      <RadioGroup
        name={name}
        aria-labelledby={labelledBy}
        value={value}
        onValueChange={(next) => typeof next === "string" && onChange(next)}
        className="flex flex-wrap items-center gap-2"
      >
        {options.map((o) => (
          <RadioGroupItem
            key={o.value}
            value={o.value}
            disabled={!!o.lock}
            aria-label={o.lock ? `${o.label} (${o.lock})` : o.label}
            title={o.label}
            // The swatch's own color, kept when checked; the ring says which is chosen.
            style={{ background: o.color } as CSSProperties}
            // A locked one is dimmed (disabled); the reason is written under the swatches.
            className="size-8 rounded-full ring-offset-2 ring-offset-background data-checked:ring-2 data-checked:ring-ring pointer-coarse:size-10 [&_[data-slot=radio-group-indicator]]:hidden"
          />
        ))}
        <span className="ml-1 text-sm text-muted-foreground" aria-live="polite">
          {current?.label}
        </span>
      </RadioGroup>
      {locked && <p className="text-xs text-muted-foreground">{locked.lock}</p>}
    </div>
  );
}

/** A font picker: each font named in its own face. */
function FontSelect({ id, value, onChange }: { id: string; value: Font; onChange: (font: Font) => void }) {
  const items = keys(FONTS).map((font) => ({ value: font, label: FONTS[font].label }));
  return (
    <Select items={items} value={value} onValueChange={(next) => next && onChange(next as Font)}>
      <SelectTrigger id={id} className="w-full max-w-64">
        <SelectValue>
          {(font: Font) => <span style={{ fontFamily: FONTS[font].variable }}>{FONTS[font].label}</span>}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              <span className="flex items-center gap-3" style={{ fontFamily: FONTS[item.value].variable }}>
                <span aria-hidden className="w-6 text-center text-base font-semibold">
                  Aa
                </span>
                {item.label}
              </span>
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

const SIZES = keys(TEXT_SIZES);

/**
 * Text size as a slider, like a volume control: a small "A" at one end, a
 * large one at the other, stepping through the sizes. The size's name shows
 * beside it and is what a screen reader hears.
 *
 * A drag applies the size when it's let go, not at each step: the slider is
 * sized in rem, so resizing the app mid-drag moves the track under the
 * pointer, which then lands on the step before and flips back and forth
 * between the two. While dragging, the thumb and the name follow along; each
 * arrow key press still applies at once.
 */
function TextSizeSlider({
  labelledBy,
  value,
  onChange,
}: {
  labelledBy: string;
  value: TextSize;
  onChange: (size: TextSize) => void;
}) {
  const [dragging, setDragging] = useState<number | null>(null);
  const index = dragging ?? Math.max(0, SIZES.indexOf(value));
  const step = (next: number | readonly number[]) => (Array.isArray(next) ? next[0] : next) as number;
  return (
    <div className="flex max-w-sm items-center gap-3">
      <span aria-hidden className="text-xs font-semibold text-muted-foreground">
        A
      </span>
      <Slider
        aria-labelledby={labelledBy}
        thumbLabel="Text size"
        getAriaValueText={(_, step) => TEXT_SIZES[SIZES[step]] ?? ""}
        min={0}
        max={SIZES.length - 1}
        step={1}
        value={[index]}
        onValueChange={(next) => setDragging(step(next))}
        onValueCommitted={(next) => {
          setDragging(null);
          const size = SIZES[step(next)];
          if (size && size !== value) onChange(size);
        }}
        className="flex-1 py-2 pointer-coarse:py-3"
      />
      <span aria-hidden className="text-lg font-semibold text-muted-foreground">
        A
      </span>
      <span className="w-20 shrink-0 text-sm text-muted-foreground tabular-nums" aria-hidden>
        {TEXT_SIZES[SIZES[index]]}
      </span>
    </div>
  );
}

/**
 * One setting: its name and what it's for on the left, its options on the
 * right (stacked when narrow). `setting` marks it for the landing page's
 * Customize panel, which opens at a setting (#157).
 */
function Row({
  id,
  setting,
  label,
  description,
  children,
}: {
  id: string;
  setting: string;
  label: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div
      data-setting={setting}
      className="grid scroll-mt-4 gap-3 border-t py-5 first:border-t-0 first:pt-0 @2xl/appearance:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @2xl/appearance:gap-8"
    >
      <div className="flex flex-col gap-0.5">
        <span id={id} className="text-sm font-medium">
          {label}
        </span>
        <span className="text-sm text-muted-foreground">{description}</span>
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-1">
      <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{title}</h3>
      <div className="flex flex-col">{children}</div>
    </section>
  );
}

/* ---------- The settings, one by one: the app's panel below shows them all, the landing page's Customize groups them its own way. ---------- */

const set =
  <K extends keyof Appearance>(key: K) =>
  (value: string) =>
    setAppearance({ [key]: value as Appearance[K] });

/** Light, dark or system (next-themes). "system" until mounted, so the first render matches the server. */
function useMode() {
  const { theme, setTheme } = useTheme();
  const mode = ((useMounted() && theme) || "system") as Mode;
  return [mode, setTheme] as const;
}

/**
 * A text size change resizes every card. The chosen ones' rings snap with
 * them; only picking another card slides a ring over.
 */
function useSnap() {
  const appearance = useAppearance();
  const [mode] = useMode();
  const [last, setLast] = useState({ appearance, mode, resized: false });
  if (last.appearance !== appearance || last.mode !== mode) {
    setLast({ appearance, mode, resized: last.appearance.textSize !== appearance.textSize });
  }
  return last.resized;
}

export function ModeSetting() {
  const [mode, setMode] = useMode();
  const snap = useSnap();
  const id = useId();
  return (
    <Row id={id} setting="mode" label="Mode" description="Light, dark, or whatever the device is set to.">
      <ChoiceCards name="mode" labelledBy={id} value={mode} onChange={setMode}>
        {keys(MODES).map((value) => (
          <ChoiceCard
            key={value}
            group="mode"
            value={value}
            snap={snap}
            checked={mode === value}
            label={MODES[value].label}
            description={MODES[value].description}
            preview={<ModePreview mode={value} />}
          />
        ))}
      </ChoiceCards>
    </Row>
  );
}

export function StyleSetting() {
  const { style } = useAppearance();
  const snap = useSnap();
  const id = useId();
  return (
    <Row id={id} setting="style" label="Style" description="Corners, spacing and density across the app.">
      <ChoiceCards name="style" labelledBy={id} value={style} onChange={set("style")}>
        {keys(STYLES).map((value) => (
          <ChoiceCard
            key={value}
            group="style"
            value={value}
            snap={snap}
            checked={style === value}
            label={STYLES[value].label}
            description={STYLES[value].description}
            preview={<StylePreview radius={STYLES[value].radius} />}
          />
        ))}
      </ChoiceCards>
    </Row>
  );
}

export function BaseColorSetting() {
  const { baseColor } = useAppearance();
  const id = useId();
  return (
    <Row
      id={id}
      setting="base"
      label="Base colour"
      description="The grays behind everything: backgrounds, borders, text."
    >
      <Swatches
        name="baseColor"
        labelledBy={id}
        value={baseColor}
        onChange={set("baseColor")}
        options={keys(BASE_COLORS).map((base) => ({
          value: base,
          label: BASE_COLORS[base].label,
          color: BASE_COLORS[base].swatch,
        }))}
      />
    </Row>
  );
}

export function ThemeSetting() {
  const appearance = useAppearance();
  const id = useId();
  return (
    <Row id={id} setting="theme" label="Theme" description="The accent: buttons, links and what's selected.">
      <Swatches
        name="theme"
        labelledBy={id}
        value={appearance.theme}
        onChange={set("theme")}
        options={keys(THEMES).map((theme) => ({
          value: theme,
          // Default is the base color's own darkest gray.
          label: theme === "default" ? `Default (${BASE_COLORS[appearance.baseColor].label})` : THEMES[theme].label,
          color: THEMES[theme].swatch ?? "var(--base-900)",
          lock: themeLock(theme, appearance.baseColor),
        }))}
      />
    </Row>
  );
}

export function ChartColorSetting() {
  const { chartColor } = useAppearance();
  const snap = useSnap();
  const id = useId();
  return (
    <Row id={id} setting="chart" label="Chart colours" description="The five colours charts and reports draw with.">
      <ChoiceCards name="chartColor" labelledBy={id} value={chartColor} onChange={set("chartColor")}>
        {keys(CHART_COLORS).map((chart) => (
          <ChoiceCard
            key={chart}
            group="chart"
            value={chart}
            snap={snap}
            checked={chartColor === chart}
            label={CHART_COLORS[chart].label}
            preview={
              <ChartPreview
                // The chosen one shows the live tokens (right for dark mode too).
                colors={
                  chart === chartColor ? [1, 2, 3, 4, 5].map((n) => `var(--chart-${n})`) : CHART_COLORS[chart].swatches
                }
              />
            }
          />
        ))}
      </ChoiceCards>
    </Row>
  );
}

export function HeadingFontSetting() {
  const { headingFont } = useAppearance();
  const id = useId();
  return (
    <Row id={id} setting="fonts" label="Heading font" description="Page titles and headings.">
      <FontSelect id={`${id}-select`} value={headingFont} onChange={set("headingFont")} />
    </Row>
  );
}

export function BodyFontSetting() {
  const { bodyFont } = useAppearance();
  const id = useId();
  return (
    <Row id={id} setting="body-font" label="Body font" description="Everything else: lists, forms, buttons.">
      <FontSelect id={`${id}-select`} value={bodyFont} onChange={set("bodyFont")} />
    </Row>
  );
}

export function TextSizeSetting() {
  const textSize = useAppearanceValue("textSize");
  const id = useId();
  return (
    <Row
      id={id}
      setting="text-size"
      label="Text size"
      description={
        textSize === "lg" || textSize === "xl" ? "Buttons grow too: easier to tap." : "Larger text makes buttons bigger too."
      }
    >
      <TextSizeSlider labelledBy={id} value={textSize} onChange={set("textSize")} />
    </Row>
  );
}

export function SidebarSetting() {
  const { sidebarSide } = useAppearance();
  const snap = useSnap();
  const id = useId();
  return (
    <Row id={id} setting="sidebar" label="Sidebar side" description="Where the menu sits. On phones it opens from this side.">
      <ChoiceCards name="sidebarSide" labelledBy={id} value={sidebarSide} onChange={set("sidebarSide")}>
        {keys(SIDEBAR_SIDES).map((side) => (
          <ChoiceCard
            key={side}
            group="sidebar"
            value={side}
            snap={snap}
            checked={sidebarSide === side}
            label={SIDEBAR_SIDES[side]}
            preview={<MiniApp surface="var(--background)" panel="var(--muted)" line="var(--border)" side={side} />}
          />
        ))}
      </ChoiceCards>
    </Row>
  );
}

/** Back to how the app looks out of the box, with an Undo. Off while nothing has been changed. */
export function ResetAppearanceButton({ className }: { className?: string }) {
  const appearance = useAppearance();
  const [mode, setMode] = useMode();
  const isDefault =
    keys(DEFAULT_APPEARANCE).every((key) => appearance[key] === DEFAULT_APPEARANCE[key]) && mode === "system";

  function reset() {
    const before = { appearance, mode };
    resetAppearance();
    setMode("system");
    toast("Appearance reset to the defaults.", {
      action: {
        label: "Undo",
        onClick: () => {
          setAppearance(before.appearance);
          setMode(before.mode);
        },
      },
    });
  }

  return (
    <Button
      variant="outline"
      size="sm"
      className={cn("pointer-coarse:h-10", className)}
      disabled={isDefault}
      onClick={reset}
    >
      <RotateCcw data-icon="inline-start" />
      Reset to defaults
    </Button>
  );
}

/**
 * How the whole app looks on this device (Settings → Appearance, #134). Every
 * option is shown, as a preview card, a swatch or a button, so nothing has to
 * be opened to be seen (fonts excepted). Each is a design token
 * (lib/appearance.ts → globals.css): a pick applies at once to every page,
 * here and in the device's other open tabs, so the app around this is the
 * live preview. Receipts keep their own look.
 */
export function AppearanceSettings() {
  return (
    <div className="@container/appearance flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-md text-sm text-muted-foreground">
          The look of the whole app on this device. Changes apply straight away; receipts always print the same.
        </p>
        <ResetAppearanceButton />
      </div>

      <Group title="Look">
        <ModeSetting />
        <StyleSetting />
      </Group>

      <Group title="Colour">
        <BaseColorSetting />
        <ThemeSetting />
        <ChartColorSetting />
      </Group>

      <Group title="Text">
        <HeadingFontSetting />
        <BodyFontSetting />
        <TextSizeSetting />
      </Group>

      <Group title="Layout">
        <SidebarSetting />
      </Group>
    </div>
  );
}
