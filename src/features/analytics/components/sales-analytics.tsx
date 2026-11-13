"use client";

import { motion } from "motion/react";
import { Skeleton } from "@/components/ui/skeleton";
import { Stagger, StaggerItem } from "@/components/shared/motion/stagger";
import { useSalesAnalytics } from "../hooks/use-sales-analytics";
import type { PeriodParams } from "../types";
import { AnalyticsEmpty, AnalyticsError } from "./analytics-states";
import { CategorySalesChart } from "./category-sales-chart";
import { HourlySalesChart } from "./hourly-sales-chart";
import { PaymentMixCard } from "./payment-mix-card";
import { TopProductsCard } from "./top-products-card";

/**
 * The dashboard's secondary sales row, under the overview: when in the day
 * sales happen, by category, by payment method, and the best sellers, for
 * the dashboard's period. Store-wide for admins, your own sales otherwise.
 *
 * Motion: reveals card by card once, when the data first arrives. Switching
 * the period keeps the old numbers on screen (dimmed) until the new ones
 * land, then charts morph to them; nothing re-enters.
 */
export function SalesAnalytics({ period, phrase }: { period: PeriodParams | null; phrase: string }) {
  const { data, isLoading, isError, isFetching, isPlaceholderData, refetch } = useSalesAnalytics(period);
  const switching = isPlaceholderData && isFetching;
  const today = !!period && "preset" in period && period.preset === "today";

  return (
    <section
      className="flex flex-col gap-4"
      aria-labelledby="sales-breakdown-heading"
      aria-busy={isLoading || switching}
    >
      <div>
        <h2 id="sales-breakdown-heading" className="text-lg font-semibold">
          Sales breakdown
        </h2>
        <p className="text-sm text-muted-foreground">
          {data?.scope === "mine" ? "Sales you rang up" : "Every register"}, {phrase}: when, what and how people paid.
        </p>
      </div>

      {isLoading || !period ? (
        <div className="grid gap-4 lg:grid-cols-2" aria-busy aria-label="Loading the sales breakdown">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-92" />
          ))}
        </div>
      ) : isError || !data ? (
        <AnalyticsError onRetry={() => refetch()} retrying={isFetching} />
      ) : data.summary.transactions.value === 0 ? (
        <AnalyticsEmpty period={phrase} />
      ) : (
        // Grid children get min-w-0 so a wide chart or table can shrink to the
        // column instead of widening it past the screen on phones.
        <motion.div className="min-w-0" animate={{ opacity: switching ? 0.55 : 1 }} transition={{ duration: 0.2 }}>
          <Stagger
            className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2 [&>*]:flex [&>*]:min-w-0 [&>*]:flex-col [&>*>*]:flex-1"
            childDelay={0.08}
          >
            <StaggerItem>
              <HourlySalesChart data={data.hourly} today={today} />
            </StaggerItem>
            <StaggerItem>
              <PaymentMixCard data={data.paymentMix} />
            </StaggerItem>
            <StaggerItem>
              <CategorySalesChart data={data.byCategory} />
            </StaggerItem>
            <StaggerItem>
              <TopProductsCard products={data.topProducts} />
            </StaggerItem>
          </Stagger>
        </motion.div>
      )}
    </section>
  );
}
