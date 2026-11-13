import type { RecordStatus } from "@/components/shared/records/use-record-filters";

/**
 * `GET /api/customers`. `visits`, `spent` (centavos, refunds taken off) and
 * `lastPurchaseAt` only come with CUSTOMERS_MANAGE; `recentSales` only for admins.
 */
export type Customer = {
  id: string;
  name: string;
  /** Digits as stored: spaces and dashes removed. */
  phone: string | null;
  email: string | null;
  address: string | null;
  tin: string | null;
  notes: string | null;
  status: RecordStatus;
  createdAt: string;
  visits?: number;
  spent?: number;
  lastPurchaseAt?: string | null;
  recentSales?: {
    id: string;
    receiptNo: number;
    status: "COMPLETED" | "PARTIALLY_REFUNDED" | "REFUNDED" | "VOIDED";
    total: number;
    createdAt: string;
  }[];
};

export type CustomerInput = {
  name: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  tin?: string | null;
  notes?: string | null;
};

export type ListCustomersParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: RecordStatus;
  sort?: string;
  dir?: "asc" | "desc";
};
