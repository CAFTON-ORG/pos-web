"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { toast } from "sonner";
import { ArrowUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { useMe } from "@/features/auth/hooks/use-me";
import { useSession } from "@/features/auth/hooks/use-session";
import { useReceiptPrinter } from "@/features/receipts/hooks/use-receipt-printer";
import { salesService } from "@/features/register/services/sales.service";
import { ApiError } from "@/lib/api/client";
import { DURATION, SPRING } from "@/lib/motion";
import { salesKey, useNewestSale, useSales } from "../hooks/use-sales";
import { useSalesFilters } from "../hooks/use-sales-filters";
import { PAYMENT_LABELS, STATUS_LABELS } from "@/features/register/types";
import {
  DEFAULT_PERIOD,
  formatCustomRange,
  includesToday,
  periodPhrase,
  PERIODS,
  toApiFilters,
  toDateKey,
} from "../lib/filters";
import { ExportSalesButton } from "./export-sales-button";
import { ReceiptLookup } from "./receipt-lookup";
import { SaleSheet } from "./sale-sheet";
import { SalesFilterBar } from "./sales-filters";
import { SalesList } from "./sales-list";
import { SalesPagination } from "./sales-pagination";
import { SalesEmpty, SalesError, SalesListSkeleton } from "./sales-states";
import { SalesSummary } from "./sales-summary";

/**
 * Past sales: find one, see its receipt, reprint it, refund or void it.
 * Employees see their own. Every filter, the page and the open receipt live
 * in the URL. While the view includes today it watches for new sales: on page
 * 1 at the top they slide in; anywhere else a "N new sales" pill offers them,
 * so the list never moves under someone reading it.
 */
export function SalesView() {
  const { data: me } = useMe();
  const isAdmin = me?.role === "ADMIN";
  const reduce = useReducedMotion();
  const searchParams = useSearchParams();
  const sales = useSalesFilters();
  const { filters, page, pageSize, openSaleId } = sales;
  const api = useMemo(() => toApiFilters(filters, isAdmin), [filters, isAdmin]);
  const viewKey = JSON.stringify(api);

  const list = useSales({ ...api, page, pageSize });
  const listRef = useRef<HTMLDivElement>(null);
  const settled = list.data && !list.isPlaceholderData ? list.data : null;
  const newest = useNewestSale(api, !!settled && includesToday(filters));
  const newCount =
    settled && newest.data && newest.dataUpdatedAt > list.dataUpdatedAt
      ? Math.max(0, newest.data.total - settled.total)
      : 0;

  // Rows newer than the top one we had before get a highlight when they
  // arrive (same filters only: a filter change isn't "new sales").
  const topNo = settled?.items[0]?.receiptNo ?? null;
  const [seen, setSeen] = useState({ top: topNo, key: viewKey });
  const [highlightAbove, setHighlightAbove] = useState<number | null>(null);
  if (topNo !== seen.top || viewKey !== seen.key) {
    setSeen({ top: topNo, key: viewKey });
    setHighlightAbove(
      viewKey === seen.key && seen.top !== null && topNo !== null && topNo > seen.top && page === 1 ? seen.top : null,
    );
  }

  const listInView = () => (listRef.current?.getBoundingClientRect().top ?? 0) >= 0;
  const scrollToList = () =>
    listRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });

  // On page 1 with the list's top in view, new sales just come in.
  const { refetch } = list;
  useEffect(() => {
    if (newCount > 0 && page === 1 && listInView()) void refetch();
  }, [newCount, page, refetch]);

  function showNew() {
    scrollToList();
    if (page !== 1) sales.setPage(1);
    else void list.refetch();
  }

  // "5 min ago" moves on by itself.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  // Reprint straight from a row: fetch the full sale (or reuse it), then print.
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const printer = useReceiptPrinter();
  const [reprintingId, setReprintingId] = useState<string | null>(null);
  async function reprint(id: string) {
    setReprintingId(id);
    try {
      const sale = await queryClient.fetchQuery({
        queryKey: [...salesKey, "detail", id],
        queryFn: () => salesService.get(session!.accessToken, id),
      });
      printer.print(sale, { reprint: true });
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Couldn't load the receipt to print.");
    } finally {
      setReprintingId(null);
    }
  }

  const hrefWith = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    const query = next.toString();
    return query ? `?${query}` : "?";
  };

  const otherFilters = !!(
    filters.status ||
    filters.cashier ||
    filters.customer ||
    filters.location ||
    filters.method
  );
  const presetIndex = PERIODS.findIndex((p) => p.value === filters.period);
  const longer =
    filters.period !== "custom" && filters.period !== "all" ? PERIODS[presetIndex + 1]?.value : undefined;
  const switching = list.isPlaceholderData && list.isFetching;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Sales Transactions"
        description={isAdmin ? "Every sale, newest first. Open one to see, reprint or refund it." : "Your sales, newest first."}
        action={
          <ExportSalesButton
            filters={api}
            fileLabel={`${toDateKey(new Date())}-${filters.period}`}
            describe={[
              {
                label: "Period",
                value:
                  filters.period === "custom"
                    ? formatCustomRange(filters.from, filters.to)
                    : (PERIODS.find((p) => p.value === filters.period)?.label ?? ""),
              },
              ...(filters.status ? [{ label: "Status", value: STATUS_LABELS[filters.status] }] : []),
              ...(filters.method ? [{ label: "Paid by", value: PAYMENT_LABELS[filters.method] }] : []),
            ]}
          />
        }
      />

      <SalesFilterBar
        filters={filters}
        onChange={sales.setFilters}
        onClear={sales.clearFilters}
        isAdmin={isAdmin}
        activeCount={sales.activeCount}
        trailing={<ReceiptLookup isAdmin={isAdmin} onFound={sales.openSale} />}
      />

      <SalesSummary filters={api} status={filters.status} onStatus={(status) => sales.setFilters({ status })} />

      <div ref={listRef} className="relative flex scroll-mt-4 flex-col gap-3">
        {/* Progress line while the next page or filter loads over this one. */}
        <div className="relative h-0.5 overflow-hidden rounded-full" aria-hidden>
          <AnimatePresence>
            {switching && (
              <motion.div
                key="loading"
                className="absolute inset-0 bg-muted"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <div className="cafton-indeterminate absolute inset-y-0 left-0 w-1/3 rounded-full bg-primary" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* New sales arrived while reading further down: offer them, don't push them in. */}
        <AnimatePresence>
          {newCount > 0 && (
            <motion.div
              key="new"
              className="pointer-events-none sticky top-[calc(var(--app-header-height,0px)_+_0.5rem)] z-20 -mb-11 flex justify-center"
              initial={{ opacity: 0, y: -16, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.95 }}
              transition={SPRING}
            >
              <Button size="sm" className="pointer-events-auto rounded-full shadow-md" onClick={showNew}>
                <ArrowUp data-icon="inline-start" />
                {newCount} new {newCount === 1 ? "sale" : "sales"}
              </Button>
            </motion.div>
          )}
        </AnimatePresence>

        {list.isLoading ? (
          <SalesListSkeleton />
        ) : list.isError && !list.data ? (
          <SalesError onRetry={() => void list.refetch()} retrying={list.isFetching} />
        ) : !list.data || list.data.items.length === 0 ? (
          <SalesEmpty
            title={otherFilters ? "No sales match these filters" : `No sales ${periodPhrase(filters)}`}
            description={
              otherFilters
                ? `Nothing ${periodPhrase(filters)} with these filters. Try removing one.`
                : "Sales rung up on the Register show here as they happen."
            }
            onClear={otherFilters || filters.period === "custom" ? sales.clearFilters : undefined}
            onLonger={longer ? () => sales.setFilters({ period: longer }) : undefined}
            showRegister={filters.period === DEFAULT_PERIOD && !otherFilters}
          />
        ) : (
          <motion.div
            className="flex flex-col gap-4"
            animate={{ opacity: switching ? 0.55 : 1 }}
            transition={{ duration: DURATION.fast }}
          >
            <SalesList
              sales={list.data.items}
              showCashier={isAdmin}
              openId={openSaleId}
              hrefFor={(id) => hrefWith({ sale: id })}
              highlightAbove={highlightAbove}
              onReprint={(id) => void reprint(id)}
              reprintingId={reprintingId}
              now={now}
            />
            <SalesPagination
              page={page}
              pageSize={pageSize}
              total={list.data.total}
              hrefFor={(p) => hrefWith({ page: p > 1 ? String(p) : null, sale: null })}
              onPage={(p) => {
                sales.setPage(p);
                scrollToList();
              }}
              onPageSize={sales.setPageSize}
            />
          </motion.div>
        )}
      </div>

      <SaleSheet id={openSaleId} siblings={list.data?.items.map((s) => s.id) ?? []} onNavigate={sales.openSale} />
      {printer.printArea}
    </div>
  );
}
