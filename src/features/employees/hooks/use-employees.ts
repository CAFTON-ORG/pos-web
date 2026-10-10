"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useSession } from "@/features/auth/hooks/use-session";
import { employeesService, type ListEmployeesParams } from "../services/employees.service";

/** Prefix key for every employee query — invalidating it refreshes every page, filter and count. */
export const employeesKey = ["employees"] as const;

export function useEmployees(params: ListEmployeesParams, enabled = true) {
  const { data: session } = useSession();

  return useQuery({
    queryKey: [...employeesKey, "list", params],
    queryFn: () => employeesService.list(session!.accessToken, params),
    enabled: enabled && !!session,
    placeholderData: keepPreviousData,
    retry: false,
  });
}
