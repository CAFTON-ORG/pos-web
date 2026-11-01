/** The period every dashboard chart is scoped to — one filter for all of them. */
export type AnalyticsRange = "1d" | "7d" | "30d" | "90d";

/** The Sales page's own period filter (see sales-view.tsx). */
export type SalesPageRange = "today" | "week" | "month" | "quarter" | "all";

/** `label` names the period on the filter, `period` in a sentence ("…sales, the
 * last 7 days"), `previous` the period it's compared with. `sales` is the Sales
 * page range that matches it, for links into the list. */
export const RANGE_OPTIONS: {
  value: AnalyticsRange;
  label: string;
  period: string;
  previous: string;
  days: number;
  sales: SalesPageRange;
}[] = [
  { value: "1d", label: "Today", period: "today", previous: "yesterday", days: 1, sales: "today" },
  { value: "7d", label: "7 days", period: "the last 7 days", previous: "previous 7 days", days: 7, sales: "week" },
  { value: "30d", label: "30 days", period: "the last 30 days", previous: "previous 30 days", days: 30, sales: "month" },
  { value: "90d", label: "90 days", period: "the last 90 days", previous: "previous 90 days", days: 90, sales: "quarter" },
];

export const rangeOption = (range: AnalyticsRange) => RANGE_OPTIONS.find((r) => r.value === range)!;

export const isAnalyticsRange = (value: unknown): value is AnalyticsRange =>
  RANGE_OPTIONS.some((r) => r.value === value);

/** Admins see the whole store; employees see only the sales they rang up. */
export type AnalyticsScope = "store" | "mine";

export type PaymentMethod = "cash" | "gcash" | "card" | "other";

/** A figure for the selected period next to the same-length period before it. */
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
  range: AnalyticsRange;
  scope: AnalyticsScope;
  summary: SalesSummary;
  daily: DailySales[];
  hourly: HourlySales[];
  byCategory: CategorySales[];
  paymentMix: PaymentMix[];
  topProducts: TopProduct[];
};
