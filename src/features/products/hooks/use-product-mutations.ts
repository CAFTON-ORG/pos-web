"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { productsService } from "../services/products.service";
import type { AdjustmentInput, CatalogStatus, ProductInput, RestockInput } from "../types";
import { useCatalogAccess } from "./use-catalog-access";
import { catalogKey } from "./use-products";

// Any catalog or stock write can change product lists, stock rows, the
// summary tiles and category counts at once, so each one refreshes them all.
function useInvalidate() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: catalogKey });
}

export function useSaveProduct() {
  const { viewer } = useCatalogAccess();
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: ProductInput }) =>
      id ? productsService.update(viewer, id, input) : productsService.create(viewer, input),
    onSuccess: invalidate,
  });
}

export function useSetProductStatus() {
  const { viewer } = useCatalogAccess();
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: CatalogStatus }) => productsService.setStatus(viewer, id, status),
    onSuccess: invalidate,
  });
}

export function useRestock() {
  const { viewer } = useCatalogAccess();
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: ({ variantId, input }: { variantId: string; input: RestockInput }) =>
      productsService.restock(viewer, variantId, input),
    onSuccess: invalidate,
  });
}

export function useAdjustStock() {
  const { viewer, allowNegativeStock } = useCatalogAccess();
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: ({ variantId, input }: { variantId: string; input: AdjustmentInput }) =>
      productsService.adjust(viewer, variantId, input, allowNegativeStock),
    onSuccess: invalidate,
  });
}
