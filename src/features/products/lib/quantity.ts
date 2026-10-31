import type { Unit } from "../types";

/**
 * Quantities travel as strings and are compared as whole thousandths
 * ("milli-units"), so 0.1 + 0.2 never drifts. Three decimals is the most any
 * unit allows, and nine whole digits fit (`Decimal(12, 3)` in pos-api).
 */

const SCALE = 1000;
const QUANTITY_PATTERN = /^-?\d{1,9}(\.\d{1,3})?$/;

export function isQuantity(value: string) {
  return QUANTITY_PATTERN.test(value.trim());
}

/** "1.5" → 1500. Call only on strings that pass `isQuantity`. */
export function toMilli(value: string): number {
  const trimmed = value.trim();
  const negative = trimmed.startsWith("-");
  const [whole, fraction = ""] = trimmed.replace("-", "").split(".");
  const milli = Number(whole) * SCALE + Number(fraction.padEnd(3, "0"));
  return negative ? -milli : milli;
}

/** 1500 at precision 3 → "1.500"; at precision 0 → "2" (rounded half-up). */
export function fromMilli(milli: number, precision: number): string {
  const step = 10 ** (3 - precision);
  const rounded = Math.round(milli / step) * step;
  const sign = rounded < 0 ? "-" : "";
  const abs = Math.abs(rounded);
  const whole = Math.floor(abs / SCALE);
  if (precision === 0) return `${sign}${whole}`;
  const fraction = String(abs % SCALE).padStart(3, "0").slice(0, precision);
  return `${sign}${whole}.${fraction}`;
}

export function decimalPlaces(value: string) {
  const fraction = value.trim().split(".")[1];
  return fraction ? fraction.length : 0;
}

/** Null when fine; otherwise the message to show under the field. */
export function quantityError(value: string, unit: Unit, { allowZero = true, allowNegative = false } = {}) {
  if (!isQuantity(value)) return "Enter a number, like 12 or 1.5.";
  if (decimalPlaces(value) > unit.precision) {
    return unit.precision === 0
      ? `${unit.name} is counted in whole numbers.`
      : `Use at most ${unit.precision} decimal places for ${unit.symbol}.`;
  }
  const milli = toMilli(value);
  if (!allowNegative && milli < 0) return "Can't be negative.";
  if (!allowZero && milli === 0) return "Must be more than zero.";
  return null;
}

/** quantity × cost per unit → centavos, half-up. */
export function stockValue(quantity: string, costPerUnit: number) {
  return Math.round((toMilli(quantity) * costPerUnit) / SCALE);
}
