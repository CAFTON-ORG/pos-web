import { priceCart } from "@/features/register/lib/pricing";
import type { CartLine, OrderDiscount, PaymentMethod, Sale, SpecialDiscount } from "@/features/register/types";

/** The made-up sales a preview can show: each one exercises a part of the layout real sales rarely all hit. */
export const SAMPLE_KINDS = ["simple", "vat", "special", "long"] as const;
export type SampleKind = (typeof SAMPLE_KINDS)[number];

export const SAMPLE_LABELS: Record<SampleKind, string> = {
  simple: "Simple",
  vat: "VAT",
  special: "Senior/PWD",
  long: "Long names",
};

export type SampleLine = [
  name: string,
  variant: string,
  unit: "pc" | "kg",
  quantity: string,
  unitPrice: number,
  discount?: number,
];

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
  return exampleSale(LINES[kind], { vat: kind === "vat" || vatRegistered, special: kind === "special" });
}

/**
 * A made-up sale of the given lines, priced as the Register prices a cart and
 * paid in cash, rounded up to the next ₱500. For previews that bring their
 * own items (the landing page's example café). `createdAt` pins the time,
 * so a page rendered on the server and in the browser shows the same receipt.
 */
export function exampleSale(
  rows: SampleLine[],
  { vat, special = false, createdAt }: { vat: boolean; special?: boolean; createdAt?: string },
): Sale {
  const lines: CartLine[] = rows.map(([productName, variantName, unit, quantity, unitPrice, lineDiscount = 0]) => ({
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
  return saleFromCart(lines, {
    vat,
    special: special ? { type: "SENIOR", idNumber: "12345", name: "Juan dela Cruz" } : null,
    createdAt,
  });
}

/** a ÷ b rounded half-up, as `priceCart` rounds. */
const roundDiv = (a: number, b: number) => Math.floor((2 * a + b) / (2 * b));

/**
 * A made-up sale of a cart, priced by the Register's own `priceCart`, as
 * pos-api would record it: for previews and demos that never reach the API
 * (receipt previews, the landing page's Register). Lines marked `special` get
 * the Senior/PWD discount in `special`'s name. Cash is paid rounded up to the
 * next ₱500; anything else, the exact total.
 */
export function saleFromCart(
  lines: CartLine[],
  {
    vat,
    order = null,
    special = null,
    payment = "CASH",
    createdAt,
    receiptNo = 123,
    status = "COMPLETED",
    voided = null,
  }: {
    vat: boolean;
    order?: OrderDiscount | null;
    special?: SpecialDiscount | null;
    payment?: PaymentMethod;
    createdAt?: string;
    receiptNo?: number;
    status?: Sale["status"];
    voided?: Sale["voided"];
  },
): Sale {
  const totals = priceCart(lines, order, vat);
  const amountPaid = payment === "CASH" ? Math.ceil(totals.total / 50000) * 50000 : totals.total;

  return {
    id: "sample",
    receiptNo,
    status,
    cashier: { id: "sample", name: "Cashier" },
    createdAt: createdAt ?? new Date().toISOString(),
    subtotal: totals.subtotal,
    lessVat: totals.lessVat,
    discountTotal: totals.discountTotal,
    orderDiscount: totals.orderDiscount,
    orderDiscountReason: order?.reason ?? null,
    total: totals.total,
    vatRegistered: vat,
    vatableSales: totals.vatableSales,
    vatAmount: totals.vatAmount,
    vatExemptSales: totals.vatExemptSales,
    specialDiscount: lines.some((l) => l.special) ? special : null,
    amountPaid,
    change: amountPaid - totals.total,
    items: lines.map((line, i) => {
      const { gross, specialDiscount, lineTotal } = totals.lines[i];
      // What the line came to before the order discount, as priceCart works it out: its share is the rest.
      const beforeOrder = line.special
        ? (vat ? roundDiv(gross * 100, 112) : gross) - specialDiscount
        : gross - line.lineDiscount;
      return {
        id: String(i),
        variantId: line.variantId,
        productName: line.productName,
        variantName: line.variantName ?? "Regular",
        sku: null,
        unitSymbol: line.unit.symbol,
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        modifiers: line.modifiers,
        lineDiscount: line.lineDiscount,
        specialDiscount,
        orderDiscount: beforeOrder - lineTotal,
        lineTotal,
        vatExempt: line.special && vat,
        refundedQuantity: "0",
        refundedAmount: 0,
      };
    }),
    payments: [{ method: payment, amount: amountPaid, reference: null }],
    refunds: [],
    voided,
  };
}
