/**
 * How the app looks on this device: the single source of truth for the
 * customization panel (Settings → This device), the pre-paint script and
 * globals.css. Each choice is a data attribute on <html> that globals.css turns
 * into design tokens (colors, radius, spacing, fonts), so every page and
 * component follows it without its own theme code. Light/dark mode stays with
 * next-themes. Saved in the browser (like the printer settings), so each
 * counter can have its own.
 *
 * No hooks here, so the root layout (a Server Component) can import the script.
 */

/**
 * shadcn/ui's styles, as tokens over the components (built in Rhea): corner
 * radius, density (`--spacing`), how fields and cards are drawn. `radius` is
 * the button corner in px, for the picker's preview only.
 */
export const STYLES = {
  vega: { label: "Vega", description: "The classic shadcn look", radius: 8 },
  nova: { label: "Nova", description: "Compact, with less padding", radius: 10 },
  maia: { label: "Maia", description: "Soft and rounded, generous spacing", radius: 99 },
  lyra: { label: "Lyra", description: "Boxy and sharp", radius: 0 },
  mira: { label: "Mira", description: "Dense, for busy screens", radius: 6 },
  luma: { label: "Luma", description: "Pill shapes and soft shadows", radius: 99 },
  sera: { label: "Sera", description: "Sharp and airy, uppercase labels", radius: 0 },
  rhea: { label: "Rhea", description: "Rounded, with filled fields", radius: 14 },
} as const;
export type Style = keyof typeof STYLES;

/** The gray scale behind every neutral surface, text and border. `swatch` is its 500, for the picker. */
export const BASE_COLORS = {
  neutral: { label: "Neutral", swatch: "oklch(0.556 0 0)" },
  gray: { label: "Gray", swatch: "oklch(0.551 0.027 264.364)" },
  zinc: { label: "Zinc", swatch: "oklch(0.552 0.016 285.938)" },
  stone: { label: "Stone", swatch: "oklch(0.553 0.013 58.071)" },
  slate: { label: "Slate", swatch: "oklch(0.554 0.046 257.417)" },
} as const;
export type BaseColor = keyof typeof BASE_COLORS;

/**
 * The primary color: buttons, links, switches, focus rings, the current page.
 * Default is the base color's own darkest gray. `swatch` is the light-mode color.
 */
export const THEMES = {
  default: { label: "Default", swatch: null },
  neutral: { label: "Neutral", swatch: "oklch(0.205 0 0)" },
  red: { label: "Red", swatch: "oklch(0.577 0.245 27.325)" },
  rose: { label: "Rose", swatch: "oklch(0.514 0.222 16.935)" },
  orange: { label: "Orange", swatch: "oklch(0.553 0.195 38.402)" },
  green: { label: "Green", swatch: "oklch(0.527 0.154 150.069)" },
  blue: { label: "Blue", swatch: "oklch(0.546 0.245 262.881)" },
  yellow: { label: "Yellow", swatch: "oklch(0.554 0.135 66.442)" },
  violet: { label: "Violet", swatch: "oklch(0.541 0.281 293.009)" },
  indigo: { label: "Indigo", swatch: "oklch(0.511 0.262 276.966)" },
} as const;
export type Theme = keyof typeof THEMES;

/**
 * Why a theme can't be picked with this base color, or null when it can.
 * Neutral is a pure gray, which clashes with a tinted base; Default already
 * gives that base's own gray.
 */
export function themeLock(theme: Theme, baseColor: BaseColor): string | null {
  if (theme === "neutral" && baseColor !== "neutral")
    return `Only with the Neutral base color. Default gives ${BASE_COLORS[baseColor].label}'s own gray.`;
  return null;
}

/** The five chart colors. Default is the categorical set; the rest are shades of one hue (light-mode swatches). */
export const CHART_COLORS = {
  default: { label: "Default", swatches: ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4"] },
  neutral: {
    label: "Neutral",
    swatches: ["oklch(0.439 0 0)", "oklch(0.708 0 0)", "oklch(0.269 0 0)", "oklch(0.556 0 0)", "oklch(0.205 0 0)"],
  },
  blue: {
    label: "Blue",
    swatches: [
      "oklch(0.546 0.245 262.881)",
      "oklch(0.707 0.165 254.624)",
      "oklch(0.424 0.199 265.638)",
      "oklch(0.623 0.214 259.815)",
      "oklch(0.379 0.146 265.522)",
    ],
  },
  green: {
    label: "Green",
    swatches: [
      "oklch(0.627 0.194 149.214)",
      "oklch(0.792 0.209 151.711)",
      "oklch(0.448 0.119 151.328)",
      "oklch(0.723 0.219 149.579)",
      "oklch(0.393 0.095 152.535)",
    ],
  },
  orange: {
    label: "Orange",
    swatches: [
      "oklch(0.646 0.222 41.116)",
      "oklch(0.75 0.183 55.934)",
      "oklch(0.47 0.157 37.304)",
      "oklch(0.705 0.213 47.604)",
      "oklch(0.408 0.123 38.172)",
    ],
  },
  red: {
    label: "Red",
    swatches: [
      "oklch(0.577 0.245 27.325)",
      "oklch(0.704 0.191 22.216)",
      "oklch(0.444 0.177 26.899)",
      "oklch(0.637 0.237 25.331)",
      "oklch(0.396 0.141 25.723)",
    ],
  },
  violet: {
    label: "Violet",
    swatches: [
      "oklch(0.541 0.281 293.009)",
      "oklch(0.702 0.183 293.541)",
      "oklch(0.432 0.232 292.759)",
      "oklch(0.606 0.25 292.717)",
      "oklch(0.38 0.189 293.745)",
    ],
  },
} as const;
export type ChartColor = keyof typeof CHART_COLORS;

/** Heading and body fonts, each a next/font CSS variable from the root layout. */
export const FONTS = {
  inter: { label: "Inter", variable: "var(--font-inter)" },
  geist: { label: "Geist", variable: "var(--font-geist-sans)" },
  "plus-jakarta-sans": { label: "Plus Jakarta Sans", variable: "var(--font-plus-jakarta-sans)" },
  "dm-sans": { label: "DM Sans", variable: "var(--font-dm-sans)" },
  manrope: { label: "Manrope", variable: "var(--font-manrope)" },
  outfit: { label: "Outfit", variable: "var(--font-outfit)" },
  "space-grotesk": { label: "Space Grotesk", variable: "var(--font-space-grotesk)" },
} as const;
export type Font = keyof typeof FONTS;

export const TEXT_SIZES = { sm: "Small", md: "Default", lg: "Large", xl: "Extra large" } as const;
export type TextSize = keyof typeof TEXT_SIZES;

export const SIDEBAR_SIDES = { left: "Left", right: "Right" } as const;
export type SidebarSide = keyof typeof SIDEBAR_SIDES;

export type Appearance = {
  style: Style;
  baseColor: BaseColor;
  theme: Theme;
  chartColor: ChartColor;
  headingFont: Font;
  bodyFont: Font;
  textSize: TextSize;
  sidebarSide: SidebarSide;
};

/** What the app has always looked like: nobody's look changes until they pick something. */
export const DEFAULT_APPEARANCE: Appearance = {
  style: "rhea",
  baseColor: "neutral",
  theme: "default",
  chartColor: "default",
  headingFont: "dm-sans",
  bodyFont: "dm-sans",
  textSize: "md",
  sidebarSide: "left",
};

/**
 * The mode (light, dark or system) for someone who hasn't picked one: light,
 * whatever the device's own setting. Picking System in Settings still follows
 * the device. next-themes keeps the mode, so it isn't part of `Appearance`.
 */
export const DEFAULT_MODE = "light";

export const APPEARANCE_KEY = "cafton.appearance";

const ALLOWED: { [K in keyof Appearance]: Record<Appearance[K], unknown> } = {
  style: STYLES,
  baseColor: BASE_COLORS,
  theme: THEMES,
  chartColor: CHART_COLORS,
  headingFont: FONTS,
  bodyFont: FONTS,
  textSize: TEXT_SIZES,
  sidebarSide: SIDEBAR_SIDES,
};

/** The earlier version saved `font` (one for everything) and `accent` (where Default was "neutral"). */
function upgrade(saved: Record<string, unknown>): Record<string, unknown> {
  const { font, accent, ...rest } = saved;
  return {
    headingFont: font,
    bodyFont: font,
    theme: accent === "neutral" ? "default" : accent,
    ...rest,
  };
}

/** A saved value as an Appearance: anything unknown, missing or no longer allowed falls back to the default. */
export function parseAppearance(raw: string | null): Appearance {
  let saved: Record<string, unknown> = {};
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (parsed && typeof parsed === "object") saved = upgrade(parsed as Record<string, unknown>);
  } catch {
    // A corrupt value: the defaults.
  }
  const pick = <K extends keyof Appearance>(key: K): Appearance[K] => {
    const value = saved[key];
    return typeof value === "string" && Object.hasOwn(ALLOWED[key], value)
      ? (value as Appearance[K])
      : DEFAULT_APPEARANCE[key];
  };
  const appearance = Object.fromEntries(
    (Object.keys(DEFAULT_APPEARANCE) as (keyof Appearance)[]).map((key) => [key, pick(key)]),
  ) as Appearance;
  return normalizeAppearance(appearance);
}

/** Drops a theme its base color doesn't allow (e.g. after the base color changed). */
export function normalizeAppearance(appearance: Appearance): Appearance {
  return themeLock(appearance.theme, appearance.baseColor) ? { ...appearance, theme: "default" } : appearance;
}

/** The attributes on <html> that globals.css reads (the sidebar side is read by the layout instead). */
export const APPEARANCE_ATTRIBUTES = {
  style: "data-style",
  baseColor: "data-base",
  theme: "data-accent",
  chartColor: "data-chart",
  headingFont: "data-font-heading",
  bodyFont: "data-font-body",
  textSize: "data-text-size",
} as const satisfies Partial<Record<keyof Appearance, string>>;

export function applyAppearance(appearance: Appearance, root: HTMLElement = document.documentElement) {
  for (const [key, attribute] of Object.entries(APPEARANCE_ATTRIBUTES)) {
    root.setAttribute(attribute, appearance[key as keyof typeof APPEARANCE_ATTRIBUTES]);
  }
}

/**
 * Runs in <head> before the page paints, so it never shows the default look
 * first. A copy of parseAppearance + applyAppearance in plain ES5 (it runs
 * before any bundle), checked against the same allowed values.
 */
export const APPEARANCE_SCRIPT = `(function(){try{var a={};try{a=JSON.parse(localStorage.getItem(${JSON.stringify(APPEARANCE_KEY)})||"{}")||{}}catch(e){}if(typeof a!=="object")a={};var o=${JSON.stringify(
  Object.fromEntries(
    Object.keys(APPEARANCE_ATTRIBUTES).map((key) => [key, Object.keys(ALLOWED[key as keyof Appearance])]),
  ),
)},n=${JSON.stringify(APPEARANCE_ATTRIBUTES)},d=${JSON.stringify(DEFAULT_APPEARANCE)},r=document.documentElement;if(a.headingFont===undefined)a.headingFont=a.font;if(a.bodyFont===undefined)a.bodyFont=a.font;if(a.theme===undefined)a.theme=a.accent==="neutral"?"default":a.accent;var p={};for(var k in n){p[k]=typeof a[k]==="string"&&o[k].indexOf(a[k])>=0?a[k]:d[k]}if(p.theme==="neutral"&&p.baseColor!=="neutral")p.theme="default";for(k in n)r.setAttribute(n[k],p[k])}catch(e){}})();`;
