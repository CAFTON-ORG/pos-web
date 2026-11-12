"use client";

import { ClipboardList, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { PageHeader } from "@/components/shared/page-header";
import { RecordsList, type RecordColumn } from "@/components/shared/records/records-list";
import { RecordsEmpty, RecordsResults } from "@/components/shared/records/records-results";
import { useRequirePermission } from "@/features/auth/hooks/use-require-permission";
import { formatCentavos } from "@/features/products/lib/format";
import { useDocFilters } from "../hooks/use-doc-filters";
import { usePurchasingAccess, usePurchasingList } from "../hooks/use-purchasing";
import { ORDER_STATUS_LABELS, type OrderStatus, type PurchaseOrder } from "../types";
import { PurchaseOrderSheet } from "./purchase-order-sheet";
import { ALL, Choice, DocSearch, formatDate, OrderStatusBadge, SupplierSelect } from "./purchasing-ui";

const STATUSES = Object.keys(ORDER_STATUS_LABELS) as OrderStatus[];

/**
 * Purchasing → Purchase Orders: what was ordered from whom, and what's still
 * to come. Filters (number, status, supplier, outstanding only), page and the
 * open order live in the URL. Needs PURCHASING_VIEW; changing PURCHASING_MANAGE.
 */
export function PurchaseOrdersView() {
  const { allowed } = useRequirePermission("PURCHASING_VIEW");
  const { canManage, canViewCost } = usePurchasingAccess();
  const f = useDocFilters({ openKey: "order", statuses: STATUSES, extra: ["outstanding"] });
  const outstanding = f.get("outstanding") === "1";
  const list = usePurchasingList(
    "orders",
    { ...f.api, search: f.search.value || undefined, outstanding: outstanding || undefined },
    allowed,
  );
  if (!allowed) return null;

  const columns: RecordColumn<PurchaseOrder>[] = [
    { key: "number", header: "Order", cell: (o) => <span className="font-mono font-medium">{o.label}</span> },
    { key: "supplier", header: "Supplier", cell: (o) => <span className="truncate">{o.supplier.name}</span> },
    { key: "location", header: "Deliver to", cell: (o) => <span className="truncate">{o.location.name}</span> },
    { key: "status", header: "Status", cell: (o) => <OrderStatusBadge status={o.status} /> },
    { key: "dates", header: "Ordered / expected", cell: (o) => <OrderDates order={o} /> },
    ...(canViewCost
      ? [{ key: "total", header: "Total", numeric: true, cell: (o: PurchaseOrder) => formatCentavos(o.subtotal ?? 0) }]
      : []),
    { key: "received", header: "Received", cell: (o) => <ReceivedBar order={o} /> },
  ];
  const statusItems = [
    { value: ALL, label: "All statuses" },
    ...STATUSES.map((s) => ({ value: s, label: ORDER_STATUS_LABELS[s] })),
  ];

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Purchase Orders"
        description="What you've ordered from suppliers, and what's still to arrive."
        action={
          canManage && (
            <Button onClick={() => f.open("new")}>
              <Plus data-icon="inline-start" /> New order
            </Button>
          )
        }
      />

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <DocSearch search={f.search} placeholder="PO number" />
        <Choice
          label="Status"
          value={f.status}
          onChange={(v) => f.set({ status: v === ALL ? null : v })}
          items={statusItems}
        />
        <SupplierSelect all value={f.supplierId} onChange={(v) => f.set({ supplier: v === ALL ? null : v })} />
        <div className="flex items-center gap-2">
          <Switch
            id="outstanding-only"
            checked={outstanding}
            onCheckedChange={(on) => f.set({ outstanding: on ? "1" : null })}
          />
          <Label htmlFor="outstanding-only">Still to arrive</Label>
        </div>
      </div>

      <RecordsResults
        query={list}
        noun="orders"
        filtered={f.filtered}
        search={f.search.value}
        onClear={f.clear}
        {...f.pagination}
        empty={
          <RecordsEmpty
            icon={<ClipboardList />}
            title="No purchase orders yet"
            description="Order stock from a supplier, then receive it against the order when it arrives."
            action={
              canManage && (
                <Button onClick={() => f.open("new")}>
                  <Plus data-icon="inline-start" /> New order
                </Button>
              )
            }
          />
        }
      >
        {(rows) => (
          <RecordsList
            rows={rows}
            columns={columns}
            grid={
              canViewCost
                ? "lg:grid-cols-[7rem_minmax(0,1.5fr)_minmax(0,1fr)_8rem_9rem_7rem_7rem]"
                : "lg:grid-cols-[7rem_minmax(0,1.5fr)_minmax(0,1fr)_8rem_9rem_7rem]"
            }
            hrefFor={(id) => f.hrefWith({ order: id })}
            openId={f.openId}
            label={(o) => `${o.label}, ${o.supplier.name}, ${ORDER_STATUS_LABELS[o.status]}`}
            muted={(o) => o.status === "CANCELLED" || o.status === "CLOSED"}
            card={(o) => (
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-medium">{o.label}</span>
                  <OrderStatusBadge status={o.status} />
                </div>
                <span className="truncate text-sm">{o.supplier.name}</span>
                <span className="truncate text-xs text-muted-foreground">
                  To {o.location.name} · {formatDate(o.orderDate)}
                  {canViewCost && ` · ${formatCentavos(o.subtotal ?? 0)}`}
                  {o.status !== "DRAFT" && ` · ${o.percentReceived}% received`}
                </span>
              </div>
            )}
          />
        )}
      </RecordsResults>

      <PurchaseOrderSheet id={f.openId} onClose={() => f.open(null)} onOpen={f.open} defaultSupplierId={f.supplierId} />
    </div>
  );
}

function OrderDates({ order }: { order: PurchaseOrder }) {
  return (
    <span className="flex flex-col text-xs leading-tight">
      <span>{formatDate(order.orderedAt ?? order.orderDate)}</span>
      <span className="text-muted-foreground">
        {order.expectedDate ? `Due ${formatDate(order.expectedDate)}` : "No date"}
      </span>
    </span>
  );
}

function ReceivedBar({ order }: { order: PurchaseOrder }) {
  if (order.status === "DRAFT" || order.status === "CANCELLED") return <span className="text-muted-foreground">—</span>;
  return (
    <span className="flex items-center gap-2">
      <Progress
        value={order.percentReceived}
        className="h-1.5 flex-1"
        aria-label={`${order.percentReceived}% received`}
      />
      <span className="w-9 text-right text-xs tabular-nums">{order.percentReceived}%</span>
    </span>
  );
}
