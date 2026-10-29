"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "@/features/auth/hooks/use-session";
import { productsService } from "../services/products.service";

/** Store-wide settings. They change rarely, so they're read once per session. */
export function useStoreSettings() {
  const { data: session } = useSession();

  return useQuery({
    queryKey: ["store-settings"],
    queryFn: () => productsService.settings(session!.accessToken),
    enabled: !!session,
    staleTime: Infinity,
  });
}
