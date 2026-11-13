import { apiClient } from "@/lib/api/client";
import { toQuery } from "@/lib/api/query";
import type { PaymentMethod } from "@/features/register/types";

/**
 * pos-api's `/api/reports/business/*`: the owner's consolidated figures, each
 * added up from the module reports' own queries. All need REPORTS_VIEW and
 * COST_VIEW; what's owed and paid to suppliers needs SUPPLIER_PAYMENTS too
 * (left out of purchasing analysis without it; cash flow refuses).
 * Money is centavos; percentages are 0–100.
 */

export type BusinessGroupBy = "day" | "week" | "month";

export type BusinessReportParams = {
  /** ISO instants; `to` is exclusive. At most a year apart. */
  from: string;
  to: string;
  groupBy?: BusinessGroupBy;
  locationId?: string;
  categoryId?: string;
};

type Window = { from: string; to: string };

export type SalesPerformanceReport = Window & {
  rows: { period: string; transactions: number; net: number; averageSale: number }[];
  comparison: {
    key: "net" | "transactions" | "averageSale" | "unitsSold";
    label: string;
    value: number;
    previous: number;
    change: number | null;
  }[];
  totals: {
    groupBy: BusinessGroupBy;
    net: number;
    transactions: number;
    averageSale: number;
    unitsSold: number;
    previousNet: number;
    previousTransactions: number;
    previousAverageSale: number;
    netChange: number | null;
  };
  previous: Window;
};

export type PurchasingAnalysisReport = Window & {
  /** The five biggest suppliers by goods accepted, then everyone else as one row (supplierId null). */
  rows: {
    supplierId: string | null;
    supplier: string;
    orders: number;
    receipts: number;
    ordered: number;
    received: number;
    returned: number;
    share: number;
  }[];
  totals: {
    ordered: number;
    received: number;
    returned: number;
    netPurchases: number;
    invoiced?: number;
    paid?: number;
    suppliers: number;
    topSupplierShare: number;
    topThreeShare: number;
  };
  /** As of today. Null without SUPPLIER_PAYMENTS. */
  payables: {
    suppliers: number;
    owed: number;
    overdue: number;
    over90: number;
    unappliedCredit: number;
    net: number;
  } | null;
};

export type InventoryValuationReport = Window & {
  rows: {
    categoryId: string | null;
    category: string;
    start: number;
    end: number;
    change: number;
    changePct: number | null;
  }[];
  totals: {
    start: number;
    end: number;
    change: number;
    changePct: number | null;
    cogs: number;
    averageInventory: number;
    turnover: number | null;
    days: number;
    daysOfInventory: number | null;
  };
};

export type ProfitAndLossReport = Window & {
  rows: { key: string; label: string; amount: number; kind: "line" | "subtotal" | "total" }[];
  byCategory: { category: string; net: number; cost: number; profit: number; margin: number | null }[];
  totals: {
    grossSales: number;
    discounts: number;
    lessVat: number;
    refunded: number;
    net: number;
    withoutCostNet: number;
    withoutCostItems: number;
    cogs: number;
    grossProfit: number;
    margin: number | null;
  };
};

export type RevenueVsExpensesReport = Window & {
  /** `month` is "2026-03". `invoiced` only with SUPPLIER_PAYMENTS. */
  rows: {
    month: string;
    revenue: number;
    cogs: number;
    grossProfit: number;
    margin: number | null;
    purchases: number;
    invoiced?: number;
  }[];
  totals: {
    revenue: number;
    cogs: number;
    grossProfit: number;
    margin: number | null;
    purchases: number;
    invoiced?: number;
  };
};

export type SupplierPaymentMethod = "CASH" | "BANK_TRANSFER" | "CHECK" | "GCASH" | "OTHER";

export type CashFlowReport = Window & {
  rows: {
    period: string;
    collected: number;
    refunded: number;
    cashIn: number;
    cashOut: number;
    net: number;
    cumulative: number;
  }[];
  byMethod: {
    in: { method: PaymentMethod; collected: number; refunded: number; net: number }[];
    out: { method: SupplierPaymentMethod; amount: number; payments: number }[];
  };
  totals: {
    groupBy: BusinessGroupBy;
    collected: number;
    refunded: number;
    cashIn: number;
    cashOut: number;
    net: number;
  };
};

const get =
  <T>(path: string) =>
  (accessToken: string, params: BusinessReportParams) =>
    apiClient.get<T>(`/api/reports/business/${path}${toQuery(params)}`, { accessToken });

export const businessReportsService = {
  salesPerformance: get<SalesPerformanceReport>("sales-performance"),
  purchasingAnalysis: get<PurchasingAnalysisReport>("purchasing-analysis"),
  inventoryValuation: get<InventoryValuationReport>("inventory-valuation"),
  profitAndLoss: get<ProfitAndLossReport>("profit-and-loss"),
  revenueVsExpenses: get<RevenueVsExpensesReport>("revenue-vs-expenses"),
  cashFlow: get<CashFlowReport>("cash-flow"),
};
