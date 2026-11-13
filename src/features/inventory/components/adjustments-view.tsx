"use client";

import { useState } from "react";
import { ClipboardList, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useRequirePermission } from "@/features/auth/hooks/use-require-permission";
import { useCurrentLocation } from "@/features/locations/hooks/use-current-location";
import { AdjustStockDialog } from "@/features/products/components/adjust-stock-dialog";
import { CountStockSheet } from "@/features/products/components/count-stock-sheet";
import { StockItemPicker, type StockItem } from "@/features/products/components/stock-item-picker";
import { useCatalogAccess } from "@/features/products/hooks/use-catalog-access";
import type { InventoryRow } from "@/features/products/types";
import { LedgerView } from "./ledger-view";

/**
 * Storage / Inventory → Stock Adjustments: the audit trail of hand corrections
 * (counts, adjustments, waste) with reason, who, who approved, and value. With
 * INVENTORY_ADJUST, record a new one (pick the item, then the same dialog as
 * Inventory's row action) or a whole stock count.
 */
export function AdjustmentsView() {
  const { allowed } = useRequirePermission("INVENTORY_VIEW");
  const { canAdjust } = useCatalogAccess();
  const { current: location } = useCurrentLocation();
  const [picking, setPicking] = useState(false);
  const [adjusting, setAdjusting] = useState<InventoryRow | null>(null);
  const [counting, setCounting] = useState(false);
  const [sheetKey, setSheetKey] = useState(0);
  if (!allowed) return null;

  // The picked item, as the row the Adjust dialog expects, at this device's location.
  const toRow = (item: StockItem): InventoryRow => ({
    product: { id: "", name: item.productName, category: null },
    variant: { id: item.variantId, name: item.variantName ?? "Regular", sku: null, unit: item.unit },
    location: location ? { id: location.id, name: location.name } : { id: "", name: "this location" },
    quantity: item.onHand,
    lowStockThreshold: null,
    isLow: false,
    isOut: false,
  });

  return (
    <>
      <LedgerView
        kind="adjustments"
        title="Stock Adjustments"
        description="Counts, corrections and waste: what changed, why, and who did it."
        actions={
          canAdjust && (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setSheetKey((k) => k + 1);
                  setCounting(true);
                }}
              >
                <ClipboardList data-icon="inline-start" /> Count stock
              </Button>
              <Button onClick={() => setPicking(true)}>
                <SlidersHorizontal data-icon="inline-start" /> New adjustment
              </Button>
            </div>
          )
        }
      />

      <Dialog open={picking} onOpenChange={setPicking}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Which item?</DialogTitle>
            <DialogDescription>Scan it or search by name or SKU.</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <StockItemPicker
              onPick={(item) => {
                setPicking(false);
                setAdjusting(toRow(item));
              }}
            />
          </DialogBody>
        </DialogContent>
      </Dialog>

      {/* A fresh dialog for each item. */}
      <AdjustStockDialog
        key={adjusting?.variant.id ?? "none"}
        row={adjusting}
        onOpenChange={(open) => !open && setAdjusting(null)}
      />
      <CountStockSheet key={sheetKey} open={counting} onOpenChange={setCounting} />
    </>
  );
}
