"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { motion } from "motion/react";
import { Kbd } from "@/components/ui/kbd";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  BASE_COLORS,
  CHART_COLORS,
  FONTS,
  STYLES,
  TEXT_SIZES,
  THEMES,
  themeLock,
  type ChartColor,
  type Font,
  type SidebarSide,
  type Style,
  type TextSize,
  type Theme,
} from "@/lib/appearance";
import { useAppearance } from "@/lib/appearance-store";
import { SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { ReducedMotionRow } from "./customize-panel";
import { LightDarkTile } from "./light-dark-tile";

/*
 * The four customization cards' demos (#154). Each demo is local to its card:
 * it starts from this device's settings and changes only its own preview.
 * Setting it for real is the card's Customize link.
 */

const keys = <T extends object>(record: T) => Object.keys(record) as (keyof T & string)[];

/** A demo's own picker: small chips, one chosen. */
function Chips<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; disabled?: boolean; style?: CSSProperties; swatch?: boolean }[];
}) {
  return (
    <ToggleGroup
      variant="outline"
      size="sm"
      spacing={1}
      aria-label={label}
      value={[value]}
      onValueChange={(next) => next[0] && onChange(next[0] as T)}
      className="flex-wrap"
    >
      {options.map((o) => (
        <ToggleGroupItem
          key={o.value}
          value={o.value}
          disabled={o.disabled}
          style={o.style}
          className={cn(
            o.swatch &&
              "size-7 min-w-0 rounded-full p-0 ring-offset-2 ring-offset-background hover:opacity-90 aria-pressed:ring-2 aria-pressed:ring-ring",
          )}
          aria-label={o.swatch ? o.label : undefined}
          title={o.swatch ? o.label : undefined}
        >
          {o.swatch ? null : o.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

function Picker({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span aria-hidden className="text-xs font-medium text-muted-foreground">
        {label}
      </span>
      {children}
    </div>
  );
}

/* ---------- 1. Themes and appearance ---------- */

/** The light/dark comparison, in a theme and a chart palette picked here. */
export function ThemeDemo() {
  const appearance = useAppearance();
  const [theme, setTheme] = useState<Theme>(appearance.theme);
  const [chart, setChart] = useState<ChartColor>(appearance.chartColor);
  return (
    <div className="flex flex-col gap-4">
      <LightDarkTile theme={theme} chartColor={chart} />
      <div className="flex flex-col gap-3">
        <Picker label="Theme">
          <Chips
            label="Theme"
            value={theme}
            onChange={setTheme}
            options={keys(THEMES).map((t) => ({
              value: t,
              label: t === "default" ? `Default (${BASE_COLORS[appearance.baseColor].label})` : THEMES[t].label,
              disabled: !!themeLock(t, appearance.baseColor),
              style: { background: THEMES[t].swatch ?? "var(--base-900)" },
              swatch: true,
            }))}
          />
        </Picker>
        <Picker label="Chart colors">
          <Chips
            label="Chart colors"
            value={chart}
            onChange={setChart}
            options={keys(CHART_COLORS).map((c) => ({ value: c, label: CHART_COLORS[c].label }))}
          />
        </Picker>
      </div>
    </div>
  );
}

/* ---------- 2. Typography ---------- */

const FONT_OPTIONS = keys(FONTS).map((font) => ({
  value: font,
  label: FONTS[font].label,
  style: { fontFamily: FONTS[font].variable },
}));

/** A dashboard card set in a heading and a body font picked here. */
export function TypographyDemo() {
  const appearance = useAppearance();
  const [heading, setHeading] = useState<Font>(appearance.headingFont);
  const [body, setBody] = useState<Font>(appearance.bodyFont);
  return (
    <div className="flex flex-col gap-4">
      <div
        aria-hidden
        className="flex h-64 flex-col justify-center gap-3 rounded-2xl bg-muted/60 p-5"
        style={{ fontFamily: FONTS[body].variable }}
      >
        <div className="flex flex-col gap-2 rounded-xl border bg-card p-4 shadow-xs">
          <span className="text-xs text-muted-foreground">Business reports · this month</span>
          <span
            className="text-2xl leading-tight font-semibold tracking-tight"
            style={{ fontFamily: FONTS[heading].variable }}
          >
            Gross profit is up 8%
          </span>
          <span className="text-sm text-pretty text-muted-foreground">
            Sales of ₱412,600 against a cost of goods of ₱236,180. Coffee leads, pastries close behind.
          </span>
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <Picker label="Headings">
          <Chips label="Heading font" value={heading} onChange={setHeading} options={FONT_OPTIONS} />
        </Picker>
        <Picker label="Body">
          <Chips label="Body font" value={body} onChange={setBody} options={FONT_OPTIONS} />
        </Picker>
      </div>
    </div>
  );
}

/* ---------- 3. Layout ---------- */

/** How each style draws a small form, for this preview only (the app's are tokens in globals.css). */
const STYLE_PREVIEW: Record<Style, { pad: number; gap: number; filled?: boolean; upper?: boolean; shadow?: boolean }> = {
  vega: { pad: 14, gap: 8 },
  nova: { pad: 10, gap: 6 },
  maia: { pad: 16, gap: 10 },
  lyra: { pad: 12, gap: 8 },
  mira: { pad: 8, gap: 5 },
  luma: { pad: 14, gap: 8, shadow: true },
  sera: { pad: 16, gap: 10, upper: true },
  rhea: { pad: 14, gap: 8, filled: true },
};

/** A small app window: the menu on the side picked here, and a form in the style picked here. */
export function LayoutDemo() {
  const appearance = useAppearance();
  const [style, setStyle] = useState<Style>(appearance.style);
  const [side, setSide] = useState<SidebarSide>(appearance.sidebarSide);
  const { radius } = STYLES[style];
  const { pad, gap, filled, upper, shadow } = STYLE_PREVIEW[style];
  const control = { borderRadius: Math.min(radius, 99) };
  const field = cn("flex h-8 items-center px-2.5 text-xs", filled ? "bg-muted" : "border bg-background");
  const label = cn("text-[11px] text-muted-foreground", upper && "tracking-wider uppercase");
  return (
    <div className="flex flex-col gap-4">
      <div
        aria-hidden
        className={cn("flex h-64 gap-2 rounded-2xl bg-muted/60 p-3", side === "right" && "flex-row-reverse")}
      >
        <motion.span layout transition={SPRING} className="flex w-1/4 flex-col gap-2 rounded-xl border bg-sidebar p-2.5">
          <span className="h-2 w-3/4 rounded-full bg-primary" />
          {[80, 65, 70, 50].map((w, i) => (
            <span key={i} className="h-2 rounded-full bg-sidebar-foreground/15" style={{ width: `${w}%` }} />
          ))}
        </motion.span>
        <motion.span layout transition={SPRING} className="flex min-w-0 flex-1 items-center justify-center">
          <motion.span
            layout
            transition={SPRING}
            className={cn("flex w-full max-w-56 flex-col border bg-card", shadow ? "shadow-lg" : "shadow-xs")}
            style={{ borderRadius: Math.min(radius, 20), padding: pad, gap }}
          >
            <span className={cn("text-sm font-semibold", upper && "tracking-wider uppercase")}>New product</span>
            <span className={label}>Name</span>
            <span className={field} style={control}>
              Iced Spanish Latte
            </span>
            <span className={label}>Price</span>
            <span className={field} style={control}>
              ₱165.00
            </span>
            <span
              className={cn(
                "flex h-8 items-center justify-center bg-primary text-xs font-medium text-primary-foreground",
                upper && "tracking-wider uppercase",
              )}
              style={control}
            >
              Save
            </span>
          </motion.span>
        </motion.span>
      </div>
      <div className="flex flex-col gap-3">
        <Picker label="Style">
          <Chips
            label="Style"
            value={style}
            onChange={setStyle}
            options={keys(STYLES).map((s) => ({ value: s, label: STYLES[s].label }))}
          />
        </Picker>
        <Picker label="Sidebar">
          <Chips
            label="Sidebar side"
            value={side}
            onChange={setSide}
            options={[
              { value: "left", label: "Left" },
              { value: "right", label: "Right" },
            ]}
          />
        </Picker>
      </div>
    </div>
  );
}

/* ---------- 4. Accessibility ---------- */

/** The sizes' root font sizes, in px (globals.css). */
const SIZE_PX: Record<TextSize, number> = { sm: 15, md: 16, lg: 18, xl: 20 };

/**
 * A line of the Register at a text size picked here: text, spacing and the
 * button grow together. Then the reduced-motion preview (for this visit,
 * the whole page) and how to get around by keyboard.
 */
export function AccessibilityDemo() {
  const appearance = useAppearance();
  const [size, setSize] = useState<TextSize>(appearance.textSize);
  return (
    <div className="flex flex-col gap-4">
      <div aria-hidden className="flex h-64 flex-col justify-center rounded-2xl bg-muted/60 p-5">
        {/* In em, from this demo's own font size: the page's text size stays as it is. */}
        <div
          className="flex flex-col gap-[0.75em] rounded-xl border bg-card p-[1em] shadow-xs transition-[font-size] duration-200 motion-reduce:transition-none"
          style={{ fontSize: SIZE_PX[size] }}
        >
          <span className="flex items-baseline justify-between gap-[0.75em]">
            <span className="font-medium">Iced Spanish Latte × 2</span>
            <span className="tabular-nums">₱330.00</span>
          </span>
          <span className="flex items-baseline justify-between gap-[0.75em] text-[0.875em] text-muted-foreground">
            <span>VAT included</span>
            <span className="tabular-nums">₱35.36</span>
          </span>
          <span className="flex h-[2.5em] items-center justify-center rounded-[0.6em] bg-primary text-[0.9em] font-medium text-primary-foreground">
            Charge ₱330.00
          </span>
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <Picker label="Text size">
          <Chips
            label="Text size"
            value={size}
            onChange={setSize}
            options={keys(TEXT_SIZES).map((s) => ({ value: s, label: TEXT_SIZES[s] }))}
          />
        </Picker>
        <div className="@container/appearance [&>[data-setting]]:border-t-0 [&>[data-setting]]:py-0">
          <ReducedMotionRow />
        </div>
        <p className="text-sm text-pretty text-muted-foreground">
          <Kbd>Tab</Kbd> moves to the next control and <Kbd>Enter</Kbd> or <Kbd>Space</Kbd> presses it. The control
          you&apos;re on always shows a ring.
        </p>
      </div>
    </div>
  );
}

