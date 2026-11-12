"use client";

import { HandCoins, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { PageHeader } from "@/components/shared/page-header";
import { RecordsList, type RecordColumn } from "@/components/shared/records/records-list";
import { RecordsEmpty, RecordsResults } from "@/components/shared/records/records-results";
import { useRequirePermission } from "@/features/auth/hooks/use-require-permission";
import { formatCentavos } from "@/features/products/lib/format";
import { pick } from "@/hooks/use-url-state";
import { useDocFilters } from "../hooks/use-doc-filters";
import { usePurchasingList } from "../hooks/use-purchasing";
import { PAYMENT_METHOD_LABELS, type PaymentMethod, type SupplierPayment } from "../types";
import { SupplierPaymentSheet } from "./supplier-payment-sheet";
import { ALL, Choice, formatDate, SupplierSelect } from "./purchasing-ui";

const METHODS = Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[];
const PERIODS = [
  { value: ALL, label: "Any time" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
  { value: "365", label: "Last 12 months" },
];

/**
 * Purchasing → Supplier Payments: money paid to suppliers, and which invoices
 * each payment covered. `?payment=new&supplier=…&invoice=…` starts one for an
 * invoice. Needs SUPPLIER_PAYMENTS.
 */
export function SupplierPaymentsView() {
  const { allowed } = useRequirePermission("SUPPLIER_PAYMENTS");
  const f = useDocFilters({ openKey: "payment", statuses: [] as string[], extra: ["method", "period", "voided"] });
  const method = pick(f.get("method"), [ALL, ...METHODS], ALL);
  const period = pick(
    f.get("period"),
    PERIODS.map((p) => p.value),
    ALL,
  );
  const includeVoided = f.get("voided") === "1";
  // Rounded to the day, so the query key doesn't change on every render.
  const from =
    period === ALL ? undefined : new Date(new Date().setHours(0, 0, 0, 0) - Number(period) * 86_400_000).toISOString();
  const list = usePurchasingList(
    "payments",
    {
      page: f.page,
      pageSize: f.pageSize,
      supplierId: f.api.supplierId,
      method: method === ALL ? undefined : (method as PaymentMethod),
      from,
      includeVoided: includeVoided || undefined,
    },
    allowed,
  );
  if (!allowed) return null;

  const columns: RecordColumn<SupplierPayment>[] = [
    { key: "date", header: "Paid", cell: (p) => formatDate(p.paidAt) },
    { key: "number", header: "Payment", cell: (p) => <span className="font-mono font-medium">{p.label}</span> },
    { key: "supplier", header: "Supplier", cell: (p) => <span className="truncate">{p.supplier.name}</span> },
    {
      key: "method",
      header: "Method",
      cell: (p) => (
        <span className="flex flex-col text-xs leading-tight">
          <span>{PAYMENT_METHOD_LABELS[p.method]}</span>
          {p.reference && <span className="truncate text-muted-foreground">{p.reference}</span>}
        </span>
      ),
    },
    {
      key: "invoices",
      header: "Invoices",
      cell: (p) => <span className="truncate text-xs">{p.allocations.map((a) => a.invoiceNo).join(", ")}</span>,
    },
    { key: "by", header: "Recorded by", cell: (p) => <span className="truncate text-xs">{p.createdBy.name}</span> },
    {
      key: "amount",
      header: "Amount",
      numeric: true,
      cell: (p) =>
        p.voided ? <span className="line-through">{formatCentavos(p.amount)}</span> : formatCentavos(p.amount),
    },
  ];
  const recordButton = (
    <Button onClick={() => f.open("new")}>
      <Plus data-icon="inline-start" /> Record payment
    </Button>
  );

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Supplier Payments"
        description="Money paid to suppliers, in full or in part, across their invoices."
        action={recordButton}
      />

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <SupplierSelect all value={f.supplierId} onChange={(v) => f.set({ supplier: v === ALL ? null : v })} />
        <Choice
          label="Method"
          value={method}
          onChange={(v) => f.set({ method: v === ALL ? null : v })}
          items={[
            { value: ALL, label: "Any method" },
            ...METHODS.map((m) => ({ value: m, label: PAYMENT_METHOD_LABELS[m] })),
          ]}
        />
        <Choice
          label="Period"
          value={period}
          onChange={(v) => f.set({ period: v === ALL ? null : v })}
          items={PERIODS}
        />
        <div className="flex items-center gap-2">
          <Switch
            id="show-voided"
            checked={includeVoided}
            onCheckedChange={(on) => f.set({ voided: on ? "1" : null })}
          />
          <Label htmlFor="show-voided">Show voided</Label>
        </div>
      </div>

      <RecordsResults
        query={list}
        noun="payments"
        filtered={f.filtered}
        search=""
        onClear={f.clear}
        {...f.pagination}
        empty={
          <RecordsEmpty
            icon={<HandCoins />}
            title="No payments yet"
            description="Record a payment when you pay a supplier, and choose the invoices it covers."
            action={recordButton}
          />
        }
      >
        {(rows) => (
          <RecordsList
            rows={rows}
            columns={columns}
            grid="lg:grid-cols-[7rem_7.5rem_minmax(0,1.5fr)_8rem_minmax(0,1fr)_7rem_8rem]"
            hrefFor={(id) => f.hrefWith({ payment: id })}
            openId={f.openId}
            label={(p) => `${p.label}, ${formatCentavos(p.amount)} to ${p.supplier.name}${p.voided ? ", voided" : ""}`}
            muted={(p) => p.voided}
            card={(p) => (
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium">{p.supplier.name}</span>
                  <span className={p.voided ? "line-through tabular-nums" : "font-medium tabular-nums"}>
                    {formatCentavos(p.amount)}
                  </span>
                </div>
                <span className="truncate text-xs text-muted-foreground">
                  {p.label} · {formatDate(p.paidAt)} · {PAYMENT_METHOD_LABELS[p.method]}
                  {p.voided && " · voided"}
                </span>
              </div>
            )}
          />
        )}
      </RecordsResults>

      <SupplierPaymentSheet
        id={f.openId}
        supplierId={f.supplierId === ALL ? null : f.supplierId}
        invoiceId={f.get("invoice")}
        onClose={() => f.open(null, { invoice: null })}
        onOpen={(id) => f.open(id, { invoice: null })}
      />
    </div>
  );
}
