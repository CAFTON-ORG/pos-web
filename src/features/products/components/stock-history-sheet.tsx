"use client";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useCatalogAccess } from "../hooks/use-catalog-access";
import { useStockMovements } from "../hooks/use-products";
import { formatCentavos, formatDateTime, formatQuantity, formatSignedQuantity } from "../lib/format";
import type { InventoryRow } from "../types";
import { MovementTypeBadge } from "./catalog-badges";

/** Every change to one item's stock, newest first, a page at a time. The ledger is append-only. */
export function StockHistorySheet({
  row,
  onOpenChange,
}: {
  row: InventoryRow | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { canViewCost } = useCatalogAccess();
  const history = useStockMovements(row?.variant.id ?? null);
  const movements = history.data?.pages.flatMap((page) => page.items);
  const total = history.data?.pages[0]?.total ?? 0;
  const isLoading = history.isLoading;
  const unit = row?.variant.unit;

  return (
    <Dialog open={!!row} onOpenChange={onOpenChange}>
      <DialogContent size="2xl">
        <DialogHeader>
          <DialogTitle>Stock history</DialogTitle>
          <DialogDescription>
            {row && unit && (
              <>
                {row.product.name} · {row.variant.name} · {formatQuantity(row.quantity, unit)} on hand at{" "}
                {row.location.name}
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="gap-5">
          {isLoading || !unit ? (
            <div className="flex flex-col gap-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableHead className="text-xs text-muted-foreground">Change</TableHead>
                    <TableHead className="text-right text-xs text-muted-foreground">Quantity</TableHead>
                    <TableHead className="text-right text-xs text-muted-foreground">Balance</TableHead>
                    <TableHead className="text-xs text-muted-foreground">Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {movements?.map((movement) => (
                    <TableRow key={movement.id}>
                      <TableCell className="py-3 align-top">
                        <div className="flex flex-col items-start gap-1">
                          <MovementTypeBadge type={movement.type} />
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {formatDateTime(movement.createdAt)}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="py-3 text-right align-top font-medium tabular-nums">
                        {formatSignedQuantity(movement.quantity, unit)}
                      </TableCell>
                      <TableCell className="py-3 text-right align-top tabular-nums">
                        {formatQuantity(movement.balance, unit)}
                      </TableCell>
                      <TableCell className="py-3 align-top whitespace-normal">
                        <div className="flex min-w-48 flex-col gap-0.5 text-xs">
                          {movement.reason && <span className="text-foreground">{movement.reason}</span>}
                          <span className="text-muted-foreground">
                            by {movement.createdBy} · {movement.location.name}
                          </span>
                          {movement.approvedBy && (
                            <span className="text-destructive">Below-zero override by {movement.approvedBy}</span>
                          )}
                          {canViewCost && movement.unitCost !== null && (
                            <span className="text-muted-foreground tabular-nums">
                              Cost {formatCentavos(movement.unitCost)} / {unit.symbol}
                            </span>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
          {movements && movements.length > 0 && (
            <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
              <span>
                Showing {movements.length} of {total} changes
              </span>
              {history.hasNextPage && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={history.isFetchingNextPage}
                  onClick={() => void history.fetchNextPage()}
                >
                  {history.isFetchingNextPage ? "Loading…" : "Load more"}
                </Button>
              )}
            </div>
          )}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
