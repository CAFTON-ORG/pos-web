import type { RecordStatus } from "@/components/shared/records/use-record-filters";

/** `GET /api/suppliers`: who the store buys from. */
export type Supplier = {
  id: string;
  code: string | null;
  name: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  tin: string | null;
  /** Days to pay an invoice: 0 is cash on delivery, 30 is "net 30". */
  paymentTermsDays: number | null;
  notes: string | null;
  status: RecordStatus;
  createdAt: string;
  updatedAt: string;
  /**
   * One supplier's detail only: open purchase orders, and (with SUPPLIER_PAYMENTS)
   * what's owed: open invoice balances, less credits not applied to an invoice.
   */
  purchasing?: { openOrders: number; owed?: number; unappliedCredit?: number; net?: number };
};

export type SupplierInput = {
  name: string;
  code?: string | null;
  contactName?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  tin?: string | null;
  paymentTermsDays?: number | null;
  notes?: string | null;
};

export type ListSuppliersParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: RecordStatus;
  sort?: string;
  dir?: "asc" | "desc";
};

/** "Net 30", "Cash on delivery", or null when not set. */
export function termsLabel(days: number | null) {
  if (days === null) return null;
  return days === 0 ? "Cash on delivery" : `Net ${days}`;
}
