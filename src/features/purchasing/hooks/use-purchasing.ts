"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { useMe } from "@/features/auth/hooks/use-me";
import { useSession } from "@/features/auth/hooks/use-session";
import type { Permission } from "@/features/auth/types";
import { useMyLocations } from "@/features/locations/hooks/use-locations";
import { catalogKey } from "@/features/products/hooks/use-products";
import { useStoreSettings } from "@/features/products/hooks/use-store-settings";
import { supplierHooks } from "@/features/suppliers/hooks/use-suppliers";
import { purchasingService } from "../services/purchasing.service";
import type { PurchaseReportParams } from "../types";

export const purchasingKey = ["purchasing"] as const;

type Kind = "orders" | "receipts" | "invoices" | "payments" | "returns";

/** One page of a purchasing list, e.g. `usePurchasingList("orders", params)`. */
export function usePurchasingList<K extends Kind>(
  kind: K,
  params: Parameters<(typeof purchasingService)[K]["list"]>[1],
  enabled = true,
): UseQueryResult<Awaited<ReturnType<(typeof purchasingService)[K]["list"]>>, Error> {
  const { data: session } = useSession();
  return useQuery({
    queryKey: [...purchasingKey, kind, "list", params],
    queryFn: () => purchasingService[kind].list(session!.accessToken, params as never) as never,
    enabled: enabled && !!session,
    placeholderData: keepPreviousData,
    retry: false,
  });
}

/** One document, from `?order=` etc. Nothing while it's null or "new". */
export function usePurchasingDoc<K extends Kind>(
  kind: K,
  id: string | null,
): UseQueryResult<Awaited<ReturnType<(typeof purchasingService)[K]["get"]>>, Error> {
  const { data: session } = useSession();
  return useQuery({
    queryKey: [...purchasingKey, kind, "detail", id],
    queryFn: () => purchasingService[kind].get(session!.accessToken, id!) as never,
    enabled: !!id && id !== "new" && !!session,
    retry: false,
  });
}

/**
 * A purchasing change, e.g. `usePurchasingAction((t, id: string) => purchasingService.orders.order(t, id))`.
 * Purchasing moves stock, costs and what suppliers are owed, so afterwards
 * purchasing, the catalog (stock, ledger, reports) and suppliers are all refreshed.
 */
export function usePurchasingAction<Input, Result>(run: (accessToken: string, input: Input) => Promise<Result>) {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Input) => run(session!.accessToken, input),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: purchasingKey }),
        queryClient.invalidateQueries({ queryKey: catalogKey }),
        queryClient.invalidateQueries({ queryKey: supplierHooks.allKey }),
      ]),
  });
}

/** One purchasing report. */
export function usePurchaseReport<T>(
  name: string,
  params: PurchaseReportParams,
  fetch: (accessToken: string) => Promise<T>,
  enabled = true,
): UseQueryResult<T, Error> {
  const { data: session } = useSession();
  return useQuery<T>({
    queryKey: [...purchasingKey, "reports", name, params],
    queryFn: () => fetch(session!.accessToken),
    enabled: enabled && !!session,
    placeholderData: keepPreviousData,
    retry: false,
  });
}

/** What the signed-in person may do in Purchasing. Tidiness only: pos-api checks every request. */
export function usePurchasingAccess() {
  const { data: me } = useMe();
  // `/auth/me` sends the effective set, so an admin has every permission here.
  const can = (p: Permission) => !!me?.permissions.includes(p);
  return {
    ready: !!me,
    isAdmin: me?.role === "ADMIN",
    canView: can("PURCHASING_VIEW"),
    canManage: can("PURCHASING_MANAGE"),
    canPay: can("SUPPLIER_PAYMENTS"),
    canViewCost: can("COST_VIEW"),
    canReport: can("REPORTS_VIEW"),
  };
}

/** Active suppliers for pickers: one business has few enough to list them all. */
/**
 * Where new orders and deliveries go unless another is picked: the store's
 * receiving location (Settings), when it's active and this person works
 * there. Undefined otherwise, so the form falls back to the current location.
 */
export function useReceivingLocationId() {
  const { data: settings } = useStoreSettings();
  const { data: locations } = useMyLocations();
  const id = settings?.preferences.defaultReceivingLocationId;
  return id && locations?.some((l) => l.id === id) ? id : undefined;
}

export function useSupplierOptions(enabled = true) {
  const list = supplierHooks.useList({ status: "ACTIVE", pageSize: 100, sort: "name", dir: "asc" }, enabled);
  return { ...list, suppliers: list.data?.items ?? [] };
}
