"use client";

import { Wallet } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { KpiCard } from "@/features/analytics/components/kpi-cards";
import { formatCount, formatPeso } from "@/features/analytics/lib/format";
import { StockStatusBadge } from "@/features/products/components/catalog-badges";
import { TODAY } from "../../lib/sample-cafe";

/**
 * The dashboard at a glance (#148): today's sales from the dashboard's own
 * tile, and how many items are running low. Small enough to sit on a corner
 * of the hero's Register, so the first screen shows the checkout and the
 * business behind it.
 */
export function DashboardGlance() {
  return (
    <div className="flex flex-col gap-3 p-3">
      <KpiCard
        label="Total sales"
        icon={Wallet}
        metric={TODAY.sales}
        format={formatPeso}
        previousLabel="yesterday"
        trend={TODAY.trend}
        footnote={`· ${formatCount(TODAY.transactions.value)} sales`}
        href={ROUTES.sales}
        linkLabel="Total sales"
      />
      <div className="flex items-center justify-between gap-3 rounded-2xl border bg-card px-4 py-3 text-sm">
        <span className="font-medium">{TODAY.lowStock} items running low</span>
        <StockStatusBadge isLow isOut={false} />
      </div>
    </div>
  );
}
