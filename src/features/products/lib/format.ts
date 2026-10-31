import type { Unit } from "../types";
import { toMilli } from "./quantity";

const peso = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP", minimumFractionDigits: 2 });
const number = (precision: number) =>
  new Intl.NumberFormat("en-PH", { minimumFractionDigits: precision, maximumFractionDigits: precision });

/** 14500 → "₱145.00". Money is always whole centavos. */
export const formatCentavos = (centavos: number) => peso.format(centavos / 100);

/** "₱145.00" or "₱145.00 – ₱165.00" for a set of variant prices. */
export function formatPriceRange(prices: number[]) {
  if (prices.length === 0) return "—";
  const low = Math.min(...prices);
  const high = Math.max(...prices);
  return low === high ? formatCentavos(low) : `${formatCentavos(low)} – ${formatCentavos(high)}`;
}

/** ("182.50", m) → "182.50 m"; ("1200", g) → "1,200 g". */
export function formatQuantity(quantity: string, unit: Unit) {
  return `${number(unit.precision).format(toMilli(quantity) / 1000)} ${unit.symbol}`;
}

/** "+20 pc", "-2.500 kg" — movements keep their sign. */
export function formatSignedQuantity(quantity: string, unit: Unit) {
  const milli = toMilli(quantity);
  const sign = milli > 0 ? "+" : milli < 0 ? "−" : "";
  return `${sign}${number(unit.precision).format(Math.abs(milli) / 1000)} ${unit.symbol}`;
}

/** "₱145.00" form value → 14500. Null when blank. */
export function pesosToCentavos(value: string): number | null {
  const trimmed = value.trim().replace(/,/g, "");
  if (!trimmed) return null;
  const [whole, fraction = ""] = trimmed.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0").slice(0, 2));
}

/** 14500 → "145.00" for editing. */
export function centavosToPesos(centavos: number | null | undefined) {
  if (centavos === null || centavos === undefined) return "";
  return (centavos / 100).toFixed(2);
}

export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });
}
