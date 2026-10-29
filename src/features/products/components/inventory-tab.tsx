"use client";

import { useState, type ComponentType } from "react";
import { Boxes, CircleSlash, History, MoreHorizontal, PackagePlus, SlidersHorizontal, TriangleAlert, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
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
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useCatalogAccess } from "../hooks/use-catalog-access";
import { useInventory, useInventorySummary } from "../hooks/use-products";
import { formatCentavos, formatQuantity } from "../lib/format";
import type { InventoryFilter } from "../services/products.service";
import type { InventoryRow } from "../types";
import { StockStatusBadge } from "./catalog-badges";
import { ALL_CATEGORIES, CatalogSearch, CategoryFilter, TablePagination } from "./catalog-toolbar";
import { AdjustStockDialog } from "./adjust-stock-dialog";
import { RestockDialog } from "./restock-dialog";
import { StockHistorySheet } from "./stock-history-sheet";

const FILTERS: { value: InventoryFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "low", label: "Low stock" },
  { value: "out", label: "Out of stock" },
];

export function InventoryTab() {
  const { canViewCost, canRestock, canAdjust } = useCatalogAccess();
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState(ALL_CATEGORIES);
  const [filter, setFilter] = useState<InventoryFilter>("all");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search.trim());

  const filterKey = `${debouncedSearch}|${categoryId}|${filter}`;
  const [lastFilterKey, setLastFilterKey] = useState(filterKey);
  if (lastFilterKey !== filterKey) {
    setLastFilterKey(filterKey);
    setPage(1);
  }

  const { data: summary } = useInventorySummary(true);
  const { data, isLoading, isPlaceholderData } = useInventory(
    {
      page,
      search: debouncedSearch || undefined,
      categoryId: categoryId === ALL_CATEGORIES ? undefined : categoryId,
      filter,
    },
    true,
  );

  const [restocking, setRestocking] = useState<InventoryRow | null>(null);
  const [adjusting, setAdjusting] = useState<InventoryRow | null>(null);
  const [viewingHistory, setViewingHistory] = useState<InventoryRow | null>(null);

  const rows = data?.items ?? [];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4 [&>*]:min-w-0">
        <SummaryCard
          label="Tracked items"
          icon={Boxes}
          value={summary?.trackedItems}
          note="Variants with stock tracking on"
        />
        <SummaryCard
          label="Low stock"
          icon={TriangleAlert}
          value={summary?.lowStock}
          note="At or below their alert level"
          onSelect={() => setFilter("low")}
        />
        <SummaryCard
          label="Out of stock"
          icon={CircleSlash}
          value={summary?.outOfStock}
          note="Nothing left on hand"
          onSelect={() => setFilter("out")}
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
        <CatalogSearch value={search} onChange={setSearch} placeholder="Search item or SKU" label="Search stock" />
        <div className="flex flex-wrap items-center gap-2">
          <CategoryFilter value={categoryId} onChange={setCategoryId} />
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
        <span className="text-xs text-muted-foreground lg:ml-auto">Location: Main store</span>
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
                  <TableHead className="text-xs text-muted-foreground">Item</TableHead>
                  <TableHead className="text-right text-xs text-muted-foreground">On hand</TableHead>
                  <TableHead className="text-right text-xs text-muted-foreground">Alert at</TableHead>
                  <TableHead className="text-xs text-muted-foreground">Status</TableHead>
                  {canViewCost && (
                    <>
                      <TableHead className="text-right text-xs text-muted-foreground">Cost</TableHead>
                      <TableHead className="text-right text-xs text-muted-foreground">Value</TableHead>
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
                          {row.stockValue === null || row.stockValue === undefined ? "—" : formatCentavos(row.stockValue)}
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
            onPageChange={setPage}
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
    </div>
  );
}

function SummaryCard({
  label,
  icon: Icon,
  value,
  note,
  onSelect,
}: {
  label: string;
  icon: ComponentType<{ className?: string }>;
  value: number | string | undefined;
  note: string;
  onSelect?: () => void;
}) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl font-semibold">
          {value === undefined ? <Skeleton className="h-8 w-16" /> : value}
        </CardTitle>
        <CardAction>
          <Icon className="size-4 text-muted-foreground" />
        </CardAction>
      </CardHeader>
      <CardFooter className="justify-between gap-2 text-xs text-muted-foreground">
        <span>{note}</span>
        {onSelect && (
          <Button size="xs" variant="link" className="px-0" onClick={onSelect}>
            Show
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
