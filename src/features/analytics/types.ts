/** The period every dashboard card is scoped to, as pos-api takes it: a preset, or custom local days (inclusive). */
export type PeriodParams = { preset: "today" | "week" | "month" } | { from: string; to: string };

/** The Sales page's own period filter (see sales-view.tsx). */
export type SalesPageRange = "today" | "week" | "month" | "quarter" | "all";

/** Admins see the whole store; employees see only the sales they rang up. */
export type AnalyticsScope = "store" | "mine";

export type PaymentMethod = "cash" | "gcash" | "card" | "other";

/** A figure for the selected period next to the same number of days just before it. */
export type Metric = { value: number; previous: number };

export type SalesSummary = {
  revenue: Metric;
  transactions: Metric;
  averageSale: Metric;
  itemsSold: Metric;
  /** Net sales minus cost, from the cost recorded on each item sold. Only with COST_VIEW. */
  grossProfit?: Metric;
  /** Items sold before they had a cost, so left out of gross profit. Only with COST_VIEW. */
  itemsWithoutCost?: number;
};

export type DailySales = { date: string; revenue: number; transactions: number };

/** Average sales in each hour the store is open, across the period. */
export type HourlySales = { hour: number; revenue: number };

export type CategorySales = { category: string; revenue: number };

export type PaymentMix = { method: PaymentMethod; revenue: number; transactions: number };

export type TopProduct = { name: string; category: string; quantity: number; revenue: number };

/** `GET /api/analytics/sales`, with money converted from centavos to pesos (see analytics.service.ts). */
export type SalesAnalytics = {
  /** The local days covered (inclusive) and the ones compared with. */
  window: { from: string; to: string; days: number; previousFrom: string; previousTo: string };
  scope: AnalyticsScope;
  summary: SalesSummary;
  daily: DailySales[];
  hourly: HourlySales[];
  byCategory: CategorySales[];
  paymentMix: PaymentMix[];
  topProducts: TopProduct[];
};
