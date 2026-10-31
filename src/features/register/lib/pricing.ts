import { toMilli } from "@/features/products/lib/quantity";
import type { CartLine, OrderDiscount, PaymentMethod } from "../types";

/**
 * The register's running total. A copy of pos-api's sale pricing
 * (src/utils/sale-pricing.util.ts) in whole centavos, rounding half-up the
 * same way, so what the cashier sees is what gets charged. pos-api still
 * prices the sale itself; if the two ever disagree, the receipt is right.
 */

/** a ÷ b rounded half-up, for non-negative whole numbers — no floating point. */
const roundDiv = (a: number, b: number) => Math.floor((2 * a + b) / (2 * b));

export type CartTotals = {
  lines: { gross: number; specialDiscount: number; lineTotal: number }[];
  subtotal: number;
  lessVat: number;
  discountTotal: number;
  orderDiscount: number;
  total: number;
  vatableSales: number;
  vatAmount: number;
  vatExemptSales: number;
  /** Why the cart can't be charged as it is, or null. */
  problem: string | null;
};

export function priceCart(lines: CartLine[], order: OrderDiscount | null, vatRegistered: boolean): CartTotals {
  let problem: string | null = null;

  const priced = lines.map((line) => {
    // quantity × price, with the quantity in thousandths.
    const gross = roundDiv(toMilli(line.quantity) * line.unitPrice, 1000);
    if (!line.special) {
      if (line.lineDiscount > gross) problem ??= `The discount on ${line.productName} is more than the item.`;
      return { gross, special: false, vatRemoved: 0, specialDiscount: 0, net: Math.max(0, gross - line.lineDiscount) };
    }
    const base = vatRegistered ? roundDiv(gross * 100, 112) : gross;
    const specialDiscount = roundDiv(base * 20, 100);
    return { gross, special: true, vatRemoved: gross - base, specialDiscount, net: base - specialDiscount };
  });

  const eligible = priced.reduce((sum, l) => sum + l.net, 0);
  let orderDiscount = !order ? 0 : order.type === "AMOUNT" ? order.value : roundDiv(eligible * order.value, 100);
  if (orderDiscount > eligible) {
    problem ??= "The order discount is more than the sale.";
    orderDiscount = eligible;
  }

  let allocated = 0;
  const final = priced.map((line, index) => {
    const share =
      orderDiscount === 0
        ? 0
        : index === priced.length - 1
          ? orderDiscount - allocated
          : roundDiv(orderDiscount * line.net, eligible);
    allocated += share;
    return { ...line, lineTotal: line.net - share };
  });

  const total = final.reduce((sum, l) => sum + l.lineTotal, 0);
  const vatExemptSales = vatRegistered ? final.filter((l) => l.special).reduce((sum, l) => sum + l.lineTotal, 0) : 0;
  const vatInclusive = vatRegistered ? total - vatExemptSales : 0;
  const vatableSales = roundDiv(vatInclusive * 100, 112);
  const subtotal = final.reduce((sum, l) => sum + l.gross, 0);
  const lessVat = final.reduce((sum, l) => sum + l.vatRemoved, 0);

  return {
    lines: final.map((l) => ({ gross: l.gross, specialDiscount: l.specialDiscount, lineTotal: l.lineTotal })),
    subtotal,
    lessVat,
    discountTotal: subtotal - lessVat - total,
    orderDiscount,
    total,
    vatableSales,
    vatAmount: vatInclusive - vatableSales,
    vatExemptSales,
    problem,
  };
}

export type PaymentDraft = { method: PaymentMethod; amount: number };

/** What's been paid, still owed, and the change — only cash can go over. */
export function tallyPayments(total: number, payments: PaymentDraft[]) {
  const paid = payments.reduce((sum, p) => sum + p.amount, 0);
  const nonCash = payments.filter((p) => p.method !== "CASH").reduce((sum, p) => sum + p.amount, 0);
  return {
    paid,
    owed: Math.max(0, total - paid),
    change: Math.max(0, paid - total),
    nonCashOver: nonCash > total,
  };
}
