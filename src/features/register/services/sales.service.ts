import { apiClient } from "@/lib/api/client";
import { withLocation } from "@/lib/current-location";
import type { Paginated } from "@/features/products/types";
import type { CheckoutInput, PaymentMethod, Sale, SaleStatus, SaleSummary } from "../types";

export type RefundInput = {
  items: { saleItemId: string; quantity: string }[];
  reason: string;
  method: PaymentMethod;
};

/** What the sales list, its summary and its export are narrowed to. `to` is exclusive. */
export type SalesFilterParams = {
  status?: SaleStatus;
  cashierId?: string;
  method?: PaymentMethod;
  from?: string;
  to?: string;
};

export type ListSalesParams = SalesFilterParams & { page: number; pageSize?: number };

/** Totals for the filtered sales, in centavos. `net` = sales minus refunds; voided sales are only counted. */
export type SalesSummaryTotals = {
  sales: number;
  gross: number;
  refunded: number;
  refunds: number;
  net: number;
  average: number;
  voided: number;
  voidedTotal: number;
};

export type SalesExport = {
  /** More sales matched than one export holds. */
  truncated: boolean;
  rows: {
    receiptNo: number;
    createdAt: string;
    cashier: string;
    items: number;
    paymentMethods: PaymentMethod[];
    status: SaleStatus;
    subtotal: number;
    discount: number;
    vat: number;
    total: number;
    refunded: number;
  }[];
};

function toQuery(params: SalesFilterParams & { page?: number; pageSize?: number }) {
  const qs = new URLSearchParams();
  if (params.page && params.page > 1) qs.set("page", String(params.page));
  if (params.pageSize) qs.set("pageSize", String(params.pageSize));
  if (params.status) qs.set("status", params.status);
  if (params.cashierId) qs.set("cashierId", params.cashierId);
  if (params.method) qs.set("method", params.method);
  if (params.from) qs.set("from", params.from);
  if (params.to) qs.set("to", params.to);
  const s = qs.toString();
  return s ? `?${s}` : "";
}

export const salesService = {
  /** Newest first. Employees get only their own sales; pos-api decides that. */
  list: (accessToken: string, params: ListSalesParams) =>
    apiClient.get<Paginated<SaleSummary>>(`/api/sales${toQuery(params)}`, { accessToken }),

  /** Totals for the same filters as `list`. Employees get their own sales' totals. */
  summary: (accessToken: string, filters: SalesFilterParams) =>
    apiClient.get<SalesSummaryTotals>(`/api/sales/summary${toQuery(filters)}`, { accessToken }),

  /** Every sale matching the filters (up to pos-api's limit), as rows for a spreadsheet. */
  export: (accessToken: string, filters: SalesFilterParams) =>
    apiClient.get<SalesExport>(`/api/sales/export${toQuery(filters)}`, { accessToken }),

  /**
   * Prices come from pos-api's catalog, not from here. Sending the same
   * `clientRequestId` again returns the first sale instead of charging twice.
   */
  /** Rung up at the store this device works at (the sidebar's switcher); pos-api uses the default otherwise. */
  checkout: (accessToken: string, input: CheckoutInput) =>
    apiClient.post<Sale>("/api/sales", withLocation(input), { accessToken }),

  get: (accessToken: string, id: string) => apiClient.get<Sale>(`/api/sales/${id}`, { accessToken }),

  /** By the number on the receipt ("000123" or 123), e.g. scanned off its barcode. 404 when not found or not yours. */
  getByReceiptNo: (accessToken: string, receiptNo: string) =>
    apiClient.get<Sale>(`/api/sales/receipt/${encodeURIComponent(receiptNo)}`, { accessToken }),

  /** Admin only. Cancels a whole sale that has no refunds; stock goes back. */
  void: (accessToken: string, id: string, reason: string) =>
    apiClient.post<Sale>(`/api/sales/${id}/void`, { reason }, { accessToken }),

  /** Admin only. Any quantities of any items, as often as needed; stock goes back. */
  refund: (accessToken: string, id: string, input: RefundInput) =>
    apiClient.post<Sale>(`/api/sales/${id}/refunds`, input, { accessToken }),
};
