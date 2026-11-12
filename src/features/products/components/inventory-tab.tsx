"use client";

import { useState, type ComponentType } from "react";
import Link from "next/link";
import {
  Boxes,
  CircleSlash,
  ClipboardList,
  History,
  MoreHorizontal,
  PackagePlus,
  SlidersHorizontal,
  TriangleAlert,
  Truck,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Toggle } from "@/components/ui/toggle";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { pageFrom, pick, useUrlSearch, useUrlState } from "@/hooks/use-url-state";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/constants/routes";
import { useMe } from "@/features/auth/hooks/use-me";
import { useCatalogAccess } from "../hooks/use-catalog-access";
import { useInventory, useInventorySummary } from "../hooks/use-products";
import { formatCentavos, formatQuantity } from "../lib/format";
import { INVENTORY_SORTS, type InventoryFilter, type InventorySort, type SortDir } from "../services/products.service";
import type { InventoryRow } from "../types";
import { useCurrentLocation } from "@/features/locations/hooks/use-current-location";
import { StockStatusBadge } from "./catalog-badges";
import { ALL_CATEGORIES, CatalogSearch, CategoryFilter, SortableHead, TablePagination } from "./catalog-toolbar";
import { AdjustStockDialog } from "./adjust-stock-dialog";
import { RestockDialog } from "./restock-dialog";
import { StockHistorySheet } from "./stock-history-sheet";
import { CountStockSheet } from "./count-stock-sheet";

const FILTERS: { value: InventoryFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "low", label: "Low stock" },
  { value: "out", label: "Out of stock" },
];

const FILTER_VALUES = ["all", "low", "out"] as const;
const DIRS = ["asc", "desc"] as const;

/**
 * Stock on hand. Search, category, stock filter, sort and page live in the URL
 * (`iq`, `icategory`, `stock`, `isort`, `idir`, `ipage`), apart from the
 * Products tab's, so each tab keeps its own view.
 */
export function InventoryTab() {
  const { canViewCost, canRestock, canAdjust } = useCatalogAccess();
  // Deliveries are counted in Purchasing → Goods Received (against an order or without one).
  const { data: me } = useMe();
  const canReceive = !!me?.permissions.includes("PURCHASING_MANAGE");
  // Stock is read and changed at the location this device works at (the sidebar's switcher).
  const { current: location } = useCurrentLocation();
  const { get, update } = useUrlState();
  const search = useUrlSearch("iq", "ipage");
  const categoryId = get("icategory") ?? ALL_CATEGORIES;
  const filter: InventoryFilter = pick(get("stock"), FILTER_VALUES, "all");
  const page = pageFrom(get("ipage"));
  const requestedSort = pick(get("isort"), INVENTORY_SORTS, "urgency");
  // Sorting by value needs COST_VIEW; pos-api ignores it otherwise, so does the table.
  const sort: InventorySort = requestedSort === "value" && !canViewCost ? "urgency" : requestedSort;
  const dir = pick(get("idir"), DIRS, "asc");

  const setFilter = (next: InventoryFilter) => update({ stock: next === "all" ? null : next, ipage: null });
  // The default (urgency, most urgent first) stays out of the URL.
  const sortBy = (next: InventorySort, nextDir: SortDir) =>
    update({
      isort: next === "urgency" ? null : next,
      idir: next === "urgency" && nextDir === "asc" ? null : nextDir,
      ipage: null,
    });

  const { data: summary } = useInventorySummary(true);
  const { data, isLoading, isPlaceholderData } = useInventory(
    {
      page,
      search: search.value || undefined,
      categoryId: categoryId === ALL_CATEGORIES ? undefined : categoryId,
      filter,
      sort,
      dir,
    },
    true,
  );

  const [restocking, setRestocking] = useState<InventoryRow | null>(null);
  const [adjusting, setAdjusting] = useState<InventoryRow | null>(null);
  const [viewingHistory, setViewingHistory] = useState<InventoryRow | null>(null);
  const [counting, setCounting] = useState(false);
  // A new key each time a sheet opens, so it starts empty.
  const [sheetKey, setSheetKey] = useState(0);
  const openSheet = (open: (value: boolean) => void) => {
    setSheetKey((k) => k + 1);
    open(true);
  };

  const rows = data?.items ?? [];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4 [&>*]:min-w-0">
        <SummaryCard
          label="Tracked items"
          icon={Boxes}
          value={summary?.trackedItems}
          note={
            summary
              ? `${summary.unitsOnHand.toLocaleString(undefined, { maximumFractionDigits: 3 })} units on hand`
              : "Variants with stock tracking on"
          }
          select={{ active: filter === "all", label: "Show all tracked items", onSelect: () => setFilter("all") }}
        />
        <SummaryCard
          label="Low stock"
          icon={TriangleAlert}
          value={summary?.lowStock}
          note="At or below their alert level"
          tone={summary?.lowStock ? "warn" : undefined}
          select={{
            active: filter === "low",
            label: `Show ${summary?.lowStock ?? ""} low-stock items`,
            onSelect: () => setFilter("low"),
          }}
        />
        <SummaryCard
          label="Out of stock"
          icon={CircleSlash}
          value={summary?.outOfStock}
          note="Nothing left on hand"
          tone={summary?.outOfStock ? "alert" : undefined}
          select={{
            active: filter === "out",
            label: `Show ${summary?.outOfStock ?? ""} out-of-stock items`,
            onSelect: () => setFilter("out"),
          }}
        />
        {canViewCost && (
          <SummaryCard
            label="Stock value"
            icon={Wallet}
            value={summary?.stockValue === undefined ? undefined : formatCentavos(summary.stockValue)}
            note="On hand × cost price"
          />
        )}
      </div>

      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <CatalogSearch
          value={search.text}
          onChange={search.setText}
          placeholder="Search item or SKU"
          label="Search stock"
        />
        <div className="flex flex-wrap items-center gap-2">
          <CategoryFilter
            value={categoryId}
            onChange={(next) => update({ icategory: next === ALL_CATEGORIES ? null : next, ipage: null })}
          />
          <ToggleGroup
            variant="outline"
            spacing={0}
            value={[filter]}
            onValueChange={(value) => value[0] && setFilter(value[0] as InventoryFilter)}
            aria-label="Stock level"
          >
            {FILTERS.map((option) => (
              <ToggleGroupItem key={option.value} value={option.value} className="px-3">
                {option.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
          {location && <span className="text-xs text-muted-foreground">Location: {location.name}</span>}
          {canAdjust && (
            <Button variant="outline" onClick={() => openSheet(setCounting)}>
              <ClipboardList data-icon="inline-start" />
              Count stock
            </Button>
          )}
          {canReceive && (
            <Button render={<Link href={`${ROUTES.goodsReceipts}?receipt=new`} />} nativeButton={false}>
              <Truck data-icon="inline-start" />
              Receive delivery
            </Button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Boxes />
            </EmptyMedia>
            <EmptyTitle>{filter === "all" ? "No stock to show" : "Nothing here right now"}</EmptyTitle>
            <EmptyDescription>
              {filter === "low"
                ? "No item is at or below its low-stock alert."
                : filter === "out"
                  ? "Every tracked item has stock on hand."
                  : "Turn on stock tracking for a variant in the Products tab, or try another search."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <div
            className="overflow-x-auto rounded-xl border"
            style={{ opacity: isPlaceholderData ? 0.6 : 1, transition: "opacity 150ms" }}
          >
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <SortableHead column="name" label="Item" sort={sort} dir={dir} onSort={sortBy} />
                  <SortableHead
                    column="quantity"
                    label="On hand"
                    sort={sort}
                    dir={dir}
                    onSort={sortBy}
                    className="text-right"
                  />
                  <TableHead className="text-right text-xs text-muted-foreground">Alert at</TableHead>
                  <SortableHead column="urgency" label="Status" sort={sort} dir={dir} onSort={sortBy} />
                  {canViewCost && (
                    <>
                      <TableHead className="text-right text-xs text-muted-foreground">Cost</TableHead>
                      <SortableHead
                        column="value"
                        label="Value"
                        sort={sort}
                        dir={dir}
                        onSort={sortBy}
                        firstDir="desc"
                        className="text-right"
                      />
                    </>
                  )}
                  <TableHead className="w-0 text-xs text-muted-foreground">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.variant.id}>
                    <TableCell className="py-3">
                      <div className="flex min-w-0 flex-col">
                        <span className="truncate font-medium">{row.product.name}</span>
                        <span className="truncate text-xs text-muted-foreground">
                          {row.variant.name}
                          {row.variant.sku && ` · ${row.variant.sku}`}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="py-3 text-right font-medium tabular-nums">
                      {formatQuantity(row.quantity, row.variant.unit)}
                    </TableCell>
                    <TableCell className="py-3 text-right text-muted-foreground tabular-nums">
                      {row.lowStockThreshold ? formatQuantity(row.lowStockThreshold, row.variant.unit) : "—"}
                    </TableCell>
                    <TableCell className="py-3">
                      <StockStatusBadge isOut={row.isOut} isLow={row.isLow} />
                    </TableCell>
                    {canViewCost && (
                      <>
                        <TableCell className="py-3 text-right text-muted-foreground tabular-nums">
                          {row.cost ? `${formatCentavos(row.cost)} / ${row.variant.unit.symbol}` : "—"}
                        </TableCell>
                        <TableCell className="py-3 text-right tabular-nums">
                          {row.stockValue === null || row.stockValue === undefined
                            ? "—"
                            : formatCentavos(row.stockValue)}
                        </TableCell>
                      </>
                    )}
                    <TableCell className="py-3">
                      <div className="flex items-center justify-end gap-1">
                        {canRestock && (
                          <Button size="sm" variant="outline" onClick={() => setRestocking(row)}>
                            <PackagePlus data-icon="inline-start" />
                            Restock
                          </Button>
                        )}
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`More for ${row.product.name}, ${row.variant.name}`}
                                className="text-muted-foreground"
                              />
                            }
                          >
                            <MoreHorizontal />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuGroup>
                              {canAdjust && (
                                <DropdownMenuItem onClick={() => setAdjusting(row)}>
                                  <SlidersHorizontal />
                                  Adjust or count
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem onClick={() => setViewingHistory(row)}>
                                <History />
                                Stock history
                              </DropdownMenuItem>
                            </DropdownMenuGroup>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <TablePagination
            page={page}
            total={data!.total}
            pageSize={data!.pageSize}
            noun={["item", "items"]}
            busy={isPlaceholderData}
            onPageChange={(next) => update({ ipage: next === 1 ? null : next }, { push: true })}
          />
        </>
      )}

      <RestockDialog
        key={`restock-${restocking?.variant.id ?? "none"}`}
        row={restocking}
        onOpenChange={(open) => !open && setRestocking(null)}
      />
      <AdjustStockDialog
        key={`adjust-${adjusting?.variant.id ?? "none"}`}
        row={adjusting}
        onOpenChange={(open) => !open && setAdjusting(null)}
      />
      <StockHistorySheet row={viewingHistory} onOpenChange={(open) => !open && setViewingHistory(null)} />
      {canAdjust && <CountStockSheet key={`count-${sheetKey}`} open={counting} onOpenChange={setCounting} />}
    </div>
  );
}

/**
 * A summary number. With `select` the whole tile is a filter button: pressed
 * while its filter is on. A non-zero low/out count gets a quiet colored icon;
 * the number itself stays neutral, and a zero never looks alarming.
 */
function SummaryCard({
  label,
  icon: Icon,
  value,
  note,
  tone,
  select,
}: {
  label: string;
  icon: ComponentType<{ className?: string }>;
  value: number | string | undefined;
  note: string;
  tone?: "warn" | "alert";
  select?: { active: boolean; label: string; onSelect: () => void };
}) {
  const card = (
    <Card
      size="sm"
      className={cn(
        "h-full transition-colors",
        select && "group-hover/toggle:bg-accent/40",
        select?.active && "ring-2 ring-primary",
      )}
    >
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl font-semibold">
          {value === undefined ? <Skeleton className="h-8 w-16" /> : value}
        </CardTitle>
        <CardAction>
          <Icon
            className={cn(
              "size-4 text-muted-foreground",
              tone === "warn" && "text-warning",
              tone === "alert" && "text-destructive",
            )}
          />
        </CardAction>
      </CardHeader>
      <CardFooter className="text-xs text-muted-foreground">{note}</CardFooter>
    </Card>
  );

  if (!select) return card;
  return (
    // A Toggle around the card: pressed while its filter is on (the card shows it with a ring).
    <Toggle
      pressed={select.active}
      onPressedChange={select.onSelect}
      aria-label={select.label}
      className="block h-auto rounded-xl p-0 text-left font-normal whitespace-normal hover:bg-transparent aria-pressed:bg-transparent"
    >
      {card}
    </Toggle>
  );
}
