"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Ban, HandCoins, ListOrdered } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { DetailList, RecordSheet } from "@/components/shared/records/record-sheet";
import { ROUTES } from "@/constants/routes";
import { centavosToPesos, formatCentavos, pesosToCentavos } from "@/features/products/lib/format";
import { ApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { usePurchasingAction, usePurchasingDoc, usePurchasingList } from "../hooks/use-purchasing";
import { purchasingService } from "../services/purchasing.service";
import {
  PAYMENT_METHOD_LABELS,
  type PaymentMethod,
  type SupplierInvoice,
  type SupplierPayment,
  type SupplierPaymentInput,
} from "../types";
import {
  Choice,
  errorText,
  formatDate,
  InvoiceStatusBadge,
  PesoInput,
  pesosProblem,
  SupplierSelect,
  Timeline,
  todayInput,
} from "./purchasing-ui";

const METHODS = Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[];

/**
 * One supplier payment, from `?payment=` (or `?payment=new`, with the supplier
 * and the invoice to pay pre-filled from the URL). Payments can't be edited:
 * a wrong one is voided, which gives its invoices their balance back.
 */
export function SupplierPaymentSheet({
  id,
  supplierId,
  invoiceId,
  onClose,
  onOpen,
}: {
  id: string | null;
  supplierId: string | null;
  invoiceId: string | null;
  onClose: () => void;
  onOpen: (id: string) => void;
}) {
  const adding = id === "new";
  const { data: payment, error, isLoading } = usePurchasingDoc("payments", adding ? null : id);
  const [dirty, setDirty] = useState(false);
  const missing = !!id && !adding && error instanceof ApiError && error.status === 404;

  useEffect(() => {
    if (!missing) return;
    toast.error("That payment doesn't exist.");
    onClose();
  }, [missing, onClose]);

  const close = () => {
    setDirty(false);
    onClose();
  };

  return (
    <RecordSheet
      wide
      open={!!id && !missing}
      onClose={close}
      dirty={adding && dirty}
      title={adding ? "Record a payment" : (payment?.label ?? "Payment")}
      description={
        payment && !adding ? (
          <span>
            {payment.supplier.name} · {formatCentavos(payment.amount)}
            {payment.voided && " · voided"}
          </span>
        ) : (
          "Choose the invoices it pays. Every peso has to go to an invoice."
        )
      }
    >
      {adding ? (
        <PaymentForm
          key={`${supplierId ?? ""}-${invoiceId ?? ""}`}
          initialSupplierId={supplierId}
          invoiceId={invoiceId}
          onDirty={setDirty}
          onDone={(saved) => {
            setDirty(false);
            onOpen(saved.id);
          }}
          onCancel={close}
        />
      ) : payment ? (
        <PaymentDetail payment={payment} />
      ) : isLoading ? (
        <div className="flex flex-col gap-3" aria-busy aria-label="Loading payment">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-24 w-full rounded-2xl" />
        </div>
      ) : null}
    </RecordSheet>
  );
}

function PaymentForm({
  initialSupplierId,
  invoiceId,
  onDirty,
  onDone,
  onCancel,
}: {
  initialSupplierId: string | null;
  invoiceId: string | null;
  onDirty: (dirty: boolean) => void;
  onDone: (saved: SupplierPayment) => void;
  onCancel: () => void;
}) {
  const create = usePurchasingAction((t, input: SupplierPaymentInput) => purchasingService.payments.create(t, input));
  const [supplierId, setSupplierId] = useState(initialSupplierId ?? "");
  const [method, setMethod] = useState<PaymentMethod>("BANK_TRANSFER");
  const [reference, setReference] = useState("");
  const [paidOn, setPaidOn] = useState(todayInput());
  const [notes, setNotes] = useState("");
  const [toPay, setToPay] = useState("");
  /** Pesos typed per invoice id. */
  const [allocations, setAllocations] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  // Open invoices, soonest due first. One supplier rarely has more than a page of them.
  const invoices = usePurchasingList("invoices", { supplierId, open: true, pageSize: 100 }, !!supplierId);
  const open = (invoices.data?.items ?? []).filter((i) => i.balance > 0);

  // Arriving from an invoice: pay its balance in full, once the list has it.
  const [prefilled, setPrefilled] = useState(false);
  if (!prefilled && invoiceId && open.some((i) => i.id === invoiceId)) {
    setPrefilled(true);
    setAllocations({ [invoiceId]: centavosToPesos(open.find((i) => i.id === invoiceId)!.balance) });
  }

  const rows = open.map((inv) => {
    const typed = allocations[inv.id] ?? "";
    const cents = pesosToCentavos(typed) ?? 0;
    const problem =
      pesosProblem(typed) ?? (cents > inv.balance ? `Only ${formatCentavos(inv.balance)} is owed.` : null);
    return { inv, typed, cents, problem };
  });
  const total = rows.reduce((sum, r) => sum + (r.problem ? 0 : r.cents), 0);
  const header =
    (!supplierId ? "Choose the supplier you paid." : null) ??
    (total <= 0 ? "Enter what goes to each invoice." : null) ??
    (!paidOn ? "Enter when it was paid." : null);
  const invalid = !!header || rows.some((r) => r.problem);

  /** Spreads an amount over the invoices, the one due soonest first. */
  function oldestFirst() {
    let left = pesosToCentavos(toPay) ?? 0;
    const next: Record<string, string> = {};
    for (const inv of [...open].sort((a, b) => a.dueDate.localeCompare(b.dueDate))) {
      const take = Math.min(left, inv.balance);
      if (take > 0) next[inv.id] = centavosToPesos(take);
      left -= take;
    }
    setAllocations(next);
    onDirty(true);
    if (left > 0) toast.info(`${formatCentavos(left)} is more than they're owed. It wasn't allocated.`);
  }

  function save() {
    setSubmitted(true);
    if (invalid) return;
    const chosen = rows.filter((r) => r.cents > 0);
    create.mutate(
      {
        supplierId,
        paidAt: new Date(`${paidOn}T12:00:00`).toISOString(),
        method,
        reference: reference.trim() || null,
        amount: total,
        notes: notes.trim() || null,
        allocations: chosen.map((r) => ({ invoiceId: r.inv.id, amount: r.cents })),
      },
      {
        onSuccess: (p) => {
          toast.success(`${p.label}: ${formatCentavos(p.amount)} paid to ${p.supplier.name}.`);
          onDone(p);
        },
        onError: (e) => toast.error(errorText(e)),
      },
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>Supplier</FieldLabel>
          <SupplierSelect
            value={supplierId}
            onChange={(v) => {
              setSupplierId(v);
              setAllocations({});
              onDirty(true);
            }}
            className="w-full"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="pay-date">Paid on</FieldLabel>
          <Input id="pay-date" type="date" value={paidOn} onChange={(e) => setPaidOn(e.target.value)} />
        </Field>
        <Field>
          <FieldLabel>Method</FieldLabel>
          <Choice
            label="Method"
            value={method}
            onChange={(v) => setMethod(v as PaymentMethod)}
            items={METHODS.map((m) => ({ value: m, label: PAYMENT_METHOD_LABELS[m] }))}
            className="w-full"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="pay-ref">Reference</FieldLabel>
          <Input
            id="pay-ref"
            maxLength={60}
            placeholder="Check no., transfer ref…"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
          />
        </Field>
      </div>

      {supplierId && (
        <section className="flex flex-col gap-2">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <span className="text-sm font-medium">Open invoices</span>
            {open.length > 1 && (
              <div className="flex items-center gap-2">
                <PesoInput
                  value={toPay}
                  onChange={setToPay}
                  label="Amount to spread over the invoices"
                  placeholder="Amount"
                />
                <Button
                  variant="outline"
                  onClick={oldestFirst}
                  disabled={!pesosToCentavos(toPay) || !!pesosProblem(toPay)}
                >
                  <ListOrdered data-icon="inline-start" /> Oldest first
                </Button>
              </div>
            )}
          </div>
          {invoices.isLoading ? (
            <Skeleton className="h-24 w-full rounded-2xl" />
          ) : open.length === 0 ? (
            <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
              Nothing is owed to this supplier. Record their invoice first.
            </p>
          ) : (
            <ul className="flex flex-col divide-y rounded-2xl border">
              {rows.map(({ inv, typed, problem }) => (
                <InvoiceRow
                  key={inv.id}
                  inv={inv}
                  typed={typed}
                  problem={problem}
                  onChange={(v) => {
                    setAllocations((prev) => ({ ...prev, [inv.id]: v }));
                    onDirty(true);
                  }}
                />
              ))}
            </ul>
          )}
        </section>
      )}

      <Field>
        <FieldLabel htmlFor="pay-notes">Notes</FieldLabel>
        <Textarea id="pay-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>

      {submitted && header && <FieldError>{header}</FieldError>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm">
          Paying <span className="font-semibold tabular-nums">{formatCentavos(total)}</span>
        </span>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button onClick={save} disabled={create.isPending}>
            {create.isPending ? <Spinner data-icon="inline-start" /> : <HandCoins data-icon="inline-start" />}
            Record payment
          </Button>
        </div>
      </div>
    </div>
  );
}

function InvoiceRow({
  inv,
  typed,
  problem,
  onChange,
}: {
  inv: SupplierInvoice;
  typed: string;
  problem: string | null;
  onChange: (value: string) => void;
}) {
  return (
    <li className="flex flex-wrap items-center gap-3 px-3 py-2">
      <div className="flex min-w-40 flex-1 flex-col">
        <span className="flex items-center gap-2 text-sm font-medium">
          {inv.invoiceNo} <InvoiceStatusBadge status={inv.status} overdue={inv.overdueDays > 0} />
        </span>
        <span className={cn("text-xs text-muted-foreground", inv.overdueDays > 0 && "text-destructive")}>
          Due {formatDate(inv.dueDate)} · {formatCentavos(inv.balance)} of {formatCentavos(inv.total)} owed
        </span>
        {problem && <span className="text-xs text-destructive">{problem}</span>}
      </div>
      <Button variant="ghost" size="sm" onClick={() => onChange(centavosToPesos(inv.balance))}>
        Pay all
      </Button>
      <PesoInput value={typed} onChange={onChange} label={`Amount for invoice ${inv.invoiceNo}`} invalid={!!problem} />
    </li>
  );
}

function PaymentDetail({ payment }: { payment: SupplierPayment }) {
  const voidIt = usePurchasingAction((t, reason: string) => purchasingService.payments.void(t, payment.id, reason));
  const [voiding, setVoiding] = useState(false);
  const [reason, setReason] = useState("");

  return (
    <div className="flex flex-col gap-5">
      <DetailList
        items={[
          { label: "Supplier", value: payment.supplier.name },
          { label: "Amount", value: <span className="font-semibold">{formatCentavos(payment.amount)}</span> },
          { label: "Paid on", value: formatDate(payment.paidAt) },
          { label: "Method", value: PAYMENT_METHOD_LABELS[payment.method] },
          { label: "Reference", value: payment.reference },
          ...(payment.notes ? [{ label: "Notes", value: payment.notes, wide: true }] : []),
          ...(payment.voidReason ? [{ label: "Voided because", value: payment.voidReason, wide: true }] : []),
        ]}
      />

      <section className="flex flex-col gap-2">
        <span className="text-sm font-medium">Invoices paid</span>
        <ul className="flex flex-col divide-y rounded-2xl border">
          {payment.allocations.map((a) => (
            <li key={a.invoiceId} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
              <Link
                href={`${ROUTES.supplierInvoices}?invoice=${a.invoiceId}`}
                className="underline-offset-4 hover:underline"
              >
                {a.invoiceNo}
              </Link>
              <span className={cn("tabular-nums", payment.voided && "line-through")}>{formatCentavos(a.amount)}</span>
            </li>
          ))}
        </ul>
      </section>

      <Timeline
        steps={[
          { label: "Recorded", by: payment.createdBy, at: payment.createdAt },
          { label: "Voided", by: payment.voidedBy, at: payment.voidedAt },
        ]}
      />

      {!payment.voided && (
        <div className="flex justify-end">
          <Button variant="outline" onClick={() => setVoiding(true)}>
            <Ban data-icon="inline-start" /> Void payment
          </Button>
        </div>
      )}

      <AlertDialog open={voiding} onOpenChange={setVoiding}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Void {payment.label}?</AlertDialogTitle>
            <AlertDialogDescription>
              The{" "}
              {payment.allocations.length === 1
                ? "invoice it paid gets"
                : `${payment.allocations.length} invoices it paid get`}{" "}
              that balance back. The payment stays on record, marked void.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Textarea
            aria-label="Why it's void"
            placeholder="Why: bounced check, recorded twice…"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <AlertDialogFooter>
            <AlertDialogCancel>Back</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={!reason.trim() || voidIt.isPending}
              onClick={() =>
                voidIt.mutate(reason.trim(), {
                  onSuccess: (p) => {
                    setVoiding(false);
                    toast.success(`${p.label} voided.`);
                  },
                  onError: (e) => toast.error(errorText(e)),
                })
              }
            >
              {voidIt.isPending && <Spinner data-icon="inline-start" />}
              Void payment
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
