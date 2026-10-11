"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useSession } from "@/features/auth/hooks/use-session";
import { useMe } from "@/features/auth/hooks/use-me";
import { analyticsService } from "../services/analytics.service";
import type { AnalyticsRange } from "../types";

export const analyticsKey = ["analytics"] as const;

/** Sales for the dashboard, scoped by role: the whole store for admins, the
 * signed-in employee's own sales otherwise. Keeps the previous range on
 * screen while a new one loads, so switching ranges never flashes a skeleton. */
export function useSalesAnalytics(range: AnalyticsRange) {
  const { data: session } = useSession();
  const { data: me } = useMe();
  const scope = me?.role === "ADMIN" ? "store" : "mine";

  return useQuery({
    queryKey: [...analyticsKey, "sales", scope, me?.id, range],
    queryFn: () => analyticsService.getSales(session!.accessToken, { range, scope, userId: me!.id }),
    enabled: !!session && !!me,
    placeholderData: keepPreviousData,
  });
}
