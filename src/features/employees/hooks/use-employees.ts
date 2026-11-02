"use client";

import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/features/auth/hooks/use-session";
import type { Role } from "@/features/auth/types";
import { employeesService, type ListEmployeesParams } from "../services/employees.service";
import type { Employee, EmployeeListResult } from "../types";

/** Prefix key for every employee query — invalidating it refreshes every page, filter and count. */
export const employeesKey = ["employees"] as const;
export const employeeDetailKey = (id: string) => [...employeesKey, "detail", id] as const;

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

/** Per-status totals for the status filter ("Invited · 2"). */
export function useEmployeeCounts(params: { search?: string; role?: Role }, enabled = true) {
  const { data: session } = useSession();

  return useQuery({
    queryKey: [...employeesKey, "counts", params],
    queryFn: () => employeesService.counts(session!.accessToken, params),
    enabled: enabled && !!session,
    placeholderData: keepPreviousData,
    retry: false,
  });
}

/**
 * One employee, for the detail sheet. Shows the row from any list already
 * loaded straight away, then reads them on their own, so a link to someone
 * who isn't on the current page still works.
 */
export function useEmployee(id: string | null) {
  const { data: session } = useSession();
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: employeeDetailKey(id ?? ""),
    queryFn: () => employeesService.get(session!.accessToken, id!),
    enabled: !!id && !!session,
    retry: false,
    placeholderData: () => {
      if (!id) return undefined;
      for (const [, list] of queryClient.getQueriesData<EmployeeListResult>({ queryKey: [...employeesKey, "list"] })) {
        const found = list?.items.find((e) => e.id === id);
        if (found) return found;
      }
      return undefined;
    },
  });
}

/** Writes one employee into every cached list and their detail, e.g. after a change. */
export function useEmployeeCacheWriter() {
  const queryClient = useQueryClient();
  return (id: string, change: (employee: Employee) => Employee) => {
    queryClient.setQueriesData<EmployeeListResult>({ queryKey: [...employeesKey, "list"] }, (list) =>
      list ? { ...list, items: list.items.map((e) => (e.id === id ? change(e) : e)) } : list,
    );
    queryClient.setQueryData<Employee>(employeeDetailKey(id), (e) => (e ? change(e) : e));
  };
}
