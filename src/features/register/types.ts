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

/** A modifier chosen for a cart line, as the product offered it. */
export type CartModifier = { id: string; groupName: string; name: string; priceDelta: number };

/** Who the sale is for, when the cashier attached someone. */
export type CartCustomer = { id: string; name: string; phone: string | null };

/** One line in the register's cart, before it's a sale. */
export type CartLine = {
  /**
   * Identifies the line: the variant, plus its modifiers when it has any, so
   * an iced coffee with oat milk and one with whole milk are two lines.
   */
  key: string;
  variantId: string;
  /** To look the item up again: stock and price can change while it's in the cart. */
  productId: string;
  productName: string;
  /** Null for a product's only variant ("Regular"), so the cart shows just the product. */
  variantName: string | null;
  imageUrl: string | null;
  unit: Unit;
  /** Catalog price with the modifiers, centavos per unit. Shown only; pos-api charges its own price. */
  unitPrice: number;
  /** The modifiers chosen, in the product's order ([] for none). */
  modifiers: CartModifier[];
  quantity: string;
  lineDiscount: number;
  /** Gets the Senior/PWD discount. */
  special: boolean;
  /** On hand when it was added; null when stock isn't tracked. */
  onHand: string | null;
};

export type CheckoutInput = {
  clientRequestId: string;
  /** Optional: who bought it. */
  customerId: string | null;
  items: { variantId: string; quantity: string; lineDiscount: number; special: boolean; modifiers: string[] }[];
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
  /** Includes the modifiers. */
  unitPrice: number;
  unitCost?: number | null;
  /** Chosen at the register, as they were priced then. Absent on sales from before modifiers. */
  modifiers?: CartModifier[];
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
  /** Who bought it, when someone was attached. */
  customer?: { id: string; name: string; phone: string | null } | null;
  location?: { id: string; name: string };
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
    /** Older refunds have none: they read as OTHER. */
    reasonCode?: RefundReason;
    /** The note. */
    reason: string | null;
    createdBy: string;
    createdAt: string;
    items: { saleItemId: string; quantity: string; amount: number; disposition?: ReturnDisposition }[];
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
  customer: { id: string; name: string } | null;
  location: { id: string; name: string };
  createdAt: string;
};

/** Why a customer brought something back. */
export type RefundReason = "DEFECTIVE" | "WRONG_ITEM" | "CHANGED_MIND" | "EXPIRED" | "OTHER";
/** What happens to a returned item: back on the shelf, written off, or kept by the customer. */
export type ReturnDisposition = "RESTOCK" | "DAMAGED" | "NOT_RETURNED";

export const REFUND_REASON_LABELS: Record<RefundReason, string> = {
  DEFECTIVE: "Defective",
  WRONG_ITEM: "Wrong item",
  CHANGED_MIND: "Changed mind",
  EXPIRED: "Expired",
  OTHER: "Other",
};

export const DISPOSITION_LABELS: Record<ReturnDisposition, string> = {
  RESTOCK: "Restock",
  DAMAGED: "Damaged",
  NOT_RETURNED: "Not returned",
};

export const DISPOSITION_DESCRIPTIONS: Record<ReturnDisposition, string> = {
  RESTOCK: "Back on the shelf, sellable.",
  DAMAGED: "Came back unsellable: written off.",
  NOT_RETURNED: "The customer keeps it.",
};

/** "Iced Coffee 16 oz", "Iced Coffee" for a product's only variant. */
export const itemName = (productName: string, variantName: string | null) =>
  !variantName || variantName === "Regular" ? productName : `${productName} ${variantName}`;

/** "Oat, Extra shot" — a line's modifiers, short. */
export const modifiersText = (modifiers: { name: string }[] | undefined) =>
  (modifiers ?? []).map((m) => m.name).join(", ");

export const STATUS_LABELS: Record<SaleStatus, string> = {
  COMPLETED: "Paid",
  PARTIALLY_REFUNDED: "Partially refunded",
  REFUNDED: "Refunded",
  VOIDED: "Voided",
};

/** "000123" — how receipt numbers are shown. */
export const formatReceiptNo = (receiptNo: number) => String(receiptNo).padStart(6, "0");
