"use client";

import { useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { pageFrom, pick, useUrlSearch, useUrlState } from "@/hooks/use-url-state";

export type RecordStatus = "ACTIVE" | "ARCHIVED";
export type RecordSort = { value: string; label: string; sort: string; dir: "asc" | "desc" };

export const RECORD_PAGE_SIZES = [20, 50, 100] as const;
const DEFAULT_PAGE_SIZE = 20;

const sizeFrom = (value: string | null) => {
  const size = Number(value);
  return (RECORD_PAGE_SIZES as readonly number[]).includes(size) ? size : DEFAULT_PAGE_SIZE;
};

/**
 * A master-record page's state (suppliers, customers, locations), read from
 * and written to the URL: `q`, `status`, `sort`, `page`, `size`, and `openKey`
 * (the record open in the sheet, or "new" while adding one). Filter changes
 * replace the history entry and go back to page 1; paging and opening a record
 * push one, so Back undoes them.
 */
export function useRecordFilters({ openKey, sorts }: { openKey: string; sorts: RecordSort[] }) {
  const { get, update } = useUrlState();
  const searchParams = useSearchParams();
  const search = useUrlSearch("q", "page");

  const status: RecordStatus = pick(get("status"), ["ACTIVE", "ARCHIVED"] as const, "ACTIVE");
  const sortValue = pick(
    get("sort"),
    sorts.map((s) => s.value),
    sorts[0].value,
  );
  const sort = sorts.find((s) => s.value === sortValue) ?? sorts[0];
  const page = pageFrom(get("page"));
  const pageSize = sizeFrom(get("size"));
  const openId = get(openKey);

  const setStatus = useCallback(
    (next: RecordStatus) => update({ status: next === "ACTIVE" ? null : next, page: null, [openKey]: null }),
    [update, openKey],
  );
  const setSort = useCallback(
    (next: string) => update({ sort: next === sorts[0].value ? null : next, page: null }),
    [update, sorts],
  );
  const { setText } = search;
  const clearFilters = useCallback(() => {
    setText("");
    update({ q: null, status: null, page: null });
  }, [update, setText]);
  const setPage = useCallback((next: number) => update({ page: next > 1 ? next : null }, { push: true }), [update]);
  const setPageSize = useCallback(
    (size: number) => update({ size: size === DEFAULT_PAGE_SIZE ? null : size, page: null }),
    [update],
  );
  const open = useCallback((id: string | null) => update({ [openKey]: id }, { push: !!id }), [update, openKey]);

  /** A link to this view with some params changed (null removes one). */
  const hrefWith = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    const query = next.toString();
    return query ? `?${query}` : "?";
  };

  return {
    search,
    status,
    sort,
    page,
    pageSize,
    openId,
    /** Search and the archived view: what "Clear filters" resets (sorting isn't a filter). */
    activeCount: [search.value, status === "ARCHIVED"].filter(Boolean).length,
    api: { search: search.value || undefined, status, sort: sort.sort, dir: sort.dir, page, pageSize },
    setStatus,
    setSort,
    clearFilters,
    setPage,
    setPageSize,
    open,
    hrefWith,
  };
}
