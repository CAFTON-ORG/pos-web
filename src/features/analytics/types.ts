/** The period every dashboard chart is scoped to — one filter for all of them. */
export type AnalyticsRange = "7d" | "30d" | "90d";

export const RANGE_OPTIONS: { value: AnalyticsRange; label: string; days: number }[] = [
  { value: "7d", label: "7 days", days: 7 },
  { value: "30d", label: "30 days", days: 30 },
  { value: "90d", label: "90 days", days: 90 },
];

/** Admins see the whole store; employees see only the sales they rang up. */
export type AnalyticsScope = "store" | "mine";

export type PaymentMethod = "cash" | "gcash" | "card";

/** A figure for the selected period next to the same-length period before it. */
export type Metric = { value: number; previous: number };

export type SalesSummary = {
  revenue: Metric;
  transactions: Metric;
  averageSale: Metric;
  itemsSold: Metric;
};

export type DailySales = { date: string; revenue: number; transactions: number };

/** Average sales in each hour the store is open, across the period. */
export type HourlySales = { hour: number; revenue: number };

export type CategorySales = { category: string; revenue: number };

export type PaymentMix = { method: PaymentMethod; revenue: number; transactions: number };

export type TopProduct = { name: string; category: string; quantity: number; revenue: number };

/** Shape of the (future) `GET /api/analytics/sales` response. */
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
