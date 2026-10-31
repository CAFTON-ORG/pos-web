"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/features/auth/hooks/use-session";
import { productsService, type CountInput, type ReceiptInput } from "../services/products.service";
import type { AdjustmentInput, CatalogStatus, ProductInput, RestockInput } from "../types";
import { catalogKey } from "./use-products";

// Any catalog or stock write can change product lists, stock rows, the
// summary tiles and category counts at once, so each one refreshes them all.
function useInvalidate() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: catalogKey });
}

export function useSaveProduct() {
  const { data: session } = useSession();
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: ProductInput }) =>
      id
        ? productsService.update(session!.accessToken, id, input)
        : productsService.create(session!.accessToken, input),
    onSuccess: invalidate,
  });
}

export function useSetProductStatus() {
  const { data: session } = useSession();
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: CatalogStatus }) =>
      productsService.setStatus(session!.accessToken, id, status),
    onSuccess: invalidate,
  });
}

/** Replaces the Register's quick keys with these products, in this order. */
export function useSetPinned() {
  const { data: session } = useSession();
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: (productIds: string[]) => productsService.setPinned(session!.accessToken, productIds),
    onSuccess: invalidate,
  });
}

export function useCreateCategory() {
  const { data: session } = useSession();
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: (name: string) => productsService.createCategory(session!.accessToken, name),
    onSuccess: invalidate,
  });
}

export function useUpdateCategory() {
  const { data: session } = useSession();
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: { name?: string; status?: CatalogStatus } }) =>
      productsService.updateCategory(session!.accessToken, id, input),
    onSuccess: invalidate,
  });
}

export function useRestock() {
  const { data: session } = useSession();
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: ({ variantId, input }: { variantId: string; input: RestockInput }) =>
      productsService.restock(session!.accessToken, variantId, input),
    onSuccess: invalidate,
  });
}

export function useAdjustStock() {
  const { data: session } = useSession();
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: ({ variantId, input }: { variantId: string; input: AdjustmentInput }) =>
      productsService.adjust(session!.accessToken, variantId, input),
    onSuccess: invalidate,
  });
}

export function useReceiveDelivery() {
  const { data: session } = useSession();
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: (input: ReceiptInput) => productsService.receive(session!.accessToken, input),
    onSuccess: invalidate,
  });
}

export function useCountStock() {
  const { data: session } = useSession();
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: (input: CountInput) => productsService.count(session!.accessToken, input),
    onSuccess: invalidate,
  });
}
