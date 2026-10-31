"use client";

import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useSession } from "@/features/auth/hooks/use-session";
import {
  MAX_PAGE_SIZE,
  productsService,
  type ListInventoryParams,
  type ListProductsParams,
} from "../services/products.service";
import type { CatalogStatus } from "../types";
import { useCatalogAccess } from "./use-catalog-access";

/** Prefix key for every catalog and inventory query — invalidating it refreshes all of them. */
export const catalogKey = ["catalog"] as const;

// Responses differ with cost visibility, so it's part of the keys that carry cost.

export function useUnits() {
  const { data: session } = useSession();

  return useQuery({
    queryKey: [...catalogKey, "units"],
    queryFn: () => productsService.listUnits(session!.accessToken),
    enabled: !!session,
    staleTime: Infinity,
  });
}

/** Active categories by default — the ones products can be filed under. */
export function useCategories() {
  const { data: session } = useSession();

  // For pickers: one page of the largest size. A store with more active
  // categories than that should search instead (see useCategoryPage).
  return useQuery({
    queryKey: [...catalogKey, "categories", "options"],
    queryFn: () => productsService.listCategories(session!.accessToken, { pageSize: MAX_PAGE_SIZE }),
    select: (page) => page.items,
    enabled: !!session,
  });
}

/** One page of categories, for managing them. */
export function useCategoryPage(params: { status: CatalogStatus; search?: string; page: number }) {
  const { data: session } = useSession();

  return useQuery({
    queryKey: [...catalogKey, "categories", "page", params],
    queryFn: () => productsService.listCategories(session!.accessToken, params),
    enabled: !!session,
    placeholderData: keepPreviousData,
  });
}

export function useProducts(params: ListProductsParams) {
  const { data: session } = useSession();
  const { canViewCost, ready } = useCatalogAccess();

  return useQuery({
    queryKey: [...catalogKey, "products", canViewCost, params],
    queryFn: () => productsService.list(session!.accessToken, params),
    enabled: ready && !!session,
    placeholderData: keepPreviousData,
  });
}

/** The Register's quick keys, in order. */
export function usePinnedProducts() {
  const { data: session } = useSession();
  const { canViewCost, ready } = useCatalogAccess();

  return useQuery({
    queryKey: [...catalogKey, "products", "pinned", canViewCost],
    queryFn: () => productsService.listPinned(session!.accessToken),
    enabled: ready && !!session,
  });
}

/** Active products a page at a time, for the Register's grid ("load more" fetches the next). */
export function useProductPages(params: Omit<ListProductsParams, "page">) {
  const { data: session } = useSession();
  const { canViewCost, ready } = useCatalogAccess();

  return useInfiniteQuery({
    queryKey: [...catalogKey, "products", "pages", canViewCost, params],
    queryFn: ({ pageParam }) => productsService.list(session!.accessToken, { ...params, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page * last.pageSize < last.total ? last.page + 1 : undefined),
    enabled: ready && !!session,
    placeholderData: keepPreviousData,
  });
}

export function useInventorySummary(enabled: boolean) {
  const { data: session } = useSession();
  const { canViewCost, ready } = useCatalogAccess();

  return useQuery({
    queryKey: [...catalogKey, "inventory", "summary", canViewCost],
    queryFn: () => productsService.inventorySummary(session!.accessToken),
    enabled: enabled && ready && !!session,
  });
}

export function useInventory(params: ListInventoryParams, enabled: boolean) {
  const { data: session } = useSession();
  const { canViewCost, ready } = useCatalogAccess();

  return useQuery({
    queryKey: [...catalogKey, "inventory", "list", canViewCost, params],
    queryFn: () => productsService.inventory(session!.accessToken, params),
    enabled: enabled && ready && !!session,
    placeholderData: keepPreviousData,
  });
}

const HISTORY_PAGE_SIZE = 20;

/** An item's stock history, newest first, a page at a time ("Load more" fetches the next). */
export function useStockMovements(variantId: string | null) {
  const { data: session } = useSession();
  const { canViewCost, ready } = useCatalogAccess();

  return useInfiniteQuery({
    queryKey: [...catalogKey, "movements", variantId, canViewCost],
    queryFn: ({ pageParam }) =>
      productsService.movements(session!.accessToken, variantId!, pageParam, HISTORY_PAGE_SIZE),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page * last.pageSize < last.total ? last.page + 1 : undefined),
    enabled: !!variantId && ready && !!session,
  });
}
