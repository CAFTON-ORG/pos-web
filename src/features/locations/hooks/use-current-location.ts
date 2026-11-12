"use client";

import { useCallback, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { setCurrentLocationId, useCurrentLocationId } from "@/lib/current-location";
import { useMyLocations } from "./use-locations";

/**
 * Where this device is working, for the sidebar's switcher: the location
 * chosen here, if the person still works there and it's active; otherwise the
 * default (or their first). A choice that no longer holds is forgotten.
 * Switching refreshes every query, so stock, sales and reports follow.
 */
export function useCurrentLocation() {
  const queryClient = useQueryClient();
  const { data: locations } = useMyLocations();
  const storedId = useCurrentLocationId();
  const chosen = locations?.find((l) => l.id === storedId) ?? null;
  const fallback = locations?.find((l) => l.isDefault) ?? locations?.[0] ?? null;

  useEffect(() => {
    if (locations && storedId && !chosen) setCurrentLocationId(null);
  }, [locations, storedId, chosen]);

  const choose = useCallback(
    (id: string) => {
      setCurrentLocationId(id);
      void queryClient.invalidateQueries();
    },
    [queryClient],
  );

  return {
    locations: locations ?? [],
    current: chosen ?? fallback,
    /** Only worth showing a switcher when there's a choice. */
    multiple: (locations?.length ?? 0) > 1,
    choose,
  };
}
