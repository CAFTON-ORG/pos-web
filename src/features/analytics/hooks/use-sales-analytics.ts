"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useSession } from "@/features/auth/hooks/use-session";
import { useMe } from "@/features/auth/hooks/use-me";
import { analyticsService } from "../services/analytics.service";
import type { PeriodParams } from "../types";

export const analyticsKey = ["analytics"] as const;

/** Sales for the dashboard, scoped by role: the whole store for admins, the
 * signed-in employee's own sales otherwise. Keeps the previous period on
 * screen while a new one loads, so switching periods never flashes a skeleton. */
export function useSalesAnalytics(period: PeriodParams | null) {
  const { data: session } = useSession();
  const { data: me } = useMe();
  const scope = me?.role === "ADMIN" ? "store" : "mine";

  return useQuery({
    queryKey: [...analyticsKey, "sales", scope, me?.id, period],
    queryFn: () => analyticsService.getSales(session!.accessToken, { period: period!, scope }),
    enabled: !!session && !!me && !!period,
    placeholderData: keepPreviousData,
  });
}
