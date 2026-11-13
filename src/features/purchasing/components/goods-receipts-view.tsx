"use client";

import { PackageCheck, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { RecordsList, type RecordColumn } from "@/components/shared/records/records-list";
import { RecordsEmpty, RecordsResults } from "@/components/shared/records/records-results";
import { useRequirePermission } from "@/features/auth/hooks/use-require-permission";
import { formatCentavos } from "@/features/products/lib/format";
import { useDocFilters } from "../hooks/use-doc-filters";
import { usePurchasingAccess, usePurchasingList } from "../hooks/use-purchasing";
import { RECEIPT_STATUS_LABELS, type GoodsReceipt, type ReceiptStatus } from "../types";
import { GoodsReceiptSheet } from "./goods-receipt-sheet";
import { ALL, Choice, DocSearch, formatDate, ReceiptStatusBadge, SupplierSelect } from "./purchasing-ui";

const STATUSES = Object.keys(RECEIPT_STATUS_LABELS) as ReceiptStatus[];

/**
 * Purchasing → Goods Received: deliveries counted at the door, against a
 * purchase order or without one. `?receipt=new&po=…` starts receiving that
 * order. Needs PURCHASING_VIEW; receiving PURCHASING_MANAGE.
 */
export function GoodsReceiptsView() {
  const { allowed } = useRequirePermission("PURCHASING_VIEW");
  const { canManage, canViewCost } = usePurchasingAccess();
  const f = useDocFilters({ openKey: "receipt", statuses: STATUSES });
  const list = usePurchasingList("receipts", { ...f.api, search: f.search.value || undefined }, allowed);
  if (!allowed) return null;

  const columns: RecordColumn<GoodsReceipt>[] = [
    { key: "number", header: "Receipt", cell: (r) => <span className="font-mono font-medium">{r.label}</span> },
    { key: "supplier", header: "Supplier", cell: (r) => <span className="truncate">{r.supplier.name}</span> },
    {
      key: "order",
      header: "Order",
      cell: (r) =>
        r.purchaseOrder ? (
          <span className="font-mono text-xs">{r.purchaseOrder.label}</span>
        ) : (
          <span className="text-muted-foreground">No PO</span>
        ),
    },
    { key: "location", header: "Location", cell: (r) => <span className="truncate">{r.location.name}</span> },
    { key: "date", header: "Received", cell: (r) => formatDate(r.receivedAt) },
    { key: "status", header: "Status", cell: (r) => <ReceiptStatusBadge status={r.status} /> },
    ...(canViewCost
      ? [
          {
            key: "value",
            header: "Accepted value",
            numeric: true,
            cell: (r: GoodsReceipt) => formatCentavos(r.acceptedValue ?? 0),
          },
        ]
      : []),
  ];
  const statusItems = [
    { value: ALL, label: "All statuses" },
    ...STATUSES.map((s) => ({ value: s, label: RECEIPT_STATUS_LABELS[s] })),
  ];
  const receiveButton = canManage && (
    <Button onClick={() => f.open("new")}>
      <Plus data-icon="inline-start" /> Receive delivery
    </Button>
  );

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Goods Received"
        description="Count what arrived. Only accepted goods are added to stock."
        action={receiveButton}
      />

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <DocSearch search={f.search} placeholder="GRN number" />
        <Choice
          label="Status"
          value={f.status}
          onChange={(v) => f.set({ status: v === ALL ? null : v })}
          items={statusItems}
        />
        <SupplierSelect all value={f.supplierId} onChange={(v) => f.set({ supplier: v === ALL ? null : v })} />
      </div>

      <RecordsResults
        query={list}
        noun="receipts"
        filtered={f.filtered}
        search={f.search.value}
        onClear={f.clear}
        {...f.pagination}
        empty={
          <RecordsEmpty
            icon={<PackageCheck />}
            title="Nothing received yet"
            description="When a delivery arrives, count it here against its purchase order, or without one."
            action={receiveButton}
          />
        }
      >
        {(rows) => (
          <RecordsList
            rows={rows}
            columns={columns}
            grid={
              canViewCost
                ? "lg:grid-cols-[7.5rem_minmax(0,1.5fr)_7rem_minmax(0,1fr)_7rem_6rem_8rem]"
                : "lg:grid-cols-[7.5rem_minmax(0,1.5fr)_7rem_minmax(0,1fr)_7rem_6rem]"
            }
            hrefFor={(id) => f.hrefWith({ receipt: id, po: null })}
            openId={f.openId}
            label={(r) => `${r.label}, ${r.supplier.name}, ${RECEIPT_STATUS_LABELS[r.status]}`}
            muted={(r) => r.status === "CANCELLED"}
            card={(r) => (
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-medium">{r.label}</span>
                  <ReceiptStatusBadge status={r.status} />
                </div>
                <span className="truncate text-sm">{r.supplier.name}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {r.purchaseOrder?.label ?? "No PO"} · {r.location.name} · {formatDate(r.receivedAt)}
                  {canViewCost && ` · ${formatCentavos(r.acceptedValue ?? 0)}`}
                </span>
              </div>
            )}
          />
        )}
      </RecordsResults>

      <GoodsReceiptSheet
        id={f.openId}
        orderId={f.get("po")}
        onClose={() => f.open(null, { po: null })}
        onOpen={(id) => f.open(id, { po: null })}
      />
    </div>
  );
}
