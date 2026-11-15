import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MovementTypeBadge, StockStatusBadge } from "@/features/products/components/catalog-badges";
import { GOODS_RECEIPT, PURCHASE_ORDER, SAMPLE_STORE, STOCK } from "../../lib/sample-cafe";

/**
 * Stock at the main store (#146): the inventory list with the app's own
 * stock badges, and the latest movement, the delivery from Purchasing.
 * Quantities are the example café's (`sample-cafe.ts`).
 */
export function InventoryPreview() {
  const beans = PURCHASE_ORDER.lines[0];
  return (
    <div className="@container/preview flex flex-col gap-4 p-4">
      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Inventory</CardTitle>
          <CardDescription>On hand now at {SAMPLE_STORE.location}.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead className="hidden @md/preview:table-cell">Category</TableHead>
                <TableHead className="text-right">On hand</TableHead>
                <TableHead className="text-right">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {STOCK.map((row) => (
                <TableRow key={row.name}>
                  <TableCell className="font-medium">{row.name}</TableCell>
                  <TableCell className="hidden text-muted-foreground @md/preview:table-cell">{row.category}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {row.quantity} {row.unit}
                  </TableCell>
                  <TableCell className="text-right">
                    <StockStatusBadge isLow={row.isLow} isOut={row.isOut} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <Card size="sm" className="min-w-0">
        <CardContent className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <MovementTypeBadge type="RECEIPT" />
          <span className="font-medium tabular-nums">
            +{beans.quantity} {beans.unit} {beans.name}
          </span>
          <span className="text-muted-foreground">
            {GOODS_RECEIPT.label} · received by {GOODS_RECEIPT.receivedBy}
          </span>
        </CardContent>
      </Card>
    </div>
  );
}
