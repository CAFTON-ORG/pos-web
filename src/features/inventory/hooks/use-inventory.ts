"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { useSession } from "@/features/auth/hooks/use-session";
import { catalogKey } from "@/features/products/hooks/use-products";
import { inventoryService } from "../services/inventory.service";
import type { LedgerParams, ReceiveTransferInput, ReportParams, TransferInput, TransferStatus } from "../types";

// Under the catalog's key: every stock change (restock, adjust, count, sale…) already refreshes it.
export const ledgerKey = [...catalogKey, "ledger"] as const;
export const transfersKey = [...catalogKey, "transfers"] as const;
export const inventoryReportsKey = [...catalogKey, "reports"] as const;

export function useLedger(kind: "movements" | "adjustments", params: LedgerParams, enabled = true) {
  const { data: session } = useSession();
  return useQuery({
    queryKey: [...ledgerKey, kind, params],
    queryFn: () => inventoryService[kind](session!.accessToken, params),
    enabled: enabled && !!session,
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function useTransfers(params: { page?: number; status?: TransferStatus; locationId?: string }, enabled = true) {
  const { data: session } = useSession();
  return useQuery({
    queryKey: [...transfersKey, "list", params],
    queryFn: () => inventoryService.transfers(session!.accessToken, params),
    enabled: enabled && !!session,
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function useTransfer(id: string | null) {
  const { data: session } = useSession();
  return useQuery({
    queryKey: [...transfersKey, "detail", id],
    queryFn: () => inventoryService.transfer(session!.accessToken, id!),
    enabled: !!id && id !== "new" && !!session,
    retry: false,
  });
}

/**
 * Create, change, dispatch, receive and cancel a transfer. Dispatch and receipt
 * move stock, so stock, the ledger and reports are refreshed too.
 */
export function useTransferActions() {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const token = () => session!.accessToken;
  // Covers the transfers, the ledger, reports and stock alike.
  const settle = () => queryClient.invalidateQueries({ queryKey: catalogKey });
  return {
    create: useMutation({
      mutationFn: (input: TransferInput) => inventoryService.createTransfer(token(), input),
      onSuccess: settle,
    }),
    update: useMutation({
      mutationFn: ({ id, input }: { id: string; input: Partial<Omit<TransferInput, "fromLocationId">> }) =>
        inventoryService.updateTransfer(token(), id, input),
      onSuccess: settle,
    }),
    dispatch: useMutation({
      mutationFn: (id: string) => inventoryService.dispatchTransfer(token(), id),
      onSuccess: settle,
    }),
    receive: useMutation({
      mutationFn: ({ id, input }: { id: string; input: ReceiveTransferInput }) =>
        inventoryService.receiveTransfer(token(), id, input),
      onSuccess: settle,
    }),
    cancel: useMutation({
      mutationFn: (id: string) => inventoryService.cancelTransfer(token(), id),
      onSuccess: settle,
    }),
  };
}

/** One inventory report, e.g. `useInventoryReport("movers", params, (t) => inventoryService.report.movers(t, params))`. */
export function useInventoryReport<T>(
  name: string,
  params: ReportParams,
  fetch: (accessToken: string) => Promise<T>,
  enabled = true,
): UseQueryResult<T, Error> {
  const { data: session } = useSession();
  return useQuery<T>({
    queryKey: [...inventoryReportsKey, name, params],
    queryFn: () => fetch(session!.accessToken),
    enabled: enabled && !!session,
    placeholderData: keepPreviousData,
    retry: false,
  });
}
