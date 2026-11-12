"use client";

import { useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { RECORD_PAGE_SIZES } from "@/components/shared/records/use-record-filters";
import { pageFrom, pick, useUrlSearch, useUrlState } from "@/hooks/use-url-state";

const ALL = "ALL";
const DEFAULT_PAGE_SIZE = 20;

/**
 * A purchasing list page's state, in the URL: `q` (a document number or text),
 * `status`, `supplier`, any `extra` filter keys, `page`, `size`, and `openKey`
 * (the document open in the sheet, or "new"). Filters replace the history entry
 * and go back to page 1; paging and opening a document push one, so Back undoes them.
 */
export function useDocFilters<S extends string>({
  openKey,
  statuses,
  extra = [],
}: {
  openKey: string;
  statuses: readonly S[];
  extra?: string[];
}) {
  const { get, update } = useUrlState();
  const searchParams = useSearchParams();
  const search = useUrlSearch("q", "page");

  const status = pick(get("status"), [ALL, ...statuses], ALL) as S | typeof ALL;
  const supplierId = get("supplier") ?? ALL;
  const page = pageFrom(get("page"));
  const size = Number(get("size"));
  const pageSize = (RECORD_PAGE_SIZES as readonly number[]).includes(size) ? size : DEFAULT_PAGE_SIZE;
  const openId = get(openKey);

  /** Change filters (null removes one); back to page 1. */
  const set = useCallback((patch: Record<string, string | null>) => update({ ...patch, page: null }), [update]);
  /** Opens a document (or "new"), or closes the sheet with null. `patch` changes other params alongside. */
  const open = useCallback(
    (id: string | null, patch: Record<string, string | null> = {}) =>
      update({ [openKey]: id, ...patch }, { push: !!id }),
    [update, openKey],
  );
  const { setText } = search;
  const clear = useCallback(() => {
    setText("");
    update({ q: null, status: null, supplier: null, page: null, ...Object.fromEntries(extra.map((k) => [k, null])) });
  }, [setText, update, extra]);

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
    get,
    search,
    status,
    supplierId,
    page,
    pageSize,
    openId,
    /** For the API: undefined when "all". */
    api: {
      page,
      pageSize,
      status: status === ALL ? undefined : (status as S),
      supplierId: supplierId === ALL ? undefined : supplierId,
    },
    filtered: !!search.value || status !== ALL || supplierId !== ALL || extra.some((k) => !!get(k)),
    set,
    open,
    clear,
    hrefWith,
    pagination: {
      page,
      pageSize,
      onPage: (p: number) => update({ page: p > 1 ? p : null }, { push: true }),
      onPageSize: (s: number) => update({ size: s === DEFAULT_PAGE_SIZE ? null : s, page: null }),
      hrefForPage: (p: number) => hrefWith({ page: p > 1 ? String(p) : null }),
    },
  };
}
