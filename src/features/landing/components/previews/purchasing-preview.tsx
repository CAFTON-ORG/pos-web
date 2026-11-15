import { ArrowDown } from "lucide-react";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCentavos } from "@/features/products/lib/format";
import { OrderStatusBadge, ReceiptStatusBadge, Timeline } from "@/features/purchasing/components/purchasing-ui";
import { GOODS_RECEIPT, PURCHASE_ORDER, PURCHASE_ORDER_TOTAL, SAMPLE_STORE, SUPPLIER } from "../../lib/sample-cafe";

/**
 * A purchase order and the delivery that filled it (#146), with Purchasing's
 * own status badges and timeline: what was ordered from the supplier, at what
 * cost, and that receiving it added the stock at the main store.
 */
export function PurchasingPreview() {
  return (
    <div className="@container/preview flex flex-col items-stretch gap-2 p-4">
      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>{PURCHASE_ORDER.label}</CardTitle>
          <CardDescription>{SUPPLIER}</CardDescription>
          <CardAction>
            <OrderStatusBadge status="RECEIVED" />
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="hidden text-right @md/preview:table-cell">Unit cost</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {PURCHASE_ORDER.lines.map((line) => (
                <TableRow key={line.name}>
                  <TableCell className="font-medium">{line.name}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {line.quantity} {line.unit}
                  </TableCell>
                  <TableCell className="hidden text-right tabular-nums @md/preview:table-cell">
                    {formatCentavos(line.unitCost)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatCentavos(Number(line.quantity) * line.unitCost)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell colSpan={2} className="@md/preview:hidden">
                  Total
                </TableCell>
                <TableCell colSpan={3} className="hidden @md/preview:table-cell">
                  Total
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatCentavos(PURCHASE_ORDER_TOTAL)}</TableCell>
              </TableRow>
            </TableFooter>
          </Table>
          <Timeline
            steps={[
              { label: "Ordered", by: { name: PURCHASE_ORDER.orderedBy }, at: PURCHASE_ORDER.orderedAt },
              { label: "Received", by: { name: GOODS_RECEIPT.receivedBy }, at: GOODS_RECEIPT.receivedAt },
            ]}
          />
        </CardContent>
      </Card>
      <ArrowDown aria-hidden className="mx-auto size-4 text-muted-foreground" />
      <Card size="sm" className="min-w-0">
        <CardHeader>
          <CardTitle>{GOODS_RECEIPT.label}</CardTitle>
          <CardDescription>Stock added at {SAMPLE_STORE.location}</CardDescription>
          <CardAction>
            <ReceiptStatusBadge status="CONFIRMED" />
          </CardAction>
        </CardHeader>
      </Card>
    </div>
  );
}
