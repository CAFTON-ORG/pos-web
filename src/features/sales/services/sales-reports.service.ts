import { apiClient } from "@/lib/api/client";
import { toQuery } from "@/lib/api/query";
import type { PaymentMethod, RefundReason } from "@/features/register/types";

/**
 * pos-api's `/api/reports/sales/*`: each needs REPORTS_VIEW, gross profit
 * COST_VIEW too. Money is centavos; shares and margins are percentages (0–100).
 * Every report answers with `rows` and `totals` (the shape the shared export
 * will read) plus the window it covered.
 */

export type GroupBy = "day" | "week" | "month";

export type SalesReportParams = {
  /** ISO instants; `to` is exclusive. At most a year apart. */
  from: string;
  to: string;
  groupBy?: GroupBy;
  locationId?: string;
  categoryId?: string;
  cashierId?: string;
};

type Window = { from: string; to: string };

export type SalesSummaryReport = Window & {
  rows: { key: string; label: string; amount: number }[];
  totals: {
    transactions: number;
    grossSales: number;
    discounts: number;
    lessVat: number;
    sales: number;
    refunded: number;
    net: number;
    averageSale: number;
    unitsSold: number;
  };
};

export type SalesByPeriodReport = Window & {
  /** `period` is the local date the day, week (Monday) or month starts on. */
  rows: {
    period: string;
    transactions: number;
    sales: number;
    refunded: number;
    net: number;
    averageSale: number;
    unitsSold: number;
  }[];
  totals: { groupBy: GroupBy; transactions: number; sales: number; refunded: number; net: number; unitsSold: number };
};

export type SalesByProductReport = Window & {
  rows: {
    variantId: string;
    item: string;
    category: string;
    unit: string;
    quantity: string;
    transactions: number;
    net: number;
    share: number;
  }[];
  totals: { items: number; net: number };
};

export type SalesByCategoryReport = Window & {
  rows: {
    categoryId: string | null;
    category: string;
    unitsSold: number;
    transactions: number;
    net: number;
    share: number;
  }[];
  totals: { categories: number; unitsSold: number; net: number };
};

export type SalesByCashierReport = Window & {
  rows: {
    cashierId: string;
    cashier: string;
    transactions: number;
    sales: number;
    refunded: number;
    net: number;
    units: number;
    averageSale: number;
    share: number;
  }[];
  totals: { cashiers: number; transactions: number; sales: number; refunded: number; net: number };
};

export type SalesByPaymentReport = Window & {
  rows: {
    method: PaymentMethod;
    transactions: number;
    collected: number;
    refunded: number;
    net: number;
    share: number;
  }[];
  /** `wholeSales`: a category filter is on, and payments belong to whole sales. */
  totals: { collected: number; refunded: number; net: number; wholeSales: boolean };
};

export type DiscountsRefundsReport = Window & {
  rows: { kind: "LINE" | "ORDER" | "SENIOR" | "PWD"; label: string; amount: number; sales: number }[];
  refunds: {
    reasonCode: RefundReason;
    label: string;
    refunds: number;
    amount: number;
    lines: { restocked: number; damaged: number; notReturned: number };
  }[];
  totals: { discounts: number; lessVat: number; refunds: number; refunded: number };
};

export type GrossProfitReport = Window & {
  rows: {
    variantId: string;
    item: string;
    category: string;
    net: number;
    cost: number;
    profit: number;
    margin: number | null;
  }[];
  byCategory: { category: string; net: number; cost: number; profit: number; margin: number | null }[];
  /** Sold without a cost: left out of the profit. */
  withoutCost: { variantId: string; item: string; net: number }[];
  totals: {
    net: number;
    cost: number;
    profit: number;
    margin: number | null;
    withoutCostNet: number;
    withoutCostItems: number;
  };
};

const get =
  <T>(path: string) =>
  (accessToken: string, params: SalesReportParams) =>
    apiClient.get<T>(`/api/reports/sales/${path}${toQuery(params)}`, { accessToken });

export const salesReportsService = {
  summary: get<SalesSummaryReport>("summary"),
  byPeriod: get<SalesByPeriodReport>("by-period"),
  byProduct: get<SalesByProductReport>("by-product"),
  byCategory: get<SalesByCategoryReport>("by-category"),
  byCashier: get<SalesByCashierReport>("by-cashier"),
  byPaymentMethod: get<SalesByPaymentReport>("by-payment-method"),
  discountsRefunds: get<DiscountsRefundsReport>("discounts-refunds"),
  grossProfit: get<GrossProfitReport>("gross-profit"),
};
