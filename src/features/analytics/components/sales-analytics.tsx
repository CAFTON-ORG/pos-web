"use client";

import { useState } from "react";
import { Info } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useSalesAnalytics } from "../hooks/use-sales-analytics";
import { RANGE_OPTIONS, type AnalyticsRange } from "../types";
import { CategorySalesChart } from "./category-sales-chart";
import { HourlySalesChart } from "./hourly-sales-chart";
import { KpiCards } from "./kpi-cards";
import { PaymentMixCard } from "./payment-mix-card";
import { SalesTrendChart } from "./sales-trend-chart";
import { TopProductsCard } from "./top-products-card";

/** The dashboard's sales section. One range filter above everything it
 * scopes — every tile and chart below re-renders against the same period. */
export function SalesAnalytics() {
  const [range, setRange] = useState<AnalyticsRange>("30d");
  const { data, isLoading, isError, isPlaceholderData } = useSalesAnalytics(range);
  const rangeOption = RANGE_OPTIONS.find((r) => r.value === range)!;
  const isStore = data?.scope !== "mine";

  return (
    <section className="flex flex-col gap-4" aria-labelledby="sales-heading">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="sales-heading" className="text-lg font-semibold">
            {isStore ? "Store sales" : "Your sales"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {isStore ? "Every register, last" : "Sales you rang up, last"} {rangeOption.label}.
          </p>
        </div>
        <ToggleGroup
          variant="outline"
          spacing={0}
          value={[range]}
          onValueChange={(value) => value[0] && setRange(value[0] as AnalyticsRange)}
          aria-label="Date range"
        >
          {RANGE_OPTIONS.map((option) => (
            <ToggleGroupItem key={option.value} value={option.value} className="px-3">
              {option.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      <Alert>
        <Info />
        <AlertDescription>
          Sample data. Sales aren&apos;t recorded yet, so these figures are generated. They&apos;ll switch to real
          numbers once the register starts saving sales.
        </AlertDescription>
      </Alert>

      {isLoading ? (
        <AnalyticsSkeleton />
      ) : isError || !data ? (
        <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          Couldn&apos;t load sales. Please try again.
        </div>
      ) : (
        // Hold the previous range on screen, dimmed, while the next one loads.
        // Grid children get min-w-0 so a wide chart or table can shrink to the
        // column instead of widening it past the screen on phones.
        <div
          className="flex min-w-0 flex-col gap-4"
          style={{ opacity: isPlaceholderData ? 0.6 : 1, transition: "opacity 150ms" }}
        >
          <KpiCards summary={data.summary} periodLabel={rangeOption.label} />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 [&>*]:min-w-0">
            <SalesTrendChart data={data.daily} className="lg:col-span-2" />
            <PaymentMixCard data={data.paymentMix} />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 [&>*]:min-w-0">
            <HourlySalesChart data={data.hourly} />
            <CategorySalesChart data={data.byCategory} />
          </div>

          <TopProductsCard products={data.topProducts} />
        </div>
      )}
    </section>
  );
}

function AnalyticsSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-96 rounded-2xl lg:col-span-2" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    </div>
  );
}
