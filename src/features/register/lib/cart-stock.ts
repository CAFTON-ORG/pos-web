import { isQuantity, toMilli } from "@/features/products/lib/quantity";
import type { Product } from "@/features/products/types";
import type { CartLine } from "../types";

/** More of this line than is on hand. Never true for untracked items or a quantity still being typed. */
export const lineShort = (line: CartLine) =>
  line.onHand !== null && isQuantity(line.quantity) && toMilli(line.quantity) > toMilli(line.onHand);

/**
 * The cart against what the catalog says now, by product id (null: the
 * product is gone). Lines whose product or variant can't be sold anymore are
 * dropped; the rest take the current stock and price. Products not in
 * `fresh` (not loaded yet) are left as they are.
 */
export function applyCatalog(lines: CartLine[], fresh: Map<string, Product | null>) {
  const removed: CartLine[] = [];
  const repriced: CartLine[] = [];
  let changed = false;

  const next = lines.flatMap((line) => {
    if (!fresh.has(line.productId)) return [line];
    const product = fresh.get(line.productId);
    const variant = product?.variants.find((v) => v.id === line.variantId);
    if (!product || product.status !== "ACTIVE" || !variant || variant.status !== "ACTIVE") {
      removed.push(line);
      changed = true;
      return [];
    }
    const onHand = variant.stock?.quantity ?? null;
    // The modifiers' current prices too; one no longer offered keeps its old price (pos-api will say so at checkout).
    const offered = (product.modifierGroups ?? []).flatMap((g) => g.modifiers);
    const modifiers = line.modifiers.map((m) => {
      const now = offered.find((o) => o.id === m.id);
      return now && now.priceDelta !== m.priceDelta ? { ...m, priceDelta: now.priceDelta } : m;
    });
    const unitPrice = modifiers.reduce((sum, m) => sum + m.priceDelta, variant.price);
    if (onHand === line.onHand && unitPrice === line.unitPrice) return [line];
    if (unitPrice !== line.unitPrice) repriced.push(line);
    changed = true;
    return [{ ...line, onHand, unitPrice, modifiers }];
  });

  return { lines: next, removed, repriced, changed };
}

export const lineLabel = (line: Pick<CartLine, "productName" | "variantName">) =>
  line.variantName ? `${line.productName} ${line.variantName}` : line.productName;
