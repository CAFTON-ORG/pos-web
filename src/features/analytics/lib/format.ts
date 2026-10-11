const peso = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP", maximumFractionDigits: 0 });
const pesoCents = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP", maximumFractionDigits: 2 });
const compact = new Intl.NumberFormat("en-PH", { notation: "compact", maximumFractionDigits: 1 });

/** ₱24,310 */
export const formatPeso = (value: number) => peso.format(value);

/** ₱212.35 — for averages, where centavos matter. */
export const formatPesoCents = (value: number) => pesoCents.format(value);

/** ₱24.3K — axis ticks only. */
export const formatPesoCompact = (value: number) => `₱${compact.format(value)}`;

export const formatCount = (value: number) => value.toLocaleString("en-PH");

/** "Oct 4" from "2026-10-04". Parsed as local date, not UTC midnight. */
export function formatShortDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-PH", { month: "short", day: "numeric" });
}

/** "Sat, Oct 4, 2026" — tooltips and tables. */
export function formatLongDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-PH", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** 12 → "12 PM", 8 → "8 AM". */
export function formatHour(hour: number) {
  const suffix = hour < 12 ? "AM" : "PM";
  const h = hour % 12 === 0 ? 12 : hour % 12;
  return `${h} ${suffix}`;
}

/** Percent change from `previous` to `value`, or null when there's no baseline. */
export function percentChange(value: number, previous: number) {
  if (!previous) return null;
  return ((value - previous) / previous) * 100;
}
