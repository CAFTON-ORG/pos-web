import { buildSalesSample } from "../data/sales-sample";
import type { AnalyticsRange, AnalyticsScope, SalesAnalytics } from "../types";

export type SalesAnalyticsParams = { range: AnalyticsRange; scope: AnalyticsScope; userId: string };

export const analyticsService = {
  /**
   * Sample data for now — pos-api doesn't record sales yet. Once it exposes
   * `GET /api/analytics/sales?range=&scope=` returning `SalesAnalytics`, swap
   * the body for:
   *   apiClient.get<SalesAnalytics>(`/api/analytics/sales?range=${range}&scope=${scope}`, { accessToken })
   * Everything above this service (hook, charts) stays as it is.
   */
  getSales: async (_accessToken: string, { range, scope, userId }: SalesAnalyticsParams): Promise<SalesAnalytics> =>
    buildSalesSample(range, scope, userId),
};
