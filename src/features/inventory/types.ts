import type { StockMovementType, StockReasonCode } from "@/features/products/types";

/** Where a movement came from. */
export type LedgerSource = "SALE" | "REFUND" | "TRANSFER" | "RECEIPT" | "PURCHASE_RETURN" | "MANUAL";

/** `GET /api/inventory/movements` (and `/adjustments`): one entry of the stock ledger. */
export type LedgerEntry = {
  id: string;
  type: StockMovementType;
  createdAt: string;
  item: { variantId: string; productId: string; label: string; unit: string };
  /** Signed: "+20", "-2.500". */
  quantity: string;
  balance: string;
  location: { id: string; name: string };
  /** The document behind it, to link to. Null for hand changes and opening stock. */
  source: { type: Exclude<LedgerSource, "MANUAL">; id: string; label: string } | null;
  reasonCode: StockReasonCode | null;
  reason: string | null;
  createdBy: { id: string; name: string };
  approvedBy: string | null;
  /** With COST_VIEW: the cost recorded on it (deliveries), and what the change was worth (centavos, signed). */
  unitCost?: number | null;
  value?: number | null;
};

export type LedgerParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  type?: string;
  source?: LedgerSource;
  reasonCode?: StockReasonCode;
  locationId?: string;
  from?: string;
  to?: string;
};

export type TransferStatus = "DRAFT" | "DISPATCHED" | "RECEIVED" | "PARTIALLY_RECEIVED" | "CANCELLED";

/** `GET /api/transfers`: stock sent between locations. */
export type StockTransfer = {
  id: string;
  number: number;
  /** "TR-000123" */
  label: string;
  status: TransferStatus;
  from: { id: string; name: string };
  to: { id: string; name: string };
  note: string | null;
  createdBy: { id: string; name: string };
  createdAt: string;
  dispatchedBy: { id: string; name: string } | null;
  dispatchedAt: string | null;
  receivedBy: { id: string; name: string } | null;
  receivedAt: string | null;
  items: {
    id: string;
    variantId: string;
    label: string;
    sku: string | null;
    unit: string;
    /** Decimal places a quantity of it may have: 0 for pc, 3 for kg. */
    unitPrecision: number;
    quantitySent: string;
    /** Null until it's received. */
    quantityReceived: string | null;
    discrepancyReason: string | null;
  }[];
};

export type TransferInput = {
  fromLocationId: string;
  toLocationId: string;
  note: string | null;
  lines: { variantId: string; quantity: string }[];
};

export type ReceiveTransferInput = {
  lines: { itemId: string; quantityReceived: string; discrepancyReason: string | null }[];
};

export const TRANSFER_STATUS_LABELS: Record<TransferStatus, string> = {
  DRAFT: "Draft",
  DISPATCHED: "On its way",
  RECEIVED: "Received",
  PARTIALLY_RECEIVED: "Received short",
  CANCELLED: "Cancelled",
};

/** Every report answers with rows and totals, plus the window it covers. */
export type Report<Row, Totals> = { rows: Row[]; totals: Totals; from: string; to: string };

export type ValuationRow = {
  variantId: string;
  item: string;
  category: string | null;
  unit: string;
  onHand: string;
  cost: number | null;
  value: number;
};
export type StockStatusRow = {
  variantId: string;
  item: string;
  category: string | null;
  unit: string;
  status: "OUT" | "LOW";
  onHand: string;
  threshold: string | null;
  soldPerDay: number;
  daysOfCover: number | null;
};
export type MoverRow = {
  variantId: string;
  item: string;
  category: string | null;
  unit: string;
  onHand: string;
  unitsSold: string;
  revenue: number;
  lastSoldAt: string | null;
  daysSinceLastSale: number | null;
};
export type MovementTotalRow = { type: StockMovementType; count: number; value?: number | null };
export type AdjustmentTotalRow = { reasonCode: StockReasonCode | null; count: number; lost?: number; gained?: number };

export type ReportParams = {
  locationId?: string;
  categoryId?: string;
  from?: string;
  to?: string;
  order?: "fast" | "slow";
  limit?: number;
};
