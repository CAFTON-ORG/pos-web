"use client";

import { FileText, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { PageHeader } from "@/components/shared/page-header";
import { RecordsList, type RecordColumn } from "@/components/shared/records/records-list";
import { RecordsEmpty, RecordsResults } from "@/components/shared/records/records-results";
import { useRequirePermission } from "@/features/auth/hooks/use-require-permission";
import { formatCentavos } from "@/features/products/lib/format";
import { pick } from "@/hooks/use-url-state";
import { cn } from "@/lib/utils";
import { useDocFilters } from "../hooks/use-doc-filters";
import { usePurchasingList } from "../hooks/use-purchasing";
import { INVOICE_STATUS_LABELS, type InvoiceStatus, type SupplierInvoice } from "../types";
import { SupplierInvoiceSheet } from "./supplier-invoice-sheet";
import { ALL, Choice, DocSearch, formatDate, InvoiceStatusBadge, SupplierSelect } from "./purchasing-ui";

const STATUSES = Object.keys(INVOICE_STATUS_LABELS) as InvoiceStatus[];
const DUE = ["all", "overdue", "week"] as const;

/** A week from now, the end of "due this week". */
const inAWeek = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return new Date(d.getTime() + 8 * 86_400_000).toISOString();
};

/**
 * Purchasing → Supplier Invoices: what suppliers billed, what doesn't match
 * the orders and receipts, and what's due. Overdue invoices stand out.
 * Needs SUPPLIER_PAYMENTS.
 */
export function SupplierInvoicesView() {
  const { allowed } = useRequirePermission("SUPPLIER_PAYMENTS");
  const f = useDocFilters({ openKey: "invoice", statuses: STATUSES, extra: ["due"] });
  const due = pick(f.get("due"), DUE, "all");
  const list = usePurchasingList(
    "invoices",
    {
      ...f.api,
      search: f.search.value || undefined,
      overdue: due === "overdue" || undefined,
      dueBefore: due === "week" ? inAWeek() : undefined,
    },
    allowed,
  );
  if (!allowed) return null;

  const columns: RecordColumn<SupplierInvoice>[] = [
    { key: "no", header: "Invoice", cell: (i) => <span className="truncate font-medium">{i.invoiceNo}</span> },
    { key: "supplier", header: "Supplier", cell: (i) => <span className="truncate">{i.supplier.name}</span> },
    { key: "date", header: "Dated", cell: (i) => formatDate(i.invoiceDate) },
    {
      key: "due",
      header: "Due",
      cell: (i) => (
        <span className={cn(i.overdueDays > 0 && "font-medium text-destructive")}>
          {formatDate(i.dueDate)}
          {i.overdueDays > 0 && <span className="block text-xs">{i.overdueDays} d late</span>}
        </span>
      ),
    },
    { key: "total", header: "Total", numeric: true, cell: (i) => formatCentavos(i.total) },
    { key: "balance", header: "Balance", numeric: true, cell: (i) => formatCentavos(i.balance) },
    {
      key: "status",
      header: "Status",
      cell: (i) => (
        <span className="flex flex-wrap items-center gap-1">
          <InvoiceStatusBadge status={i.status} overdue={i.overdueDays > 0} />
          {i.mismatches > 0 && <span className="text-xs text-destructive">{i.mismatches} to check</span>}
        </span>
      ),
    },
  ];
  const statusItems = [
    { value: ALL, label: "All statuses" },
    ...STATUSES.map((s) => ({ value: s, label: INVOICE_STATUS_LABELS[s] })),
  ];
  const recordButton = (
    <Button onClick={() => f.open("new")}>
      <Plus data-icon="inline-start" /> Record invoice
    </Button>
  );

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Supplier Invoices"
        description="What suppliers billed, checked against orders and deliveries, and what's due."
        action={recordButton}
      />

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <ToggleGroup
          variant="outline"
          value={[due]}
          onValueChange={(next) => next[0] && f.set({ due: next[0] === "all" ? null : next[0] })}
          aria-label="Due"
        >
          <ToggleGroupItem value="all">All</ToggleGroupItem>
          <ToggleGroupItem value="overdue">Overdue</ToggleGroupItem>
          <ToggleGroupItem value="week">Due this week</ToggleGroupItem>
        </ToggleGroup>
        <DocSearch search={f.search} placeholder="Invoice number" />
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
        noun="invoices"
        filtered={f.filtered}
        search={f.search.value}
        onClear={f.clear}
        {...f.pagination}
        empty={
          <RecordsEmpty
            icon={<FileText />}
            title="No supplier invoices yet"
            description="Record an invoice when a supplier bills you, and link it to the order or delivery it's for."
            action={recordButton}
          />
        }
      >
        {(rows) => (
          <RecordsList
            rows={rows}
            columns={columns}
            grid="lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_7rem_7rem_7rem_7rem_9rem]"
            hrefFor={(id) => f.hrefWith({ invoice: id })}
            openId={f.openId}
            label={(i) =>
              `Invoice ${i.invoiceNo} from ${i.supplier.name}, ${formatCentavos(i.balance)} left, ${i.overdueDays > 0 ? "overdue" : INVOICE_STATUS_LABELS[i.status]}`
            }
            muted={(i) => i.status === "VOID"}
            card={(i) => (
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium">{i.invoiceNo}</span>
                  <InvoiceStatusBadge status={i.status} overdue={i.overdueDays > 0} />
                </div>
                <span className="truncate text-sm">{i.supplier.name}</span>
                <span className={cn("truncate text-xs text-muted-foreground", i.overdueDays > 0 && "text-destructive")}>
                  Due {formatDate(i.dueDate)} · {formatCentavos(i.balance)} of {formatCentavos(i.total)} left
                  {i.mismatches > 0 && ` · ${i.mismatches} to check`}
                </span>
              </div>
            )}
          />
        )}
      </RecordsResults>

      <SupplierInvoiceSheet
        id={f.openId}
        onClose={() => f.open(null)}
        onOpen={f.open}
        defaultSupplierId={f.supplierId === ALL ? undefined : f.supplierId}
      />
    </div>
  );
}
