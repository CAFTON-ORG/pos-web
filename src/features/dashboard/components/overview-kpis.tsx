"use client";

import type { ReactNode } from "react";
import { PackageX, PiggyBank, TriangleAlert, Truck, Wallet, Warehouse } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { KpiCard } from "@/features/analytics/components/kpi-cards";
import { formatCount, formatPeso } from "@/features/analytics/lib/format";
import { cn } from "@/lib/utils";
import { previousLabel, salesListHref, sameDays } from "../lib/period";
import type { Overview } from "../types";

/** Up to four across on a laptop; five or six wrap to rows of three, and a lone tile stays tile-sized. */
const LG_COLUMNS: Record<number, string> = {
  2: "lg:grid-cols-2",
  3: "lg:grid-cols-3",
  4: "lg:grid-cols-4",
};

/**
 * The overview's headline figures: Total Sales, Total Purchases, Inventory
 * Value, Gross Profit, Low Stock and Out of Stock. pos-api leaves out what
 * the viewer may not see, and so does this: no tile, no "₱0", and the grid
 * reflows. Each tile opens its module on the same days.
 */
export function OverviewKpis({ overview }: { overview: Overview }) {
  const w = overview.window;
  const vs = previousLabel(w);
  const mine = overview.scope === "mine";
  const sales = overview.transactions.value;
  const missingCosts = overview.grossProfit?.itemsWithoutCost ?? 0;
  const where = overview.inventoryLocation?.name;

  const tiles: ReactNode[] = [
    <KpiCard
      key="sales"
      label={mine ? "Your sales" : "Total sales"}
      icon={Wallet}
      metric={overview.totalSales}
      format={formatPeso}
      previousLabel={vs}
      trend={overview.salesTrend.map((p) => p.value)}
      footnote={`· ${formatCount(sales)} ${sales === 1 ? "sale" : "sales"}`}
      href={salesListHref(w)}
      linkLabel="Total sales: see these sales"
    />,
  ];
  if (overview.totalPurchases) {
    const receipts = overview.totalPurchases.receipts;
    tiles.push(
      <KpiCard
        key="purchases"
        label="Total purchases"
        icon={Truck}
        metric={overview.totalPurchases}
        format={formatPeso}
        previousLabel={vs}
        trend={overview.purchasesTrend?.map((p) => p.value)}
        footnote={`· ${formatCount(receipts)} ${receipts === 1 ? "delivery" : "deliveries"}`}
        href={ROUTES.purchaseOrders}
        linkLabel="Total purchases: see the purchase orders"
        note="Goods accepted on deliveries confirmed in this period, at what they cost."
      />,
    );
  }
  if (overview.inventoryValue !== undefined) {
    tiles.push(
      <KpiCard
        key="value"
        label="Inventory value"
        icon={Warehouse}
        value={overview.inventoryValue}
        format={formatPeso}
        footnote={where ? `On hand now at ${where}` : "On hand now"}
        href={ROUTES.inventory}
        linkLabel="Inventory value: see the inventory"
      />,
    );
  }
  if (overview.grossProfit) {
    tiles.push(
      <KpiCard
        key="profit"
        label="Gross profit"
        icon={PiggyBank}
        metric={overview.grossProfit}
        format={formatPeso}
        previousLabel={vs}
        href={`${ROUTES.salesReports}?report=profit&${sameDays(w)}`}
        linkLabel="Gross profit: see the gross profit report"
        note={
          missingCosts > 0
            ? `Leaves out ${formatCount(missingCosts)} ${missingCosts === 1 ? "item" : "items"} sold without a cost.`
            : undefined
        }
      />,
    );
  }
  if (overview.lowStock !== undefined) {
    tiles.push(
      <KpiCard
        key="low"
        label="Low stock"
        icon={TriangleAlert}
        tone="warning"
        value={overview.lowStock}
        format={formatCount}
        footnote={overview.lowStock === 0 ? "Nothing running low" : "At or under their reorder level"}
        href={`${ROUTES.inventory}?stock=low`}
        linkLabel="Low stock: see the items running low"
      />,
    );
  }
  if (overview.outOfStock !== undefined) {
    tiles.push(
      <KpiCard
        key="out"
        label="Out of stock"
        icon={PackageX}
        tone="destructive"
        value={overview.outOfStock}
        format={formatCount}
        footnote={overview.outOfStock === 0 ? "Everything's in stock" : "None left on hand"}
        href={`${ROUTES.inventory}?stock=out`}
        linkLabel="Out of stock: see the items that ran out"
      />,
    );
  }

  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-4 sm:grid-cols-2 [&>*]:min-w-0",
        LG_COLUMNS[tiles.length] ?? "lg:grid-cols-3",
      )}
    >
      {tiles}
    </div>
  );
}
