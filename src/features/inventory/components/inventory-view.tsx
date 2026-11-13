"use client";

import { PieChart } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { useRequirePermission } from "@/features/auth/hooks/use-require-permission";
import { InventoryTab } from "@/features/products/components/inventory-tab";
import { useCatalogAccess } from "@/features/products/hooks/use-catalog-access";
import { useInventorySummary } from "@/features/products/hooks/use-products";
import { formatCentavos } from "@/features/products/lib/format";

/**
 * Storage / Inventory → Inventory Overview: the state of stock at this
 * device's location. Tiles (tracked items, low, out, value; each filters the
 * table), what each category holds, then every tracked item with its actions
 * (restock, adjust, history, count, receive). Needs INVENTORY_VIEW.
 */
export function InventoryView() {
  const { allowed } = useRequirePermission("INVENTORY_VIEW");
  if (!allowed) return null;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Inventory Overview" description="What's on hand, what's running low, and what it's worth." />
      <InventoryTab />
      <CategoryBreakdown />
    </div>
  );
}

/** Items in stock (and, with COST_VIEW, their value) per category, as bars. */
function CategoryBreakdown() {
  const { canViewCost } = useCatalogAccess();
  const { data: summary, isLoading } = useInventorySummary(true);
  const rows = summary?.byCategory ?? [];
  const measure = (r: (typeof rows)[number]) => (canViewCost ? (r.value ?? 0) : r.items);
  const max = Math.max(1, ...rows.map(measure));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <PieChart className="size-4 text-muted-foreground" /> By category
        </CardTitle>
        <CardDescription>{canViewCost ? "Stock value per category." : "Items in stock per category."}</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-6 w-full" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">No tracked stock yet.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {rows.map((r) => (
              <li key={r.category ?? "none"} className="flex flex-col gap-1">
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="truncate">{r.category ?? "No category"}</span>
                  <span className="shrink-0 text-muted-foreground tabular-nums">
                    {canViewCost && r.value !== undefined ? `${formatCentavos(r.value)} · ` : ""}
                    {r.items} {r.items === 1 ? "item" : "items"}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                  <div className="h-full rounded-full bg-chart-1" style={{ width: `${(measure(r) / max) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
