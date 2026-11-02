"use client";

import { AnimatePresence, motion } from "motion/react";
import { Stagger, StaggerItem } from "@/components/shared/motion/stagger";
import { useCatalogAccess } from "@/features/products/hooks/use-catalog-access";
import { useDashboardRange } from "../hooks/use-dashboard-range";
import { useSalesAnalytics } from "../hooks/use-sales-analytics";
import { RANGE_OPTIONS, rangeOption } from "../types";
import { AnalyticsEmpty, AnalyticsError, AnalyticsSkeleton } from "./analytics-states";
import { CategorySalesChart } from "./category-sales-chart";
import { HourlySalesChart } from "./hourly-sales-chart";
import { KpiCards } from "./kpi-cards";
import { PaymentMixCard } from "./payment-mix-card";
import { RangeFilter } from "./range-filter";
import { SalesTrendChart } from "./sales-trend-chart";
import { TopProductsCard } from "./top-products-card";

/** The dashboard's sales section. One range filter above everything it
 * scopes — every tile and chart below re-renders against the same period.
 *
 * Motion: the section reveals row by row once, when the data first arrives.
 * After that, switching the range keeps the old numbers on screen (dimmed,
 * with a progress line) until the new ones land, then numbers count and
 * charts morph to them; nothing re-enters. */
export function SalesAnalytics() {
  const [range, setRange] = useDashboardRange();
  const { data, isLoading, isError, isFetching, isPlaceholderData, refetch } = useSalesAnalytics(range);
  const { canViewCost } = useCatalogAccess();
  const option = rangeOption(range);
  const isStore = data?.scope !== "mine";
  const isToday = data?.range === "1d";
  const switching = isPlaceholderData && isFetching;
  const longer = RANGE_OPTIONS[RANGE_OPTIONS.findIndex((r) => r.value === range) + 1];

  return (
    <section className="flex flex-col gap-4" aria-labelledby="sales-heading" aria-busy={isLoading || switching}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="sales-heading" className="text-lg font-semibold">
            {isStore ? "Store sales" : "Your sales"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {isStore ? "Every register" : "Sales you rang up"}, {option.period}.
          </p>
        </div>
        <RangeFilter value={range} onChange={setRange} />
      </div>

      {/* Progress line while another range loads over the current one. */}
      <div className="relative -mt-2 h-0.5 overflow-hidden rounded-full" aria-hidden>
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

      {isLoading ? (
        <AnalyticsSkeleton withProfit={canViewCost} />
      ) : isError || !data ? (
        <AnalyticsError onRetry={() => refetch()} retrying={isFetching} />
      ) : data.summary.transactions.value === 0 ? (
        <AnalyticsEmpty period={option.period} onLonger={longer && (() => setRange(longer.value))} />
      ) : (
        // Grid children get min-w-0 so a wide chart or table can shrink to the
        // column instead of widening it past the screen on phones.
        <motion.div
          className="min-w-0"
          animate={{ opacity: switching ? 0.55 : 1 }}
          transition={{ duration: 0.2 }}
        >
          <Stagger className="flex min-w-0 flex-col gap-4" childDelay={0.08}>
            <StaggerItem>
              <KpiCards summary={data.summary} daily={data.daily} range={range} />
            </StaggerItem>

            {/* Today has a single day, so its shape over time is by hour instead. */}
            <StaggerItem className="grid grid-cols-1 gap-4 lg:grid-cols-3 [&>*]:min-w-0">
              {isToday ? (
                <HourlySalesChart data={data.hourly} today className="lg:col-span-2" />
              ) : (
                <SalesTrendChart data={data.daily} className="lg:col-span-2" />
              )}
              <PaymentMixCard data={data.paymentMix} />
            </StaggerItem>

            <StaggerItem className="grid grid-cols-1 gap-4 lg:grid-cols-2 [&>*]:min-w-0">
              {!isToday && <HourlySalesChart data={data.hourly} />}
              <CategorySalesChart data={data.byCategory} />
              {isToday && <TopProductsCard products={data.topProducts} />}
            </StaggerItem>

            {!isToday && (
              <StaggerItem>
                <TopProductsCard products={data.topProducts} />
              </StaggerItem>
            )}
          </Stagger>
        </motion.div>
      )}
    </section>
  );
}
