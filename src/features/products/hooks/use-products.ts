"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { productsService, type ListInventoryParams, type ListProductsParams } from "../services/products.service";
import { useCatalogAccess } from "./use-catalog-access";

/** Prefix key for every catalog and inventory query — invalidating it refreshes all of them. */
export const catalogKey = ["catalog"] as const;

export function useUnits() {
  return useQuery({ queryKey: [...catalogKey, "units"], queryFn: productsService.listUnits, staleTime: Infinity });
}

export function useCategories() {
  return useQuery({ queryKey: [...catalogKey, "categories"], queryFn: productsService.listCategories });
}

export function useProducts(params: ListProductsParams) {
  const { viewer, ready } = useCatalogAccess();

  return useQuery({
    queryKey: [...catalogKey, "products", viewer.canViewCost, params],
    queryFn: () => productsService.list(viewer, params),
    enabled: ready,
    placeholderData: keepPreviousData,
  });
}

export function useInventorySummary(enabled: boolean) {
  const { viewer, ready } = useCatalogAccess();

  return useQuery({
    queryKey: [...catalogKey, "inventory", "summary", viewer.canViewCost],
    queryFn: () => productsService.inventorySummary(viewer),
    enabled: enabled && ready,
  });
}

export function useInventory(params: ListInventoryParams, enabled: boolean) {
  const { viewer, ready } = useCatalogAccess();

  return useQuery({
    queryKey: [...catalogKey, "inventory", "list", viewer.canViewCost, params],
    queryFn: () => productsService.inventory(viewer, params),
    enabled: enabled && ready,
    placeholderData: keepPreviousData,
  });
}

export function useStockMovements(variantId: string | null) {
  const { viewer, ready } = useCatalogAccess();

  return useQuery({
    queryKey: [...catalogKey, "movements", variantId, viewer.canViewCost],
    queryFn: () => productsService.movements(viewer, variantId!),
    enabled: !!variantId && ready,
  });
}
