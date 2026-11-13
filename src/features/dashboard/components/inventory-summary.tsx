"use client";

import Link from "next/link";
import { ArrowRight, PackageCheck, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item";
import { ROUTES } from "@/constants/routes";
import { formatCount, formatPeso } from "@/features/analytics/lib/format";
import { useMe } from "@/features/auth/hooks/use-me";
import type { Overview, ReorderItem } from "../types";

const itemName = (r: ReorderItem) =>
  r.variant.name === "Regular" ? r.product.name : `${r.product.name} ${r.variant.name}`;

/**
 * What's on hand now (whatever the period): stock value (COST_VIEW), how many
 * items are low or out, and the most urgent five to reorder, with a shortcut
 * to order more (PURCHASING_MANAGE). Only rendered with INVENTORY_VIEW.
 */
export function InventorySummary({ overview }: { overview: Overview }) {
  const { data: me } = useMe();
  const canOrder = !!me?.permissions.includes("PURCHASING_MANAGE");
  const reorder = overview.reorder ?? [];
  const low = overview.lowStock ?? 0;
  const out = overview.outOfStock ?? 0;
  const where = overview.inventoryLocation?.name;

  const figures = [
    ...(overview.inventoryValue !== undefined
      ? [{ label: "Stock value", value: formatPeso(overview.inventoryValue), href: ROUTES.inventory }]
      : []),
    { label: "Tracked items", value: formatCount(overview.trackedItems ?? 0), href: ROUTES.inventory },
    { label: "Low stock", value: formatCount(low), href: `${ROUTES.inventory}?stock=low` },
    { label: "Out of stock", value: formatCount(out), href: `${ROUTES.inventory}?stock=out` },
  ];

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Inventory summary</CardTitle>
        <CardDescription>{where ? `On hand now at ${where}.` : "On hand now."}</CardDescription>
        <CardAction>
          <Link
            href={ROUTES.inventory}
            className="group flex items-center gap-1 rounded-sm text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30"
          >
            Inventory
            <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="grid grid-cols-2 gap-3 self-start">
          {figures.map((f) => (
            <Link
              key={f.label}
              href={f.href}
              className="flex flex-col gap-1 rounded-xl border p-3 outline-none transition-colors duration-200 hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/30"
            >
              <span className="text-xs text-muted-foreground">{f.label}</span>
              <span className="text-lg font-semibold tabular-nums">{f.value}</span>
            </Link>
          ))}
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-medium">To reorder</h3>
            {canOrder && reorder.length > 0 && (
              <Button
                size="sm"
                variant="outline"
                render={<Link href={`${ROUTES.purchaseOrders}?order=new`} />}
                nativeButton={false}
              >
                <Plus data-icon="inline-start" />
                Create purchase order
              </Button>
            )}
          </div>
          {reorder.length === 0 ? (
            <Empty className="border border-dashed p-6">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <PackageCheck />
                </EmptyMedia>
                <EmptyTitle>Nothing to reorder</EmptyTitle>
                <EmptyDescription>Nothing is low or out of stock right now.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <ItemGroup className="rounded-xl border">
              {reorder.map((r) => (
                <Item key={r.variant.id} size="sm" className="rounded-none border-0 border-b last:border-b-0">
                  <ItemContent className="min-w-0">
                    <ItemTitle className="truncate">{itemName(r)}</ItemTitle>
                    <ItemDescription>
                      {r.quantity} {r.variant.unit.symbol} on hand
                      {r.lowStockThreshold !== null && ` · reorder at ${r.lowStockThreshold}`}
                    </ItemDescription>
                  </ItemContent>
                  <ItemActions>
                    <Badge variant={r.isOut ? "destructive" : "secondary"}>{r.isOut ? "Out" : "Low"}</Badge>
                  </ItemActions>
                </Item>
              ))}
            </ItemGroup>
          )}
          {low + out > reorder.length && (
            <Link
              href={`${ROUTES.inventory}?stock=${out > 0 ? "out" : "low"}`}
              className="w-fit text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              and {formatCount(low + out - reorder.length)} more
            </Link>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
