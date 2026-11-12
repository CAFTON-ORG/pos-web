/**
 * Shapes returned and accepted by pos-api's purchasing endpoints: money is
 * whole centavos, quantities are strings at the unit's precision. Money fields
 * are left out for people without COST_VIEW, so they're optional here.
 */

type Ref = { id: string; name: string };
type Doc = { id: string; label: string };

export type OrderStatus = "DRAFT" | "ORDERED" | "PARTIALLY_RECEIVED" | "RECEIVED" | "CLOSED" | "CANCELLED";
export type ReceiptStatus = "DRAFT" | "CONFIRMED" | "CANCELLED";
export type InvoiceStatus = "UNPAID" | "PARTIALLY_PAID" | "PAID" | "VOID";
export type MatchStatus = "MATCHED" | "QTY_MISMATCH" | "PRICE_MISMATCH";
export type PaymentMethod = "CASH" | "BANK_TRANSFER" | "CHECK" | "GCASH" | "OTHER";
export type ReturnStatus = "DRAFT" | "SENT" | "SETTLED" | "CANCELLED";
export type Settlement = "CREDIT" | "REPLACEMENT" | "REFUND";
export type ReturnReason = "DEFECTIVE" | "WRONG_ITEM" | "EXPIRED" | "OVER_DELIVERY" | "OTHER";

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  DRAFT: "Draft",
  ORDERED: "Ordered",
  PARTIALLY_RECEIVED: "Partly received",
  RECEIVED: "Received",
  CLOSED: "Closed",
  CANCELLED: "Cancelled",
};
export const RECEIPT_STATUS_LABELS: Record<ReceiptStatus, string> = {
  DRAFT: "Draft",
  CONFIRMED: "In stock",
  CANCELLED: "Cancelled",
};
export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  UNPAID: "Unpaid",
  PARTIALLY_PAID: "Partly paid",
  PAID: "Paid",
  VOID: "Void",
};
export const MATCH_LABELS: Record<MatchStatus, string> = {
  MATCHED: "Matches",
  QTY_MISMATCH: "Quantity differs",
  PRICE_MISMATCH: "Price differs",
};
export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: "Cash",
  BANK_TRANSFER: "Bank transfer",
  CHECK: "Check",
  GCASH: "GCash",
  OTHER: "Other",
};
export const RETURN_STATUS_LABELS: Record<ReturnStatus, string> = {
  DRAFT: "Draft",
  SENT: "Sent back",
  SETTLED: "Settled",
  CANCELLED: "Cancelled",
};
export const SETTLEMENT_LABELS: Record<Settlement, string> = {
  CREDIT: "Credit",
  REPLACEMENT: "Replacement",
  REFUND: "Refund",
};
export const RETURN_REASON_LABELS: Record<ReturnReason, string> = {
  DEFECTIVE: "Defective",
  WRONG_ITEM: "Wrong item",
  EXPIRED: "Expired",
  OVER_DELIVERY: "Over-delivered",
  OTHER: "Other",
};

// ─── Purchase orders ────────────────────────────────────────────────────────

export type PurchaseOrderLine = {
  id: string;
  variantId: string;
  label: string;
  sku: string | null;
  unit: string;
  unitPrecision: number;
  quantityOrdered: string;
  /** Accepted by confirmed receipts. */
  quantityReceived: string;
  /** Damaged or rejected at the door. */
  quantityRejected: string;
  /** Still expected: zero once the order is closed or cancelled. */
  outstanding: string;
  unitCost?: number | null;
  lineTotal?: number | null;
};

export type PurchaseOrder = {
  id: string;
  number: number;
  /** "PO-000123" */
  label: string;
  status: OrderStatus;
  supplier: Ref & { code: string | null };
  location: Ref;
  orderDate: string;
  expectedDate: string | null;
  notes: string | null;
  percentReceived: number;
  subtotal?: number;
  createdBy: Ref;
  createdAt: string;
  orderedBy: Ref | null;
  orderedAt: string | null;
  closedBy: Ref | null;
  closedAt: string | null;
  receipts: (Doc & { status: ReceiptStatus; receivedAt: string })[];
  items: PurchaseOrderLine[];
  /** Detail only. Invoices only with COST_VIEW. */
  invoices?: { id: string; invoiceNo: string; status: InvoiceStatus; total: number }[];
  returns?: (Doc & { status: ReturnStatus })[];
};

export type PurchaseOrderInput = {
  supplierId: string;
  locationId?: string;
  expectedDate: string | null;
  notes: string | null;
  lines: { variantId: string; quantity: string; unitCost?: number | null }[];
};

export type OrderListParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: OrderStatus;
  supplierId?: string;
  locationId?: string;
  outstanding?: boolean;
};

// ─── Goods receipts ─────────────────────────────────────────────────────────

export type GoodsReceiptLine = {
  id: string;
  variantId: string;
  purchaseOrderItemId: string | null;
  label: string;
  sku: string | null;
  unit: string;
  unitPrecision: number;
  quantityReceived: string;
  quantityAccepted: string;
  quantityDamaged: string;
  quantityRejected: string;
  rejectionReason: string | null;
  /** Against an order: what its line says now. */
  ordered?: string;
  outstanding?: string;
  unitCost?: number | null;
};

export type GoodsReceipt = {
  id: string;
  number: number;
  /** "GRN-000123" */
  label: string;
  status: ReceiptStatus;
  supplier: Ref & { code: string | null };
  location: Ref;
  purchaseOrder: (Doc & { status: OrderStatus }) | null;
  /** The purchase return these goods replace. */
  replacementFor: Doc | null;
  receivedAt: string;
  deliveryRef: string | null;
  notes: string | null;
  receivedBy: Ref;
  confirmedBy: Ref | null;
  confirmedAt: string | null;
  createdAt: string;
  acceptedValue?: number;
  items: GoodsReceiptLine[];
};

export type GoodsReceiptInput = {
  purchaseOrderId?: string | null;
  supplierId?: string;
  locationId?: string;
  deliveryRef: string | null;
  notes: string | null;
  lines: {
    variantId: string;
    quantityReceived: string;
    quantityDamaged?: string;
    quantityRejected?: string;
    unitCost?: number | null;
    rejectionReason?: string | null;
  }[];
};

export type ReceiptListParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: ReceiptStatus;
  supplierId?: string;
  purchaseOrderId?: string;
};

// ─── Supplier invoices ──────────────────────────────────────────────────────

export type SupplierInvoice = {
  id: string;
  invoiceNo: string;
  supplier: Ref & { code: string | null };
  status: InvoiceStatus;
  invoiceDate: string;
  dueDate: string;
  subtotal: number;
  vat: number;
  total: number;
  amountPaid: number;
  amountCredited: number;
  balance: number;
  /** Days past due; 0 when it isn't. */
  overdueDays: number;
  mismatches: number;
  notes: string | null;
  createdBy: Ref;
  createdAt: string;
  voidedBy: Ref | null;
  voidedAt: string | null;
  voidReason: string | null;
  items: {
    id: string;
    variantId: string | null;
    purchaseOrderItemId: string | null;
    goodsReceiptItemId: string | null;
    description: string;
    unit: string | null;
    quantity: string;
    unitCost: number;
    lineTotal: number;
    matchStatus: MatchStatus | null;
    order: Doc | null;
    receipt: Doc | null;
  }[];
  payments: (Doc & { paidAt: string; method: PaymentMethod; amount: number; voided: boolean })[];
  credits: (Doc & { amount: number; settledAt: string })[];
};

export type SupplierInvoiceInput = {
  supplierId: string;
  invoiceNo: string;
  invoiceDate: string;
  dueDate: string | null;
  vat: number;
  subtotal: number | null;
  notes: string | null;
  lines: {
    purchaseOrderItemId?: string | null;
    goodsReceiptItemId?: string | null;
    variantId?: string | null;
    description?: string | null;
    quantity: string;
    unitCost: number;
  }[];
};

export type InvoiceListParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: InvoiceStatus;
  supplierId?: string;
  /** Only those still owing something, soonest due first. */
  open?: boolean;
  overdue?: boolean;
  dueBefore?: string;
};

// ─── Supplier payments ──────────────────────────────────────────────────────

export type SupplierPayment = {
  id: string;
  number: number;
  /** "PAY-000123" */
  label: string;
  supplier: Ref & { code: string | null };
  paidAt: string;
  method: PaymentMethod;
  reference: string | null;
  amount: number;
  notes: string | null;
  createdBy: Ref;
  createdAt: string;
  voided: boolean;
  voidedAt: string | null;
  voidedBy: Ref | null;
  voidReason: string | null;
  allocations: { invoiceId: string; invoiceNo: string; amount: number }[];
};

export type SupplierPaymentInput = {
  supplierId: string;
  paidAt?: string;
  method: PaymentMethod;
  reference: string | null;
  amount: number;
  notes: string | null;
  allocations: { invoiceId: string; amount: number }[];
};

export type PaymentListParams = {
  page?: number;
  pageSize?: number;
  supplierId?: string;
  method?: PaymentMethod;
  from?: string;
  to?: string;
  includeVoided?: boolean;
};

// ─── Purchase returns ───────────────────────────────────────────────────────

export type PurchaseReturn = {
  id: string;
  number: number;
  /** "PR-000123" */
  label: string;
  status: ReturnStatus;
  settlement: Settlement | null;
  supplier: Ref & { code: string | null };
  location: Ref;
  goodsReceipt: Doc | null;
  invoice: { id: string; invoiceNo: string } | null;
  replacementReceipt: (Doc & { status: ReceiptStatus }) | null;
  notes: string | null;
  /** With COST_VIEW: the goods at cost, and what the supplier credited or refunded. */
  value?: number;
  creditAmount?: number;
  createdBy: Ref;
  createdAt: string;
  sentBy: Ref | null;
  sentAt: string | null;
  settledBy: Ref | null;
  settledAt: string | null;
  items: {
    id: string;
    variantId: string;
    goodsReceiptItemId: string | null;
    label: string;
    sku: string | null;
    unit: string;
    unitPrecision: number;
    /** On the shelf (stock goes down when sent), or damaged / rejected goods that never entered stock. */
    fromStock: boolean;
    quantity: string;
    reason: ReturnReason;
    note: string | null;
    unitCost?: number | null;
  }[];
};

export type PurchaseReturnInput = {
  supplierId?: string;
  goodsReceiptId?: string | null;
  locationId?: string;
  notes: string | null;
  lines: {
    variantId: string;
    goodsReceiptItemId?: string | null;
    fromStock: boolean;
    quantity: string;
    unitCost?: number | null;
    reason: ReturnReason;
    note?: string | null;
  }[];
};

export type SettleInput = { settlement: Settlement; amount?: number | null; invoiceId?: string | null };

export type ReturnListParams = {
  page?: number;
  pageSize?: number;
  status?: ReturnStatus;
  supplierId?: string;
};

// ─── Reports ────────────────────────────────────────────────────────────────

export type PurchaseReportParams = {
  from?: string;
  to?: string;
  locationId?: string;
  supplierId?: string;
  categoryId?: string;
};

export type Report<Row, Totals> = { rows: Row[]; totals: Totals; from: string; to: string };

export type SummaryRow = { key: string; label: string; count: number; value?: number };
export type BySupplierRow = {
  supplierId: string;
  supplier: string;
  orders: number;
  receipts: number;
  ordered?: number;
  received?: number;
  returned?: number;
};
export type ByProductRow = {
  variantId: string;
  item: string;
  unit: string;
  ordered: string;
  received: string;
  orderedValue?: number;
  receivedValue?: number;
  averageUnitCost?: number | null;
};
export type BalanceRow = {
  supplierId: string;
  supplier: string;
  invoices: number;
  current: number;
  d1to30: number;
  d31to60: number;
  d61to90: number;
  over90: number;
  owed: number;
  unappliedCredit: number;
  net: number;
};
export type ReturnsRow = {
  supplierId: string;
  supplier: string;
  reason: ReturnReason;
  returns: number;
  lines: number;
  fromStock: number;
  value?: number;
};
export type TrendRow = { month: string; orders: number; receipts: number; ordered?: number; received?: number };
