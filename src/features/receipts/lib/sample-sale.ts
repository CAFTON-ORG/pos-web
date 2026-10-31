import type { Sale } from "@/features/register/types";

/**
 * A made-up sale for receipt previews and test prints: a counted item, a
 * weighed one and a discounted one, so every part of the layout shows. The
 * totals add up the way pos-api would price it.
 */
export function sampleSale(vatRegistered: boolean): Sale {
  const item = (
    id: string,
    productName: string,
    variantName: string,
    unitSymbol: string,
    quantity: string,
    unitPrice: number,
    gross: number,
    lineDiscount = 0,
  ) => ({
    id,
    variantId: id,
    productName,
    variantName,
    sku: null,
    unitSymbol,
    quantity,
    unitPrice,
    lineDiscount,
    specialDiscount: 0,
    orderDiscount: 0,
    lineTotal: gross - lineDiscount,
    vatExempt: false,
    refundedQuantity: "0",
    refundedAmount: 0,
  });

  return {
    id: "sample",
    receiptNo: 123,
    status: "COMPLETED",
    cashier: { id: "sample", name: "Cashier" },
    createdAt: new Date().toISOString(),
    subtotal: 34400,
    lessVat: 0,
    discountTotal: 500,
    orderDiscount: 0,
    orderDiscountReason: null,
    total: 33900,
    vatRegistered,
    vatableSales: vatRegistered ? 30268 : 0,
    vatAmount: vatRegistered ? 3632 : 0,
    vatExemptSales: 0,
    specialDiscount: null,
    amountPaid: 50000,
    change: 16100,
    items: [
      item("a", "Iced Coffee", "16 oz", "pc", "2", 11200, 22400),
      item("b", "Rice", "Regular", "kg", "1.250", 5600, 7000),
      item("c", "Pandesal", "Regular", "pc", "10", 500, 5000, 500),
    ],
    payments: [{ method: "CASH", amount: 50000, reference: null }],
    refunds: [],
    voided: null,
  };
}
