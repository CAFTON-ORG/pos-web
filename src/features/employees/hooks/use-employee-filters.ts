"use client";

import { useCallback, useMemo } from "react";
import { pageFrom, pick, useUrlSearch, useUrlState } from "@/hooks/use-url-state";
import type { Role, UserStatus } from "@/features/auth/types";
import {
  DEFAULT_PAGE_SIZE,
  DEFAULT_SORT,
  PAGE_SIZES,
  ROLE_FILTERS,
  SORTS,
  STATUS_FILTERS,
  type EmployeeFilters,
} from "../lib/filters";

const sizeFrom = (value: string | null) => {
  const size = Number(value);
  return (PAGE_SIZES as readonly number[]).includes(size) ? size : DEFAULT_PAGE_SIZE;
};

/**
 * The Employees page's state, read from and written to the URL: `q`, `role`,
 * `status`, `sort`, `page`, `size` and `employee` (the open detail sheet).
 * Filter changes replace the history entry and go back to page 1; paging and
 * opening someone push one, so Back undoes them. `?status=` keeps working for
 * the dashboard's staff tiles.
 */
export function useEmployeeFilters() {
  const { get, update } = useUrlState();
  const search = useUrlSearch("q", "page");

  const roleParam = get("role");
  const statusParam = get("status");
  const sortParam = get("sort");
  const filters: EmployeeFilters = useMemo(
    () => ({
      role: (pick(roleParam, [...ROLE_FILTERS.map((r) => r.value), ""] as const, "") || null) as Role | null,
      status: (pick(statusParam, [...STATUS_FILTERS.map((s) => s.value), ""] as const, "") ||
        null) as UserStatus | null,
      sort: pick(
        sortParam,
        SORTS.map((s) => s.value),
        DEFAULT_SORT,
      ),
    }),
    [roleParam, statusParam, sortParam],
  );
  const page = pageFrom(get("page"));
  const pageSize = sizeFrom(get("size"));
  const openId = get("employee");
  const sort = SORTS.find((s) => s.value === filters.sort) ?? SORTS[0];

  /** Change filters (null clears one). Back to page 1. */
  const setFilters = useCallback(
    (patch: Partial<EmployeeFilters>) => {
      const url: Record<string, string | null> = { page: null };
      if ("role" in patch) url.role = patch.role ?? null;
      if ("status" in patch) url.status = patch.status ?? null;
      if ("sort" in patch) url.sort = patch.sort === DEFAULT_SORT ? null : (patch.sort ?? null);
      update(url);
    },
    [update],
  );

  const { setText } = search;
  const clearFilters = useCallback(() => {
    setText("");
    update({ q: null, role: null, status: null, page: null });
  }, [update, setText]);

  const setPage = useCallback((next: number) => update({ page: next > 1 ? next : null }, { push: true }), [update]);
  const setPageSize = useCallback(
    (size: number) => update({ size: size === DEFAULT_PAGE_SIZE ? null : size, page: null }),
    [update],
  );
  const openEmployee = useCallback((id: string | null) => update({ employee: id }, { push: !!id }), [update]);

  /** Search, role and status: what "Clear filters" resets (sorting isn't a filter). */
  const activeCount = [search.value, filters.role, filters.status].filter(Boolean).length;

  return {
    search,
    filters,
    api: {
      search: search.value || undefined,
      role: filters.role ?? undefined,
      status: filters.status ?? undefined,
      sort: sort.sort,
      dir: sort.dir,
    },
    page,
    pageSize,
    openId,
    activeCount,
    setFilters,
    clearFilters,
    setPage,
    setPageSize,
    openEmployee,
  };
}
