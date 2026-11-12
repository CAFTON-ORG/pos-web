import { apiClient } from "@/lib/api/client";
import { toQuery, type ListResult } from "@/lib/api/query";
import type {
  BalanceRow,
  ByProductRow,
  BySupplierRow,
  GoodsReceipt,
  GoodsReceiptInput,
  InvoiceListParams,
  OrderListParams,
  PaymentListParams,
  PurchaseOrder,
  PurchaseOrderInput,
  PurchaseReportParams,
  PurchaseReturn,
  PurchaseReturnInput,
  ReceiptListParams,
  Report,
  ReturnListParams,
  ReturnsRow,
  SettleInput,
  SummaryRow,
  SupplierInvoice,
  SupplierInvoiceInput,
  SupplierPayment,
  SupplierPaymentInput,
  TrendRow,
} from "../types";

type Opts = { accessToken: string };
const get = <T>(t: string, path: string) => apiClient.get<T>(path, { accessToken: t } satisfies Opts);
const post = <T>(t: string, path: string, body?: unknown) => apiClient.post<T>(path, body, { accessToken: t });
const patch = <T>(t: string, path: string, body: unknown) => apiClient.patch<T>(path, body, { accessToken: t });

/** Purchasing documents and reports. pos-api checks every permission and location. */
export const purchasingService = {
  orders: {
    list: (t: string, p: OrderListParams) => get<ListResult<PurchaseOrder>>(t, `/api/purchase-orders${toQuery(p)}`),
    get: (t: string, id: string) => get<PurchaseOrder>(t, `/api/purchase-orders/${id}`),
    create: (t: string, input: PurchaseOrderInput) => post<PurchaseOrder>(t, "/api/purchase-orders", input),
    update: (t: string, id: string, input: Partial<PurchaseOrderInput>) =>
      patch<PurchaseOrder>(t, `/api/purchase-orders/${id}`, input),
    order: (t: string, id: string) => post<PurchaseOrder>(t, `/api/purchase-orders/${id}/order`),
    cancel: (t: string, id: string) => post<PurchaseOrder>(t, `/api/purchase-orders/${id}/cancel`),
    close: (t: string, id: string) => post<PurchaseOrder>(t, `/api/purchase-orders/${id}/close`),
  },
  receipts: {
    list: (t: string, p: ReceiptListParams) => get<ListResult<GoodsReceipt>>(t, `/api/goods-receipts${toQuery(p)}`),
    get: (t: string, id: string) => get<GoodsReceipt>(t, `/api/goods-receipts/${id}`),
    create: (t: string, input: GoodsReceiptInput) => post<GoodsReceipt>(t, "/api/goods-receipts", input),
    update: (t: string, id: string, input: Partial<GoodsReceiptInput>) =>
      patch<GoodsReceipt>(t, `/api/goods-receipts/${id}`, input),
    confirm: (t: string, id: string, allowOverReceive = false) =>
      post<GoodsReceipt>(t, `/api/goods-receipts/${id}/confirm`, { allowOverReceive }),
    cancel: (t: string, id: string) => post<GoodsReceipt>(t, `/api/goods-receipts/${id}/cancel`),
  },
  invoices: {
    list: (t: string, p: InvoiceListParams) =>
      get<ListResult<SupplierInvoice>>(t, `/api/supplier-invoices${toQuery(p)}`),
    get: (t: string, id: string) => get<SupplierInvoice>(t, `/api/supplier-invoices/${id}`),
    create: (t: string, input: SupplierInvoiceInput) => post<SupplierInvoice>(t, "/api/supplier-invoices", input),
    update: (t: string, id: string, input: Partial<SupplierInvoiceInput>) =>
      patch<SupplierInvoice>(t, `/api/supplier-invoices/${id}`, input),
    void: (t: string, id: string, reason: string) =>
      post<SupplierInvoice>(t, `/api/supplier-invoices/${id}/void`, { reason }),
  },
  payments: {
    list: (t: string, p: PaymentListParams) =>
      get<ListResult<SupplierPayment>>(t, `/api/supplier-payments${toQuery(p)}`),
    get: (t: string, id: string) => get<SupplierPayment>(t, `/api/supplier-payments/${id}`),
    create: (t: string, input: SupplierPaymentInput) => post<SupplierPayment>(t, "/api/supplier-payments", input),
    void: (t: string, id: string, reason: string) =>
      post<SupplierPayment>(t, `/api/supplier-payments/${id}/void`, { reason }),
  },
  returns: {
    list: (t: string, p: ReturnListParams) => get<ListResult<PurchaseReturn>>(t, `/api/purchase-returns${toQuery(p)}`),
    get: (t: string, id: string) => get<PurchaseReturn>(t, `/api/purchase-returns/${id}`),
    create: (t: string, input: PurchaseReturnInput) => post<PurchaseReturn>(t, "/api/purchase-returns", input),
    update: (t: string, id: string, input: Partial<PurchaseReturnInput>) =>
      patch<PurchaseReturn>(t, `/api/purchase-returns/${id}`, input),
    send: (t: string, id: string) => post<PurchaseReturn>(t, `/api/purchase-returns/${id}/send`),
    settle: (t: string, id: string, input: SettleInput) =>
      post<PurchaseReturn>(t, `/api/purchase-returns/${id}/settle`, input),
    cancel: (t: string, id: string) => post<PurchaseReturn>(t, `/api/purchase-returns/${id}/cancel`),
  },
  report: {
    summary: (t: string, p: PurchaseReportParams) =>
      get<Report<SummaryRow, Record<string, number>>>(t, `/api/reports/purchasing/summary${toQuery(p)}`),
    bySupplier: (t: string, p: PurchaseReportParams) =>
      get<
        Report<
          BySupplierRow,
          {
            suppliers: number;
            orders: number;
            receipts: number;
            ordered?: number;
            received?: number;
            returned?: number;
          }
        >
      >(t, `/api/reports/purchasing/by-supplier${toQuery(p)}`),
    byProduct: (t: string, p: PurchaseReportParams) =>
      get<Report<ByProductRow, { items: number; orderedValue?: number; receivedValue?: number }>>(
        t,
        `/api/reports/purchasing/by-product${toQuery(p)}`,
      ),
    balances: (t: string, p: PurchaseReportParams) =>
      get<Report<BalanceRow, Omit<BalanceRow, "supplierId" | "supplier" | "invoices"> & { suppliers: number }>>(
        t,
        `/api/reports/purchasing/balances${toQuery(p)}`,
      ),
    returns: (t: string, p: PurchaseReportParams) =>
      get<Report<ReturnsRow, { returns: number; lines: number; value?: number }>>(
        t,
        `/api/reports/purchasing/returns${toQuery(p)}`,
      ),
    trend: (t: string, p: PurchaseReportParams) =>
      get<Report<TrendRow, { orders: number; receipts: number; ordered?: number; received?: number }>>(
        t,
        `/api/reports/purchasing/trend${toQuery(p)}`,
      ),
  },
};
