import type { Unit } from "@/features/products/types";

/**
 * Shapes for pos-api's /api/sales. Money is whole centavos; quantities are
 * strings at the unit's precision.
 */

export type PaymentMethod = "CASH" | "GCASH" | "CARD" | "OTHER";
export type SpecialDiscountType = "SENIOR" | "PWD";
export type SaleStatus = "COMPLETED" | "PARTIALLY_REFUNDED" | "REFUNDED" | "VOIDED";

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  CASH: "Cash",
  GCASH: "GCash",
  CARD: "Card",
  OTHER: "Other",
};

export const SPECIAL_LABELS: Record<SpecialDiscountType, string> = {
  SENIOR: "Senior Citizen",
  PWD: "PWD",
};

export type OrderDiscount = { type: "AMOUNT" | "PERCENT"; value: number; reason: string };
export type SpecialDiscount = { type: SpecialDiscountType; idNumber: string; name: string };

/** One line in the register's cart, before it's a sale. */
export type CartLine = {
  variantId: string;
  /** To look the item up again: stock and price can change while it's in the cart. */
  productId: string;
  productName: string;
  /** Null for a product's only variant ("Regular"), so the cart shows just the product. */
  variantName: string | null;
  imageUrl: string | null;
  unit: Unit;
  /** Catalog price, centavos per unit. Shown only; pos-api charges its own price. */
  unitPrice: number;
  quantity: string;
  lineDiscount: number;
  /** Gets the Senior/PWD discount. */
  special: boolean;
  /** On hand when it was added; null when stock isn't tracked. */
  onHand: string | null;
};

export type CheckoutInput = {
  clientRequestId: string;
  items: { variantId: string; quantity: string; lineDiscount: number; special: boolean }[];
  orderDiscount: OrderDiscount | null;
  specialDiscount: SpecialDiscount | null;
  payments: { method: PaymentMethod; amount: number; reference: string | null }[];
};

export type SaleItem = {
  id: string;
  variantId: string;
  productName: string;
  variantName: string;
  sku: string | null;
  unitSymbol: string;
  quantity: string;
  unitPrice: number;
  unitCost?: number | null;
  lineDiscount: number;
  specialDiscount: number;
  orderDiscount: number;
  lineTotal: number;
  vatExempt: boolean;
  refundedQuantity: string;
  refundedAmount: number;
};

export type Sale = {
  id: string;
  receiptNo: number;
  status: SaleStatus;
  cashier: { id: string; name: string };
  createdAt: string;
  subtotal: number;
  lessVat: number;
  discountTotal: number;
  orderDiscount: number;
  orderDiscountReason: string | null;
  total: number;
  vatRegistered: boolean;
  vatableSales: number;
  vatAmount: number;
  vatExemptSales: number;
  specialDiscount: SpecialDiscount | null;
  amountPaid: number;
  change: number;
  items: SaleItem[];
  payments: { method: PaymentMethod; amount: number; reference: string | null }[];
  refunds: {
    id: string;
    amount: number;
    method: PaymentMethod;
    reason: string;
    createdBy: string;
    createdAt: string;
    items: { saleItemId: string; quantity: string; amount: number }[];
  }[];
  voided: { at: string; by: string | null; reason: string | null } | null;
};

/** A sale as the sales list shows it. */
export type SaleSummary = {
  id: string;
  receiptNo: number;
  status: SaleStatus;
  total: number;
  itemCount: number;
  paymentMethods: PaymentMethod[];
  cashier: { id: string; name: string };
  createdAt: string;
};

export const STATUS_LABELS: Record<SaleStatus, string> = {
  COMPLETED: "Completed",
  PARTIALLY_REFUNDED: "Part refunded",
  REFUNDED: "Refunded",
  VOIDED: "Voided",
};

/** "000123" — how receipt numbers are shown. */
export const formatReceiptNo = (receiptNo: number) => String(receiptNo).padStart(6, "0");
