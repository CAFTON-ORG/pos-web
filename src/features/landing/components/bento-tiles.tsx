"use client";

import { useState, useSyncExternalStore, type CSSProperties } from "react";
import { useTheme } from "next-themes";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  BASE_COLORS,
  CHART_COLORS,
  STYLES,
  THEMES,
  themeLock,
  type ChartColor,
  type SidebarSide,
  type Style,
  type Theme,
} from "@/lib/appearance";
import { useAppearance } from "@/lib/appearance-store";
import { SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";

const keys = <T extends object>(record: T) => Object.keys(record) as (keyof T & string)[];

const noop = () => () => {};
/**
 * The page's mode once it's known in the browser. A tile that previews a
 * theme or chart color scopes its preview to it (`.light` / `.dark` in
 * globals.css); before that, the preview just follows the page.
 */
function useScope() {
  const { resolvedTheme } = useTheme();
  const mounted = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  return mounted && (resolvedTheme === "dark" ? "dark" : "light");
}

/** The demo's own picker: small chips, one chosen. */
function Chips<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; disabled?: boolean; style?: CSSProperties; className?: string }[];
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
          className={o.className}
          aria-label={o.className ? o.label : undefined}
          title={o.className ? o.label : undefined}
        >
          {o.className ? null : o.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

/* ---------- Styles ---------- */

/** How each style draws a small form, for this preview only (the app's are tokens in globals.css). */
const STYLE_PREVIEW: Record<Style, { pad: number; gap: number; filled?: boolean; upper?: boolean; shadow?: boolean }> = {
  vega: { pad: 16, gap: 12 },
  nova: { pad: 12, gap: 8 },
  maia: { pad: 20, gap: 14 },
  lyra: { pad: 14, gap: 10 },
  mira: { pad: 10, gap: 6 },
  luma: { pad: 18, gap: 12, shadow: true },
  sera: { pad: 20, gap: 14, upper: true },
  rhea: { pad: 16, gap: 12, filled: true },
};

/** The eight styles, each drawing the same small form: corners, density, filled or outlined fields. */
export function StylesTile() {
  const [style, setStyle] = useState<Style>(useAppearance().style);
  const { radius } = STYLES[style];
  const { pad, gap, filled, upper, shadow } = STYLE_PREVIEW[style];
  const control = { borderRadius: Math.min(radius, 99) };
  const field = cn("flex h-9 items-center px-3 text-sm", filled ? "bg-muted" : "border bg-background");
  const label = cn("text-xs text-muted-foreground", upper && "tracking-wider uppercase");
  return (
    <div className="flex flex-col gap-4">
      <Chips
        label="Style"
        value={style}
        onChange={setStyle}
        options={keys(STYLES).map((s) => ({ value: s, label: STYLES[s].label }))}
      />
      <div className="flex h-56 items-center justify-center rounded-2xl bg-muted/60 p-4">
        <motion.div
          layout
          transition={SPRING}
          className={cn("flex w-full max-w-64 flex-col border bg-card", shadow ? "shadow-lg" : "shadow-xs")}
          style={{ borderRadius: Math.min(radius, 24), padding: pad, gap }}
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
              "flex h-9 items-center justify-center bg-primary text-sm font-medium text-primary-foreground",
              upper && "tracking-wider uppercase",
            )}
            style={control}
          >
            Save
          </span>
        </motion.div>
      </div>
    </div>
  );
}

/* ---------- Theme colors ---------- */

/** The theme's color on a chosen nav item, a button and a switch. */
export function ThemeTile() {
  const appearance = useAppearance();
  const [theme, setTheme] = useState<Theme>(appearance.theme);
  const scope = useScope();
  return (
    <div className="flex flex-col gap-4">
      <Chips
        label="Theme"
        value={theme}
        onChange={setTheme}
        options={keys(THEMES).map((t) => ({
          value: t,
          label: t === "default" ? `Default (${BASE_COLORS[appearance.baseColor].label})` : THEMES[t].label,
          disabled: !!themeLock(t, appearance.baseColor),
          style: { background: THEMES[t].swatch ?? "var(--base-900)" },
          className:
            "size-7 min-w-0 rounded-full p-0 ring-offset-2 ring-offset-background hover:opacity-90 aria-pressed:ring-2 aria-pressed:ring-ring",
        }))}
      />
      <div
        className={cn("flex h-56 flex-col gap-3 rounded-2xl bg-muted/60 p-4 text-foreground", scope || undefined)}
        data-accent={scope ? theme : undefined}
      >
        <div className="flex flex-col gap-1 rounded-xl border bg-sidebar p-2 text-sm text-sidebar-foreground">
          {["Dashboard", "Register", "Sales"].map((item) => (
            <span
              key={item}
              className={cn(
                "rounded-lg px-2.5 py-1.5",
                item === "Register" && "bg-sidebar-accent font-medium text-sidebar-accent-foreground",
              )}
            >
              {item}
            </span>
          ))}
        </div>
        <div className="mt-auto flex items-center justify-between gap-3">
          <Button size="sm" tabIndex={-1}>
            Charge ₱460.00
          </Button>
          <span className="flex items-center gap-2 text-sm">
            Print receipt
            <Switch checked tabIndex={-1} aria-label="Print receipt (example)" />
          </span>
        </div>
      </div>
    </div>
  );
}

/* ---------- Chart colors ---------- */

const CATEGORY_SALES = [
  { label: "Coffee", value: 8940 },
  { label: "Meals", value: 4120 },
  { label: "Non-coffee", value: 3180 },
  { label: "Pastries", value: 2760 },
  { label: "Add-ons", value: 1240 },
];
const TOP = Math.max(...CATEGORY_SALES.map((c) => c.value));

/** Sales by category in each palette: the five colors charts and reports draw with. */
export function ChartTile() {
  const appearance = useAppearance();
  const [chart, setChart] = useState<ChartColor>(appearance.chartColor);
  const scope = useScope();
  return (
    <div className="flex flex-col gap-4">
      <Chips
        label="Chart colors"
        value={chart}
        onChange={setChart}
        options={keys(CHART_COLORS).map((c) => ({ value: c, label: CHART_COLORS[c].label }))}
      />
      <figure
        className={cn("flex h-56 flex-col gap-2 rounded-2xl bg-muted/60 p-4 text-foreground", scope || undefined)}
        data-accent={scope ? appearance.theme : undefined}
        data-chart={scope ? chart : undefined}
      >
        <figcaption className="text-xs text-muted-foreground">Sales by category, today (example)</figcaption>
        <div className="flex min-h-0 flex-1 items-end gap-2">
          {CATEGORY_SALES.map((c, i) => (
            <div key={c.label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
              <span className="text-[10px] text-muted-foreground tabular-nums">
                ₱{c.value.toLocaleString("en-PH")}
              </span>
              <span
                className="w-full rounded-t-md transition-colors"
                style={{ height: `${(c.value / TOP) * 70}%`, background: `var(--chart-${i + 1})` }}
              />
              <span className="w-full truncate text-center text-[10px] text-muted-foreground">{c.label}</span>
            </div>
          ))}
        </div>
      </figure>
    </div>
  );
}

/* ---------- Sidebar side ---------- */

/** Left or right: where the menu sits, in a tiny app window. */
export function SidebarTile() {
  const [side, setSide] = useState<SidebarSide>(useAppearance().sidebarSide);
  return (
    <div className="flex flex-col gap-4">
      <Chips
        label="Sidebar side"
        value={side}
        onChange={setSide}
        options={[
          { value: "left", label: "Left" },
          { value: "right", label: "Right" },
        ]}
      />
      <div
        aria-hidden
        className={cn("flex h-56 gap-2 rounded-2xl bg-muted/60 p-3", side === "right" && "flex-row-reverse")}
      >
        <motion.span
          layout
          transition={SPRING}
          className="flex w-1/3 flex-col gap-2 rounded-xl border bg-sidebar p-2.5"
        >
          <span className="h-2 w-3/4 rounded-full bg-primary" />
          {[80, 65, 70, 50].map((w, i) => (
            <span key={i} className="h-2 rounded-full bg-sidebar-foreground/15" style={{ width: `${w}%` }} />
          ))}
        </motion.span>
        <motion.span layout transition={SPRING} className="flex flex-1 flex-col gap-2 rounded-xl border bg-card p-2.5">
          <span className="h-2.5 w-1/2 rounded-full bg-foreground/20" />
          <span className="grid flex-1 grid-cols-2 gap-2">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="rounded-lg bg-muted" />
            ))}
          </span>
        </motion.span>
      </div>
    </div>
  );
}
