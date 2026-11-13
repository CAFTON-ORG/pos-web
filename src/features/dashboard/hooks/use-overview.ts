"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useSession } from "@/features/auth/hooks/use-session";
import { useMe } from "@/features/auth/hooks/use-me";
import { analyticsKey } from "@/features/analytics/hooks/use-sales-analytics";
import { overviewService } from "../services/overview.service";
import type { PeriodParams } from "../types";

/** How often the overview refreshes on its own while the dashboard is open, so new sales show up. */
const REFRESH_MS = 60_000;

/**
 * The dashboard's figures for a period. What's in it depends on who's asking
 * (pos-api leaves out what they may not see), so it's cached per person. The
 * previous period stays on screen while a new one loads.
 */
export function useOverview(period: PeriodParams | null) {
  const { data: session } = useSession();
  const { data: me } = useMe();

  return useQuery({
    queryKey: [...analyticsKey, "overview", me?.id, me?.permissions, period],
    queryFn: () => overviewService.get(session!.accessToken, period!),
    enabled: !!session && !!me && !!period,
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
    refetchOnWindowFocus: true,
    staleTime: 0,
  });
}
