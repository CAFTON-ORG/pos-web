import { apiClient } from "@/lib/api/client";
import { toQuery, type ListResult } from "@/lib/api/query";
import type {
  AdjustmentTotalRow,
  LedgerEntry,
  LedgerParams,
  MoverRow,
  MovementTotalRow,
  ReceiveTransferInput,
  Report,
  ReportParams,
  StockStatusRow,
  StockTransfer,
  TransferInput,
  TransferStatus,
  ValuationRow,
} from "../types";

/** The stock ledger, transfers and inventory reports (pos-api checks every permission and location). */
export const inventoryService = {
  movements: (accessToken: string, params: LedgerParams) =>
    apiClient.get<ListResult<LedgerEntry>>(`/api/inventory/movements${toQuery(params)}`, { accessToken }),
  adjustments: (accessToken: string, params: LedgerParams) =>
    apiClient.get<ListResult<LedgerEntry>>(`/api/inventory/adjustments${toQuery(params)}`, { accessToken }),

  transfers: (
    accessToken: string,
    params: { page?: number; pageSize?: number; status?: TransferStatus; locationId?: string },
  ) => apiClient.get<ListResult<StockTransfer>>(`/api/transfers${toQuery(params)}`, { accessToken }),
  transfer: (accessToken: string, id: string) => apiClient.get<StockTransfer>(`/api/transfers/${id}`, { accessToken }),
  createTransfer: (accessToken: string, input: TransferInput) =>
    apiClient.post<StockTransfer>("/api/transfers", input, { accessToken }),
  updateTransfer: (accessToken: string, id: string, input: Partial<Omit<TransferInput, "fromLocationId">>) =>
    apiClient.patch<StockTransfer>(`/api/transfers/${id}`, input, { accessToken }),
  dispatchTransfer: (accessToken: string, id: string) =>
    apiClient.post<StockTransfer>(`/api/transfers/${id}/dispatch`, undefined, { accessToken }),
  receiveTransfer: (accessToken: string, id: string, input: ReceiveTransferInput) =>
    apiClient.post<StockTransfer>(`/api/transfers/${id}/receive`, input, { accessToken }),
  cancelTransfer: (accessToken: string, id: string) =>
    apiClient.post<StockTransfer>(`/api/transfers/${id}/cancel`, undefined, { accessToken }),

  report: {
    valuation: (t: string, p: ReportParams) =>
      apiClient.get<Report<ValuationRow, { items: number; inStock: number; withoutCost: number; value: number }>>(
        `/api/reports/inventory/valuation${toQuery(p)}`,
        { accessToken: t },
      ),
    stockStatus: (t: string, p: ReportParams) =>
      apiClient.get<Report<StockStatusRow, { out: number; low: number }>>(
        `/api/reports/inventory/stock-status${toQuery(p)}`,
        {
          accessToken: t,
        },
      ),
    movers: (t: string, p: ReportParams) =>
      apiClient.get<Report<MoverRow, { items: number; notSold: number; revenue: number }>>(
        `/api/reports/inventory/movers${toQuery(p)}`,
        { accessToken: t },
      ),
    movements: (t: string, p: ReportParams) =>
      apiClient.get<Report<MovementTotalRow, { count: number }>>(`/api/reports/inventory/movements${toQuery(p)}`, {
        accessToken: t,
      }),
    adjustments: (t: string, p: ReportParams) =>
      apiClient.get<Report<AdjustmentTotalRow, { count: number; lost?: number; gained?: number }>>(
        `/api/reports/inventory/adjustments${toQuery(p)}`,
        { accessToken: t },
      ),
  },
};
