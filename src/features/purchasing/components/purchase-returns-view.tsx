"use client";

import { Plus, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { RecordsList, type RecordColumn } from "@/components/shared/records/records-list";
import { RecordsEmpty, RecordsResults } from "@/components/shared/records/records-results";
import { useRequirePermission } from "@/features/auth/hooks/use-require-permission";
import { formatCentavos } from "@/features/products/lib/format";
import { useDocFilters } from "../hooks/use-doc-filters";
import { usePurchasingAccess, usePurchasingList } from "../hooks/use-purchasing";
import { RETURN_STATUS_LABELS, SETTLEMENT_LABELS, type PurchaseReturn, type ReturnStatus } from "../types";
import { PurchaseReturnSheet } from "./purchase-return-sheet";
import { ALL, Choice, formatDate, ReturnStatusBadge, SupplierSelect } from "./purchasing-ui";

const STATUSES = Object.keys(RETURN_STATUS_LABELS) as ReturnStatus[];

/**
 * Purchasing → Purchase Returns: goods sent back to suppliers, from draft to
 * settled. `?return=new&receipt=…` starts one from a delivery's turned-away
 * goods. Needs PURCHASING_MANAGE.
 */
export function PurchaseReturnsView() {
  const { allowed } = useRequirePermission("PURCHASING_MANAGE");
  const { canViewCost } = usePurchasingAccess();
  const f = useDocFilters({ openKey: "return", statuses: STATUSES });
  const list = usePurchasingList(
    "returns",
    { page: f.page, pageSize: f.pageSize, status: f.api.status, supplierId: f.api.supplierId },
    allowed,
  );
  if (!allowed) return null;

  const columns: RecordColumn<PurchaseReturn>[] = [
    { key: "number", header: "Return", cell: (r) => <span className="font-mono font-medium">{r.label}</span> },
    { key: "supplier", header: "Supplier", cell: (r) => <span className="truncate">{r.supplier.name}</span> },
    { key: "status", header: "Status", cell: (r) => <ReturnStatusBadge status={r.status} /> },
    {
      key: "settlement",
      header: "Settled by",
      cell: (r) => (r.settlement ? SETTLEMENT_LABELS[r.settlement] : <span className="text-muted-foreground">—</span>),
    },
    { key: "date", header: "Created", cell: (r) => formatDate(r.createdAt) },
    ...(canViewCost
      ? [{ key: "value", header: "Value", numeric: true, cell: (r: PurchaseReturn) => formatCentavos(r.value ?? 0) }]
      : []),
  ];
  const statusItems = [
    { value: ALL, label: "All statuses" },
    ...STATUSES.map((s) => ({ value: s, label: RETURN_STATUS_LABELS[s] })),
  ];
  const newButton = (
    <Button onClick={() => f.open("new")}>
      <Plus data-icon="inline-start" /> New return
    </Button>
  );

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Purchase Returns"
        description="Send back defective or wrong goods, and follow them until the supplier settles."
        action={newButton}
      />

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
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
        noun="returns"
        filtered={f.filtered}
        search=""
        onClear={f.clear}
        {...f.pagination}
        empty={
          <RecordsEmpty
            icon={<Undo2 />}
            title="No returns yet"
            description="Return goods from a delivery (damaged or rejected at the door) or from your shelves."
            action={newButton}
          />
        }
      >
        {(rows) => (
          <RecordsList
            rows={rows}
            columns={columns}
            grid={
              canViewCost
                ? "lg:grid-cols-[7rem_minmax(0,2fr)_7rem_7rem_7rem_7rem]"
                : "lg:grid-cols-[7rem_minmax(0,2fr)_7rem_7rem_7rem]"
            }
            hrefFor={(id) => f.hrefWith({ return: id, receipt: null })}
            openId={f.openId}
            label={(r) => `${r.label}, ${r.supplier.name}, ${RETURN_STATUS_LABELS[r.status]}`}
            muted={(r) => r.status === "CANCELLED"}
            card={(r) => (
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-medium">{r.label}</span>
                  <ReturnStatusBadge status={r.status} />
                </div>
                <span className="truncate text-sm">{r.supplier.name}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {r.items.length} {r.items.length === 1 ? "item" : "items"} · {formatDate(r.createdAt)}
                  {r.settlement && ` · ${SETTLEMENT_LABELS[r.settlement]}`}
                  {canViewCost && ` · ${formatCentavos(r.value ?? 0)}`}
                </span>
              </div>
            )}
          />
        )}
      </RecordsResults>

      <PurchaseReturnSheet
        id={f.openId}
        receiptId={f.get("receipt")}
        onClose={() => f.open(null, { receipt: null })}
        onOpen={(id) => f.open(id, { receipt: null })}
      />
    </div>
  );
}
