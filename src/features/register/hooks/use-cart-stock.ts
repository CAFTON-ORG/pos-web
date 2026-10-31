"use client";

import { useEffect } from "react";
import { useQueries, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { toast } from "sonner";
import { useSession } from "@/features/auth/hooks/use-session";
import { useCatalogAccess } from "@/features/products/hooks/use-catalog-access";
import { catalogKey } from "@/features/products/hooks/use-products";
import { productsService } from "@/features/products/services/products.service";
import type { Product } from "@/features/products/types";
import { ApiError } from "@/lib/api/client";
import { applyCatalog, lineLabel } from "../lib/cart-stock";
import type { CartLine } from "../types";
import type { Cart } from "./use-cart";

// Other registers sell from the same shelves: look again now and then while a sale is open.
const REFRESH_MS = 30_000;

type Lookup = { id: string; product: Product | null };

/** By product id; null when the product is gone. Only the products that have loaded. */
function combine(results: UseQueryResult<Lookup>[]) {
  const fresh = new Map<string, Product | null>();
  for (const { data } of results) if (data) fresh.set(data.id, data.product);
  return fresh;
}

/**
 * Keeps each cart line's stock and price current: the items in the cart are
 * looked up again when the cart is restored, every so often, after any
 * catalog change (a sale, a restock), and on demand before charging.
 */
export function useCartStock(cart: Cart) {
  const { data: session } = useSession();
  const { canViewCost, ready } = useCatalogAccess();
  const queryClient = useQueryClient();
  const { lines, sync } = cart;
  const productIds = [...new Set(lines.map((l) => l.productId))];

  const query = (id: string) => ({
    queryKey: [...catalogKey, "products", "one", canViewCost, id],
    queryFn: async (): Promise<Lookup> => {
      try {
        return { id, product: await productsService.get(session!.accessToken, id) };
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return { id, product: null };
        throw error;
      }
    },
  });

  const fresh = useQueries({
    queries: productIds.map((id) => ({ ...query(id), enabled: ready && !!session, refetchInterval: REFRESH_MS })),
    combine,
  });

  useEffect(() => {
    const { removed, repriced, changed } = applyCatalog(lines, fresh);
    if (!changed) return;
    sync(fresh);
    for (const line of removed) toast.warning(`${lineLabel(line)} was removed: it isn't sold anymore.`);
    if (repriced.length > 0) toast.info(`New price for ${repriced.map(lineLabel).join(", ")}. The total is updated.`);
  }, [lines, fresh, sync]);

  /**
   * Looks every item up now. Resolves to the cart's lines with current stock,
   * or null when that couldn't be checked (offline): pos-api checks again anyway.
   */
  async function refresh(): Promise<CartLine[] | null> {
    try {
      const results = await Promise.all(productIds.map((id) => queryClient.fetchQuery({ ...query(id), staleTime: 0 })));
      return applyCatalog(lines, new Map(results.map((r) => [r.id, r.product]))).lines;
    } catch {
      return null;
    }
  }

  return { refresh };
}
