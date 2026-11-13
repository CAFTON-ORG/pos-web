"use client";

import { useCallback, useMemo } from "react";
import { pageFrom, pick, useUrlState } from "@/hooks/use-url-state";
import {
  DEFAULT_PAGE_SIZE,
  DEFAULT_PERIOD,
  isDateKey,
  METHOD_OPTIONS,
  PAGE_SIZES,
  PERIODS,
  STATUS_OPTIONS,
  type Period,
  type SalesFilters,
} from "../lib/filters";

const sizeFrom = (value: string | null) => {
  const size = Number(value);
  return (PAGE_SIZES as readonly number[]).includes(size) ? size : DEFAULT_PAGE_SIZE;
};

/**
 * The Sales page's state, read from and written to the URL. Filter changes
 * replace the history entry and go back to page 1; paging and opening a
 * receipt push one, so Back undoes them.
 */
export function useSalesFilters() {
  const { get, update } = useUrlState();

  const filters: SalesFilters = useMemo(
    () => ({
      period: pick(
        get("range"),
        PERIODS.map((p) => p.value),
        DEFAULT_PERIOD,
      ),
      from: isDateKey(get("from")) ? get("from") : null,
      to: isDateKey(get("to")) ? get("to") : null,
      status: pick(get("status"), [...STATUS_OPTIONS.map((s) => s.value), ""] as const, "") || null,
      cashier: get("cashier") || null,
      customer: get("customer") || null,
      location: get("location") || null,
      method: pick(get("method"), [...METHOD_OPTIONS.map((m) => m.value), ""] as const, "") || null,
    }),
    [get],
  );
  const page = pageFrom(get("page"));
  const pageSize = sizeFrom(get("size"));
  const openSaleId = get("sale");

  /** Change filters (null clears one). Back to page 1. */
  const setFilters = useCallback(
    (patch: Partial<SalesFilters>) => {
      const url: Record<string, string | null> = { page: null };
      if ("period" in patch) {
        url.range = patch.period === DEFAULT_PERIOD ? null : (patch.period as Period);
        // Leaving "custom" drops its dates.
        if (patch.period !== "custom") Object.assign(url, { from: null, to: null });
      }
      if ("from" in patch) url.from = patch.from ?? null;
      if ("to" in patch) url.to = patch.to ?? null;
      if ("status" in patch) url.status = patch.status ?? null;
      if ("cashier" in patch) url.cashier = patch.cashier ?? null;
      if ("customer" in patch) url.customer = patch.customer ?? null;
      if ("location" in patch) url.location = patch.location ?? null;
      if ("method" in patch) url.method = patch.method ?? null;
      update(url);
    },
    [update],
  );

  const clearFilters = useCallback(
    () =>
      update({
        range: null,
        from: null,
        to: null,
        status: null,
        cashier: null,
        customer: null,
        location: null,
        method: null,
        page: null,
      }),
    [update],
  );

  const setPage = useCallback((next: number) => update({ page: next > 1 ? next : null }, { push: true }), [update]);
  const setPageSize = useCallback(
    (size: number) => update({ size: size === DEFAULT_PAGE_SIZE ? null : size, page: null }),
    [update],
  );
  const openSale = useCallback((id: string | null) => update({ sale: id }, { push: !!id }), [update]);

  /** How many filters differ from the default view (period counts when not "Today"). */
  const activeCount =
    (filters.period !== DEFAULT_PERIOD ? 1 : 0) +
    [filters.status, filters.cashier, filters.customer, filters.location, filters.method].filter(Boolean).length;

  return {
    filters,
    page,
    pageSize,
    openSaleId,
    activeCount,
    setFilters,
    clearFilters,
    setPage,
    setPageSize,
    openSale,
  };
}
