import { apiClient } from "@/lib/api/client";
import type { AnalyticsRange, AnalyticsScope, Metric, SalesAnalytics } from "../types";

export type SalesAnalyticsParams = { range: AnalyticsRange; scope: AnalyticsScope };

const pesos = (centavos: number) => centavos / 100;
const pesoMetric = (m: Metric): Metric => ({ value: pesos(m.value), previous: pesos(m.previous) });

export const analyticsService = {
  /**
   * pos-api sends money in centavos like everywhere else; the charts work in
   * pesos, so it's converted here and nothing above this changes. Employees
   * always get their own sales, whatever scope is asked for.
   */
  getSales: async (accessToken: string, { range, scope }: SalesAnalyticsParams): Promise<SalesAnalytics> => {
    const data = await apiClient.get<SalesAnalytics>(`/api/analytics/sales?range=${range}&scope=${scope}`, {
      accessToken,
    });
    const { summary } = data;
    return {
      ...data,
      summary: {
        ...summary,
        revenue: pesoMetric(summary.revenue),
        averageSale: pesoMetric(summary.averageSale),
        ...(summary.grossProfit && { grossProfit: pesoMetric(summary.grossProfit) }),
      },
      daily: data.daily.map((d) => ({ ...d, revenue: pesos(d.revenue) })),
      hourly: data.hourly.map((h) => ({ ...h, revenue: pesos(h.revenue) })),
      byCategory: data.byCategory.map((c) => ({ ...c, revenue: pesos(c.revenue) })),
      paymentMix: data.paymentMix.map((m) => ({ ...m, revenue: pesos(m.revenue) })),
      topProducts: data.topProducts.map((p) => ({ ...p, revenue: pesos(p.revenue) })),
    };
  },
};
