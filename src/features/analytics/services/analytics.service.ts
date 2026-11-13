import { apiClient } from "@/lib/api/client";
import type { AnalyticsScope, Metric, PeriodParams, SalesAnalytics } from "../types";

export type SalesAnalyticsParams = { period: PeriodParams; scope: AnalyticsScope };

/** "preset=week" or "from=2026-11-01&to=2026-11-12". */
export function periodQuery(period: PeriodParams) {
  return "preset" in period ? `preset=${period.preset}` : `from=${period.from}&to=${period.to}`;
}

const pesos = (centavos: number) => centavos / 100;
const pesoMetric = (m: Metric): Metric => ({ value: pesos(m.value), previous: pesos(m.previous) });

export const analyticsService = {
  /**
   * pos-api sends money in centavos like everywhere else; the charts work in
   * pesos, so it's converted here and nothing above this changes. Employees
   * always get their own sales, whatever scope is asked for.
   */
  getSales: async (accessToken: string, { period, scope }: SalesAnalyticsParams): Promise<SalesAnalytics> => {
    const data = await apiClient.get<SalesAnalytics>(`/api/analytics/sales?${periodQuery(period)}&scope=${scope}`, {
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
