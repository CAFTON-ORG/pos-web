"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/features/auth/hooks/use-session";
import { createRecordHooks } from "@/lib/records";
import { locationsService } from "../services/locations.service";
import type { ListLocationsParams, LocationInput, StockLocation } from "../types";

export const locationHooks = createRecordHooks<
  StockLocation,
  ListLocationsParams,
  LocationInput,
  Partial<LocationInput>
>("locations", locationsService);

/** Moves the default: the old default changes too, so every list refreshes. */
export function useMakeDefaultLocation() {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => locationsService.makeDefault(session!.accessToken, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: locationHooks.allKey }),
  });
}

/**
 * Every active location this person works at (one request, up to 100), for
 * pickers and the sidebar's location switcher.
 */
export function useMyLocations(enabled = true) {
  const { data: session } = useSession();
  return useQuery({
    queryKey: [...locationHooks.allKey, "mine"],
    queryFn: () => locationsService.list(session!.accessToken, { pageSize: 100 }),
    enabled: enabled && !!session,
    staleTime: 5 * 60_000,
    select: (result) => result.items,
  });
}
