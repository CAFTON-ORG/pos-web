"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/features/auth/hooks/use-session";
import { catalogKey } from "@/features/products/hooks/use-products";
import { productsService } from "@/features/products/services/products.service";
import { salesKey } from "@/features/sales/hooks/use-sales";
import { salesService } from "../services/sales.service";
import type { CheckoutInput } from "../types";

export function useCheckout() {
  const { data: session } = useSession();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CheckoutInput) => salesService.checkout(session!.accessToken, input),
    // Stock just changed, and there's a new sale: refresh what the register, inventory and sales list show.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: catalogKey }),
        queryClient.invalidateQueries({ queryKey: salesKey }),
      ]),
  });
}

/**
 * Looks typed or scanned text up right away (no debounce): the variant whose
 * barcode or SKU it is exactly (SKUs are stored uppercase), or null, and the
 * first page of products the same search finds.
 */
export function useLookup() {
  const { data: session } = useSession();

  return async (code: string) => {
    const { items, total } = await productsService.list(session!.accessToken, { page: 1, search: code, status: "ACTIVE" });
    for (const product of items) {
      const variant = product.variants.find(
        (v) => v.status === "ACTIVE" && (v.barcode === code || v.sku === code.toUpperCase()),
      );
      if (variant) return { match: { product, variant }, products: items, total };
    }
    return { match: null, products: items, total };
  };
}

/** Finds the variant a scanner read: an exact barcode or SKU. Null when nothing active matches. */
export function useFindByCode() {
  const lookup = useLookup();
  return async (code: string) => (await lookup(code)).match;
}
