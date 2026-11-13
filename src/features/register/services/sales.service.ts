import { apiClient } from "@/lib/api/client";
import { withLocation } from "@/lib/current-location";
import type { Paginated } from "@/features/products/types";
import type {
  CheckoutInput,
  PaymentMethod,
  RefundReason,
  ReturnDisposition,
  Sale,
  SaleStatus,
  SaleSummary,
} from "../types";

export type RefundInput = {
  /** Per line: whether it goes back on the shelf, is written off, or stays with the customer. */
  items: { saleItemId: string; quantity: string; disposition: ReturnDisposition }[];
  reasonCode: RefundReason;
  /** A note; needed when the reason is OTHER. */
  reason: string | null;
  method: PaymentMethod;
};

/** What the sales list, its summary and its export are narrowed to. `to` is exclusive. */
export type SalesFilterParams = {
  status?: SaleStatus;
  cashierId?: string;
  customerId?: string;
  locationId?: string;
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
    customer: string | null;
    location: string;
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

/** What the returns list is narrowed to. Dates are when the return was made; `to` is exclusive. */
export type ReturnsParams = {
  page: number;
  pageSize?: number;
  from?: string;
  to?: string;
  reasonCode?: RefundReason;
  disposition?: ReturnDisposition;
  cashierId?: string;
  locationId?: string;
  customerId?: string;
  receiptNo?: number;
};

/** One return (refund) on the Sales Returns page. Quantities by disposition are plain numbers (any unit). */
export type SalesReturn = {
  id: string;
  createdAt: string;
  amount: number;
  method: PaymentMethod;
  reasonCode: RefundReason;
  note: string | null;
  processedBy: { id: string; name: string };
  sale: {
    id: string;
    receiptNo: number;
    cashier: { id: string; name: string };
    customer: { id: string; name: string } | null;
    location: { id: string; name: string };
  };
  items: {
    saleItemId: string;
    productName: string;
    variantName: string;
    unitSymbol: string;
    quantity: string;
    amount: number;
    disposition: ReturnDisposition;
  }[];
  restocked: number;
  damaged: number;
  notReturned: number;
};

export type SalesReturnsPage = Paginated<SalesReturn> & {
  totals: { returns: number; amount: number; restocked: number; damaged: number; notReturned: number };
};

function toQuery(params: SalesFilterParams & { page?: number; pageSize?: number }) {
  const qs = new URLSearchParams();
  if (params.page && params.page > 1) qs.set("page", String(params.page));
  if (params.pageSize) qs.set("pageSize", String(params.pageSize));
  if (params.status) qs.set("status", params.status);
  if (params.cashierId) qs.set("cashierId", params.cashierId);
  if (params.customerId) qs.set("customerId", params.customerId);
  if (params.locationId) qs.set("locationId", params.locationId);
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

  /** Admin only: returns (refunds) across sales, newest first, with totals for every match. */
  returns: (accessToken: string, { page, pageSize, ...filters }: ReturnsParams) => {
    const qs = new URLSearchParams();
    if (page > 1) qs.set("page", String(page));
    if (pageSize) qs.set("pageSize", String(pageSize));
    for (const [key, value] of Object.entries(filters))
      if (value !== undefined && value !== "") qs.set(key, String(value));
    const s = qs.toString();
    return apiClient.get<SalesReturnsPage>(`/api/sales/returns${s ? `?${s}` : ""}`, { accessToken });
  },

  /** Admin only. Any quantities of any items, as often as needed; each line says what happens to the goods. */
  refund: (accessToken: string, id: string, input: RefundInput) =>
    apiClient.post<Sale>(`/api/sales/${id}/refunds`, input, { accessToken }),
};
