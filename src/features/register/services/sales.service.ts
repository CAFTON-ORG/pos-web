import { apiClient } from "@/lib/api/client";
import type { Paginated } from "@/features/products/types";
import type { CheckoutInput, PaymentMethod, Sale, SaleStatus, SaleSummary } from "../types";

export type RefundInput = {
  items: { saleItemId: string; quantity: string }[];
  reason: string;
  method: PaymentMethod;
};

export type ListSalesParams = { page: number; status?: SaleStatus; from?: string; to?: string };

function toQuery(params: ListSalesParams) {
  const qs = new URLSearchParams();
  if (params.page > 1) qs.set("page", String(params.page));
  if (params.status) qs.set("status", params.status);
  if (params.from) qs.set("from", params.from);
  if (params.to) qs.set("to", params.to);
  const s = qs.toString();
  return s ? `?${s}` : "";
}

export const salesService = {
  /** Newest first. Employees get only their own sales; pos-api decides that. */
  list: (accessToken: string, params: ListSalesParams) =>
    apiClient.get<Paginated<SaleSummary>>(`/api/sales${toQuery(params)}`, { accessToken }),

  /**
   * Prices come from pos-api's catalog, not from here. Sending the same
   * `clientRequestId` again returns the first sale instead of charging twice.
   */
  checkout: (accessToken: string, input: CheckoutInput) => apiClient.post<Sale>("/api/sales", input, { accessToken }),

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
