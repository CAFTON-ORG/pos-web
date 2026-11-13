import { priceCart } from "@/features/register/lib/pricing";
import type { CartLine, Sale } from "@/features/register/types";

/** The made-up sales a preview can show: each one exercises a part of the layout real sales rarely all hit. */
export const SAMPLE_KINDS = ["simple", "vat", "special", "long"] as const;
export type SampleKind = (typeof SAMPLE_KINDS)[number];

export const SAMPLE_LABELS: Record<SampleKind, string> = {
  simple: "Simple",
  vat: "VAT",
  special: "Senior/PWD",
  long: "Long names",
};

type SampleLine = [name: string, variant: string, unit: "pc" | "kg", quantity: string, unitPrice: number, discount?: number];

const LINES: Record<SampleKind, SampleLine[]> = {
  // A counted item, a weighed one and a discounted one, so every column shows.
  simple: [
    ["Iced Coffee", "16 oz", "pc", "2", 11200],
    ["Rice", "Regular", "kg", "1.250", 5600],
    ["Pandesal", "Regular", "pc", "10", 500, 500],
  ],
  vat: [
    ["Iced Coffee", "16 oz", "pc", "2", 11200],
    ["Rice", "Regular", "kg", "1.250", 5600],
    ["Pandesal", "Regular", "pc", "10", 500, 500],
  ],
  special: [
    ["Chicken Arroz Caldo", "Regular", "pc", "1", 9500],
    ["Hot Chocolate", "12 oz", "pc", "1", 8500],
  ],
  long: [
    ["Premium Dark Roast Arabica Coffee Beans (Whole Bean)", "1 kg", "pc", "1", 125000],
    ["Hand-Pulled Beef Noodle Soup with Extra Toppings", "Large", "pc", "3", 18500, 1500],
    ["Ube Halaya", "Regular", "kg", "0.375", 32000],
  ],
};

/**
 * A made-up sale for receipt previews and test prints, priced the way the
 * Register prices a cart (so its totals add up). "VAT" shows the VAT breakdown
 * even before the store is VAT-registered; the others follow the store.
 */
export function sampleSale(vatRegistered: boolean, kind: SampleKind = "simple"): Sale {
  const vat = kind === "vat" || vatRegistered;
  const special = kind === "special";
  const lines: CartLine[] = LINES[kind].map(([productName, variantName, unit, quantity, unitPrice, lineDiscount = 0]) => ({
    key: productName,
    variantId: productName,
    productId: productName,
    modifiers: [],
    productName,
    variantName,
    imageUrl: null,
    unit: { id: unit, name: unit, symbol: unit, precision: unit === "kg" ? 3 : 0 },
    unitPrice,
    quantity,
    lineDiscount,
    special,
    onHand: null,
  }));
  const totals = priceCart(lines, null, vat);
  const amountPaid = Math.ceil(totals.total / 50000) * 50000;

  return {
    id: "sample",
    receiptNo: 123,
    status: "COMPLETED",
    cashier: { id: "sample", name: "Cashier" },
    createdAt: new Date().toISOString(),
    subtotal: totals.subtotal,
    lessVat: totals.lessVat,
    discountTotal: totals.discountTotal,
    orderDiscount: 0,
    orderDiscountReason: null,
    total: totals.total,
    vatRegistered: vat,
    vatableSales: totals.vatableSales,
    vatAmount: totals.vatAmount,
    vatExemptSales: totals.vatExemptSales,
    specialDiscount: special ? { type: "SENIOR", idNumber: "12345", name: "Juan dela Cruz" } : null,
    amountPaid,
    change: amountPaid - totals.total,
    items: lines.map((line, i) => ({
      id: String(i),
      variantId: line.variantId,
      productName: line.productName,
      variantName: line.variantName ?? "Regular",
      sku: null,
      unitSymbol: line.unit.symbol,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      lineDiscount: line.lineDiscount,
      specialDiscount: totals.lines[i].specialDiscount,
      orderDiscount: 0,
      lineTotal: totals.lines[i].lineTotal,
      vatExempt: special && vat,
      refundedQuantity: "0",
      refundedAmount: 0,
    })),
    payments: [{ method: "CASH", amount: amountPaid, reference: null }],
    refunds: [],
    voided: null,
  };
}
