import { apiClient } from "@/lib/api/client";
import { periodQuery } from "@/features/analytics/services/analytics.service";
import type { Metric, Overview, PeriodParams } from "../types";

const pesos = (centavos: number) => centavos / 100;
const pesoMetric = <T extends Metric>(m: T): T => ({ ...m, value: pesos(m.value), previous: pesos(m.previous) });

export const overviewService = {
  /** pos-api sends centavos; the dashboard works in pesos, like the sales analytics. */
  get: async (accessToken: string, period: PeriodParams): Promise<Overview> => {
    const data = await apiClient.get<Overview>(`/api/analytics/overview?${periodQuery(period)}`, { accessToken });
    return {
      ...data,
      totalSales: pesoMetric(data.totalSales),
      ...(data.grossProfit && { grossProfit: pesoMetric(data.grossProfit) }),
      ...(data.totalPurchases && { totalPurchases: pesoMetric(data.totalPurchases) }),
      ...(data.inventoryValue !== undefined && { inventoryValue: pesos(data.inventoryValue) }),
      salesTrend: data.salesTrend.map((p) => ({
        ...p,
        value: pesos(p.value),
        previous: p.previous === null ? null : pesos(p.previous),
      })),
      ...(data.purchasesTrend && { purchasesTrend: data.purchasesTrend.map((p) => ({ ...p, value: pesos(p.value) })) }),
      ...(data.recentPurchaseOrders && {
        recentPurchaseOrders: data.recentPurchaseOrders.map((o) => ({
          ...o,
          ...(o.total !== undefined && { total: pesos(o.total) }),
        })),
      }),
    };
  },
};
