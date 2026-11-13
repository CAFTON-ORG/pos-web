import type { SaleSummary } from "@/features/register/types";
import type { OrderStatus } from "@/features/purchasing/types";

export type { PeriodParams } from "@/features/analytics/types";

/** The window the API worked out, in store-local days. */
export type OverviewWindow = {
  preset: "today" | "week" | "month" | null;
  from: string;
  to: string;
  days: number;
  previousFrom: string;
  previousTo: string;
  /** Charts over more than two months are by week (each dated by its Monday). */
  groupBy: "day" | "week";
};

/** A figure for the period next to the same number of days just before. Money in pesos. */
export type Metric = { value: number; previous: number };

export type ReorderItem = {
  product: { id: string; name: string; category: string | null };
  variant: { id: string; name: string; sku: string | null; unit: { symbol: string } };
  quantity: string;
  lowStockThreshold: string | null;
  isLow: boolean;
  isOut: boolean;
};

export type RecentPurchaseOrder = {
  id: string;
  label: string;
  status: OrderStatus;
  supplier: { id: string; name: string };
  location: { id: string; name: string };
  orderDate: string;
  expectedDate: string | null;
  percentReceived: number;
  /** Pesos. Only with COST_VIEW. */
  total?: number;
};

export type TrendPoint = { period: string; value: number };

/**
 * `GET /api/analytics/overview`, money converted to pesos. Anything the viewer
 * may not see is missing (never zero), and its card isn't rendered.
 */
export type Overview = {
  window: OverviewWindow;
  scope: "store" | "mine";
  totalSales: Metric;
  transactions: Metric;
  /** COST_VIEW. */
  grossProfit?: Metric & { itemsWithoutCost: number };
  /** PURCHASING_VIEW and COST_VIEW: goods accepted on receipts confirmed in the period. */
  totalPurchases?: Metric & { receipts: number };
  /** INVENTORY_VIEW: stock now at one location. */
  inventoryLocation?: { id: string; name: string };
  /** …and COST_VIEW. */
  inventoryValue?: number;
  trackedItems?: number;
  lowStock?: number;
  outOfStock?: number;
  reorder?: ReorderItem[];
  salesTrend: (TrendPoint & { transactions: number; previous: number | null })[];
  purchasesTrend?: (TrendPoint & { receipts: number })[];
  recentSales: SaleSummary[];
  /** PURCHASING_VIEW. */
  recentPurchaseOrders?: RecentPurchaseOrder[];
};
