"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/features/auth/hooks/use-session";
import { catalogKey } from "@/features/products/hooks/use-products";
import { salesService, type ListSalesParams, type RefundInput } from "@/features/register/services/sales.service";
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
