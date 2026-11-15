"use client";

import { PackageX, TriangleAlert, Wallet } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { HourlySalesChart } from "@/features/analytics/components/hourly-sales-chart";
import { KpiCard } from "@/features/analytics/components/kpi-cards";
import { TopProductsCard } from "@/features/analytics/components/top-products-card";
import { formatCount, formatPeso } from "@/features/analytics/lib/format";
import { HOURLY, TODAY, TOP_PRODUCTS } from "../../lib/sample-cafe";

/**
 * The dashboard's today view (#146), from the dashboard's own tiles and
 * charts with the example café's day: sales against yesterday, low and out
 * of stock, sales by hour, top products. Lays itself out by its own width.
 */
export function DashboardPreview() {
  const sales = TODAY.transactions.value;
  return (
    <div className="@container/preview flex flex-col gap-4 p-4">
      <div className="grid grid-cols-1 gap-4 @lg/preview:grid-cols-3 [&>*]:min-w-0">
        <KpiCard
          label="Total sales"
          icon={Wallet}
          metric={TODAY.sales}
          format={formatPeso}
          previousLabel="yesterday"
          trend={TODAY.trend}
          footnote={`· ${formatCount(sales)} sales`}
          href={ROUTES.sales}
          linkLabel="Total sales"
        />
        <KpiCard
          label="Low stock"
          icon={TriangleAlert}
          value={TODAY.lowStock}
          format={formatCount}
          footnote="At or under their reorder level"
          href={ROUTES.inventory}
          linkLabel="Low stock"
        />
        <KpiCard
          label="Out of stock"
          icon={PackageX}
          value={TODAY.outOfStock}
          format={formatCount}
          footnote="None left on hand"
          href={ROUTES.inventory}
          linkLabel="Out of stock"
        />
      </div>
      <div className="grid grid-cols-1 gap-4 @3xl/preview:grid-cols-[3fr_2fr] [&>*]:min-w-0">
        <HourlySalesChart data={HOURLY} today />
        <TopProductsCard products={TOP_PRODUCTS} />
      </div>
    </div>
  );
}
