"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/features/auth/hooks/use-session";
import { apiClient } from "@/lib/api/client";
import { toQuery } from "@/lib/api/query";
import type { CatalogStatus, ModifierGroup, ModifierGroupInput } from "../types";
import { catalogKey } from "./use-products";
import { useCatalogAccess } from "./use-catalog-access";

const BASE = "/api/modifier-groups";

/** Modifier groups: anyone signed in reads them; only admins change them (pos-api checks). */
export const modifierGroupsService = {
  list: (accessToken: string, status: CatalogStatus = "ACTIVE") =>
    apiClient.get<ModifierGroup[]>(`${BASE}${toQuery({ status: status === "ARCHIVED" ? status : undefined })}`, {
      accessToken,
    }),
  create: (accessToken: string, input: ModifierGroupInput) =>
    apiClient.post<ModifierGroup>(BASE, input, { accessToken }),
  /** The full list of options: ones left out stop being offered. */
  update: (accessToken: string, id: string, input: ModifierGroupInput) =>
    apiClient.put<ModifierGroup>(`${BASE}/${id}`, input, { accessToken }),
  setStatus: (accessToken: string, id: string, status: CatalogStatus) =>
    apiClient.post<ModifierGroup>(`${BASE}/${id}/${status === "ARCHIVED" ? "archive" : "restore"}`, undefined, {
      accessToken,
    }),
};

/** Under the catalog key, so a product save or a group change refreshes the register's copy too. */
const groupsKey = [...catalogKey, "modifier-groups"] as const;

export function useModifierGroups(status: CatalogStatus = "ACTIVE") {
  const { data: session } = useSession();
  const { canViewCost } = useCatalogAccess();
  return useQuery({
    queryKey: [...groupsKey, status, canViewCost],
    queryFn: () => modifierGroupsService.list(session!.accessToken, status),
    enabled: !!session,
  });
}

/** Creates (no id) or updates a group. Products show their groups, so the whole catalog is refreshed. */
export function useSaveModifierGroup() {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: ModifierGroupInput }) =>
      id
        ? modifierGroupsService.update(session!.accessToken, id, input)
        : modifierGroupsService.create(session!.accessToken, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: catalogKey }),
  });
}

export function useSetModifierGroupStatus() {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: CatalogStatus }) =>
      modifierGroupsService.setStatus(session!.accessToken, id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: catalogKey }),
  });
}
