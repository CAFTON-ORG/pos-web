import { fromMilli, toMilli } from "@/features/products/lib/quantity";
import type { Unit } from "@/features/products/types";
import type { SaleItem } from "@/features/register/types";

/**
 * Refund amounts, the same way pos-api works them out (sale.service.ts):
 * each item refunds its share of what was actually paid for it, after every
 * discount; refunding the last of an item returns whatever is left of it, so
 * the refunds of an item always add up to exactly what was paid.
 */

/** The item's unit, as far as a sale records it: its precision is how many decimals its quantity has. */
export function unitOf(item: SaleItem): Unit {
  const precision = item.quantity.split(".")[1]?.length ?? 0;
  return { id: item.unitSymbol, name: item.unitSymbol, symbol: item.unitSymbol, precision };
}

/** How much of the item can still be refunded, as a quantity string. */
export function refundableQuantity(item: SaleItem) {
  return fromMilli(toMilli(item.quantity) - toMilli(item.refundedQuantity), unitOf(item).precision);
}

/** Centavos refunded for `quantity` of the item (assumed valid and within what's left). */
export function refundAmount(item: SaleItem, quantity: string) {
  const milli = toMilli(quantity);
  if (milli <= 0) return 0;
  if (milli === toMilli(refundableQuantity(item))) return item.lineTotal - item.refundedAmount;
  // quantity × lineTotal ÷ bought, rounded half-up without floating point.
  const bought = toMilli(item.quantity);
  return Math.floor((2 * milli * item.lineTotal + bought) / (2 * bought));
}
