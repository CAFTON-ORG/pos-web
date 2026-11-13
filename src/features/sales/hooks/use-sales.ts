"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/features/auth/hooks/use-session";
import { catalogKey } from "@/features/products/hooks/use-products";
import {
  salesService,
  type ListSalesParams,
  type RefundInput,
  type ReturnsParams,
  type SalesFilterParams,
} from "@/features/register/services/sales.service";
import type { Sale } from "@/features/register/types";

/** Prefix key for every sales query. */
export const salesKey = ["sales"] as const;

export function useSales(params: ListSalesParams) {
  const { data: session } = useSession();

  return useQuery({
    queryKey: [...salesKey, "list", params],
    queryFn: () => salesService.list(session!.accessToken, params),
    enabled: !!session,
    placeholderData: keepPreviousData,
  });
}

/** How often to look for new sales while the view includes today. */
const WATCH_INTERVAL_MS = 20_000;

/**
 * Watches for new sales under the same filters without touching the list on
 * screen: one tiny page (the newest sale and the total), polled while the tab
 * is visible. The page compares its total with the list's to offer "N new".
 */
export function useNewestSale(filters: SalesFilterParams, watch: boolean) {
  const { data: session } = useSession();

  return useQuery({
    queryKey: [...salesKey, "newest", filters],
    queryFn: () => salesService.list(session!.accessToken, { ...filters, page: 1, pageSize: 1 }),
    enabled: !!session && watch,
    refetchInterval: watch ? WATCH_INTERVAL_MS : false,
    refetchIntervalInBackground: false,
  });
}

/** Totals for the filtered sales (the summary strip). */
export function useSalesSummary(filters: SalesFilterParams) {
  const { data: session } = useSession();

  return useQuery({
    queryKey: [...salesKey, "summary", filters],
    queryFn: () => salesService.summary(session!.accessToken, filters),
    enabled: !!session,
    placeholderData: keepPreviousData,
  });
}

/** Admin only: the Sales Returns list. */
export function useSalesReturns(params: ReturnsParams) {
  const { data: session } = useSession();

  return useQuery({
    queryKey: [...salesKey, "returns", params],
    queryFn: () => salesService.returns(session!.accessToken, params),
    enabled: !!session,
    placeholderData: keepPreviousData,
  });
}

export function useSale(id: string | null) {
  const { data: session } = useSession();

  return useQuery({
    queryKey: [...salesKey, "detail", id],
    queryFn: () => salesService.get(session!.accessToken, id!),
    enabled: !!session && !!id,
  });
}

/** After a void or refund: the sale itself, the list, and stock (it went back on the shelf). */
function useAfterChange() {
  const queryClient = useQueryClient();
  return (sale: Sale) => {
    queryClient.setQueryData([...salesKey, "detail", sale.id], sale);
    return Promise.all([
      queryClient.invalidateQueries({ queryKey: [...salesKey, "list"] }),
      queryClient.invalidateQueries({ queryKey: [...salesKey, "summary"] }),
      queryClient.invalidateQueries({ queryKey: [...salesKey, "returns"] }),
      queryClient.invalidateQueries({ queryKey: catalogKey }),
    ]);
  };
}

export function useVoidSale() {
  const { data: session } = useSession();
  const afterChange = useAfterChange();

  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => salesService.void(session!.accessToken, id, reason),
    onSuccess: afterChange,
  });
}

export function useRefundSale() {
  const { data: session } = useSession();
  const afterChange = useAfterChange();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: RefundInput }) =>
      salesService.refund(session!.accessToken, id, input),
    onSuccess: afterChange,
  });
}
