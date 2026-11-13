"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Ban, HandCoins, Pencil, Plus, Trash2 } from "lucide-react";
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
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { DetailList, RecordSheet } from "@/components/shared/records/record-sheet";
import { ROUTES } from "@/constants/routes";
import { centavosToPesos, formatCentavos, pesosToCentavos } from "@/features/products/lib/format";
import { quantityError, stockValue, toMilli } from "@/features/products/lib/quantity";
import { termsLabel } from "@/features/suppliers/types";
import { useStoreSettings } from "@/features/products/hooks/use-store-settings";
import { ApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { usePurchasingAction, usePurchasingDoc, usePurchasingList, useSupplierOptions } from "../hooks/use-purchasing";
import { purchasingService } from "../services/purchasing.service";
import { PAYMENT_METHOD_LABELS, type MatchStatus, type SupplierInvoice, type SupplierInvoiceInput } from "../types";
import {
  Choice,
  errorText,
  formatDate,
  InvoiceStatusBadge,
  MatchBadge,
  PesoInput,
  pesosProblem,
  QuantityInput,
  SheetSection,
  SupplierSelect,
  Timeline,
  toDateInput,
  todayInput,
} from "./purchasing-ui";

type Unit = { id: string; name: string; symbol: string; precision: number };
/** A line with no item behind it (a delivery fee) may still have three decimals. */
const ANY_UNIT: Unit = { id: "", name: "Quantity", symbol: "", precision: 3 };

type Line = {
  key: string;
  purchaseOrderItemId?: string | null;
  goodsReceiptItemId?: string | null;
  variantId?: string | null;
  description: string;
  unit: Unit;
  quantity: string;
  cost: string;
  /** From the order or receipt it bills for: what should be billed, for the match preview. */
  expectedQty?: string;
  expectedCost?: number | null;
  source?: string;
};

/** What pos-api will flag the line as: the quantity against what was accepted, then the price. */
function previewMatch(line: Line): MatchStatus | null {
  if (line.expectedQty === undefined || quantityError(line.quantity, line.unit)) return null;
  if (toMilli(line.quantity) !== toMilli(line.expectedQty)) return "QTY_MISMATCH";
  const cost = pesosToCentavos(line.cost);
  if (line.expectedCost != null && cost !== null && cost !== line.expectedCost) return "PRICE_MISMATCH";
  return "MATCHED";
}

const lineProblem = (l: Line) =>
  (!l.description.trim() ? "Describe it." : null) ??
  quantityError(l.quantity, l.unit, { allowZero: false }) ??
  (!l.cost.trim() ? "Enter the price billed." : pesosProblem(l.cost));

/**
 * One supplier invoice, from `?invoice=` (or `?invoice=new`). Recording one
 * pulls lines from the supplier's orders and receipts; any that don't match
 * what was ordered and accepted are flagged, never refused.
 */
export function SupplierInvoiceSheet({
  id,
  onClose,
  onOpen,
  defaultSupplierId,
}: {
  id: string | null;
  onClose: () => void;
  onOpen: (id: string) => void;
  defaultSupplierId?: string;
}) {
  const adding = id === "new";
  const { data: invoice, error, isLoading } = usePurchasingDoc("invoices", adding ? null : id);
  const [editing, setEditing] = useState(false);
  const [dirty, setDirty] = useState(false);
  const missing = !!id && !adding && error instanceof ApiError && error.status === 404;

  useEffect(() => {
    if (!missing) return;
    toast.error("That invoice doesn't exist.");
    onClose();
  }, [missing, onClose]);

  const close = () => {
    setEditing(false);
    setDirty(false);
    onClose();
  };
  const showForm = adding || (editing && !!invoice);

  return (
    <RecordSheet
      wide
      open={!!id && !missing}
      onClose={close}
      dirty={showForm && dirty}
      title={adding ? "Record a supplier invoice" : invoice ? `Invoice ${invoice.invoiceNo}` : "Invoice"}
      description={
        invoice && !adding ? (
          <span className="flex flex-wrap items-center gap-2">
            {invoice.supplier.name}
            <InvoiceStatusBadge status={invoice.status} overdue={invoice.overdueDays > 0} />
          </span>
        ) : (
          "Link it to the order or delivery it bills for, to catch what doesn't match."
        )
      }
    >
      {showForm ? (
        <InvoiceForm
          key={invoice?.id ?? "new"}
          invoice={adding ? null : invoice!}
          defaultSupplierId={defaultSupplierId}
          onDirty={setDirty}
          onDone={(saved) => {
            setEditing(false);
            setDirty(false);
            if (adding) onOpen(saved.id);
          }}
          onCancel={() => (adding ? close() : (setEditing(false), setDirty(false)))}
        />
      ) : invoice ? (
        <InvoiceDetail invoice={invoice} onEdit={() => setEditing(true)} />
      ) : isLoading ? (
        <div className="flex flex-col gap-3" aria-busy aria-label="Loading invoice">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-32 w-full rounded-2xl" />
        </div>
      ) : null}
    </RecordSheet>
  );
}

function InvoiceForm({
  invoice,
  defaultSupplierId,
  onDirty,
  onDone,
  onCancel,
}: {
  invoice: SupplierInvoice | null;
  defaultSupplierId?: string;
  onDirty: (dirty: boolean) => void;
  onDone: (saved: SupplierInvoice) => void;
  onCancel: () => void;
}) {
  const create = usePurchasingAction((t, input: SupplierInvoiceInput) => purchasingService.invoices.create(t, input));
  const update = usePurchasingAction((t, v: { id: string; input: Partial<SupplierInvoiceInput> }) =>
    purchasingService.invoices.update(t, v.id, v.input),
  );
  const { suppliers } = useSupplierOptions();
  const [supplierId, setSupplierId] = useState(invoice?.supplier.id ?? defaultSupplierId ?? "");
  const [invoiceNo, setInvoiceNo] = useState(invoice?.invoiceNo ?? "");
  const [invoiceDate, setInvoiceDate] = useState(toDateInput(invoice?.invoiceDate) || todayInput());
  const [dueDate, setDueDate] = useState(toDateInput(invoice?.dueDate));
  const [vat, setVat] = useState(centavosToPesos(invoice?.vat ?? 0));
  const [amount, setAmount] = useState(invoice && invoice.items.length === 0 ? centavosToPesos(invoice.subtotal) : "");
  const [notes, setNotes] = useState(invoice?.notes ?? "");
  const [lines, setLines] = useState<Line[]>(
    invoice?.items.map((i) => ({
      key: i.id,
      purchaseOrderItemId: i.purchaseOrderItemId,
      goodsReceiptItemId: i.goodsReceiptItemId,
      variantId: i.variantId,
      description: i.description,
      unit: i.unit ? { id: "", name: i.unit, symbol: i.unit, precision: decimals(i.quantity) } : ANY_UNIT,
      quantity: i.quantity,
      cost: centavosToPesos(i.unitCost),
      source: i.receipt?.label ?? i.order?.label,
    })) ?? [],
  );
  const [pickedOrder, setPickedOrder] = useState("");
  const [pickedReceipt, setPickedReceipt] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const supplier = suppliers.find((s) => s.id === supplierId);
  const { data: settings } = useStoreSettings();
  const storeTerms = settings?.preferences.defaultPaymentTermsDays ?? null;
  const orders = usePurchasingList("orders", { supplierId, pageSize: 50 }, !!supplierId);
  const receipts = usePurchasingList("receipts", { supplierId, status: "CONFIRMED", pageSize: 50 }, !!supplierId);
  const { data: order } = usePurchasingDoc("orders", pickedOrder || null);
  const { data: receipt } = usePurchasingDoc("receipts", pickedReceipt || null);

  const change = () => onDirty(true);
  const setLine = (key: string, patch: Partial<Line>) => {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));
    change();
  };
  const addLines = (next: Line[]) => {
    const fresh = next.filter(
      (n) =>
        !lines.some(
          (l) =>
            (n.goodsReceiptItemId && l.goodsReceiptItemId === n.goodsReceiptItemId) ||
            (!n.goodsReceiptItemId && n.purchaseOrderItemId && l.purchaseOrderItemId === n.purchaseOrderItemId),
        ),
    );
    if (fresh.length === 0) return toast.info("Those lines are already on the invoice.");
    setLines((prev) => [...prev, ...fresh]);
    change();
  };

  const problems = lines.map(lineProblem);
  const subtotal =
    lines.length > 0
      ? lines.reduce((sum, l, i) => (problems[i] ? sum : sum + stockValue(l.quantity, pesosToCentavos(l.cost) ?? 0)), 0)
      : (pesosToCentavos(amount) ?? 0);
  const vatCentavos = pesosToCentavos(vat) ?? 0;
  const header =
    (!supplierId ? "Choose the supplier." : null) ??
    (!invoiceNo.trim() ? "Enter the invoice number." : null) ??
    (!invoiceDate ? "Enter the invoice date." : null) ??
    (dueDate && dueDate < invoiceDate ? "The due date can't be before the invoice date." : null) ??
    (pesosProblem(vat) ? "VAT: like 120.00" : null) ??
    (lines.length === 0 && (!amount.trim() || pesosProblem(amount))
      ? "Add lines, or enter the amount before VAT."
      : null);
  const pending = create.isPending || update.isPending;

  function save() {
    setSubmitted(true);
    if (header || problems.some(Boolean)) return;
    const payload: SupplierInvoiceInput = {
      supplierId,
      invoiceNo: invoiceNo.trim(),
      invoiceDate,
      dueDate: dueDate || null,
      vat: vatCentavos,
      subtotal: lines.length === 0 ? pesosToCentavos(amount) : null,
      notes: notes.trim() || null,
      lines: lines.map((l) => ({
        purchaseOrderItemId: l.purchaseOrderItemId ?? null,
        goodsReceiptItemId: l.goodsReceiptItemId ?? null,
        variantId: l.variantId ?? null,
        description: l.description.trim(),
        quantity: l.quantity.trim(),
        unitCost: pesosToCentavos(l.cost)!,
      })),
    };
    const done = {
      onSuccess: (saved: SupplierInvoice) => {
        toast.success(
          saved.mismatches > 0
            ? `Invoice ${saved.invoiceNo} saved. ${saved.mismatches} ${saved.mismatches === 1 ? "line doesn't" : "lines don't"} match.`
            : `Invoice ${saved.invoiceNo} saved.`,
        );
        onDone(saved);
      },
      onError: (e: unknown) => toast.error(errorText(e)),
    };
    // An invoice's supplier is fixed once it's recorded.
    if (invoice) update.mutate({ id: invoice.id, input: { ...payload, supplierId: undefined } }, done);
    else create.mutate(payload, done);
  }

  const usableOrders = (orders.data?.items ?? []).filter((o) => o.status !== "DRAFT" && o.status !== "CANCELLED");

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>Supplier</FieldLabel>
          <SupplierSelect
            value={supplierId}
            onChange={(v) => {
              setSupplierId(v);
              setPickedOrder("");
              setPickedReceipt("");
              change();
            }}
            className="w-full"
            disabled={!!invoice}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="inv-no">Invoice number</FieldLabel>
          <Input
            id="inv-no"
            maxLength={40}
            placeholder="As printed: SI-0012"
            value={invoiceNo}
            onChange={(e) => {
              setInvoiceNo(e.target.value);
              change();
            }}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="inv-date">Invoice date</FieldLabel>
          <Input
            id="inv-date"
            type="date"
            value={invoiceDate}
            onChange={(e) => {
              setInvoiceDate(e.target.value);
              change();
            }}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="inv-due">Due</FieldLabel>
          <Input
            id="inv-due"
            type="date"
            value={dueDate}
            onChange={(e) => {
              setDueDate(e.target.value);
              change();
            }}
          />
          {!dueDate && (
            <FieldDescription>
              {supplier?.paymentTermsDays != null
                ? `Left blank: ${termsLabel(supplier.paymentTermsDays)} from the invoice date.`
                : storeTerms != null
                  ? `Left blank: ${termsLabel(storeTerms)} from the invoice date (the store's default terms).`
                  : "Left blank: the invoice date."}
            </FieldDescription>
          )}
        </Field>
      </div>

      {supplierId && (
        <div className="flex flex-col gap-2 rounded-2xl border border-dashed p-3">
          <span className="text-sm font-medium">Bring in lines</span>
          <div className="flex flex-wrap items-center gap-2">
            <Choice
              label="From a purchase order"
              value={pickedOrder}
              onChange={setPickedOrder}
              placeholder={usableOrders.length ? "From an order" : "No orders yet"}
              items={usableOrders.map((o) => ({
                value: o.id,
                label: `${o.label} · ${formatDate(o.orderedAt ?? o.orderDate)}`,
              }))}
              className="w-56"
              disabled={usableOrders.length === 0}
            />
            <Button
              variant="outline"
              disabled={!order || order.id !== pickedOrder}
              onClick={() =>
                order &&
                addLines(
                  order.items.map((i) => ({
                    key: `po-${i.id}`,
                    purchaseOrderItemId: i.id,
                    variantId: i.variantId,
                    description: i.label,
                    unit: { id: "", name: i.unit, symbol: i.unit, precision: i.unitPrecision },
                    quantity: toMilli(i.quantityReceived) > 0 ? i.quantityReceived : i.quantityOrdered,
                    cost: centavosToPesos(i.unitCost),
                    expectedQty: i.quantityReceived,
                    expectedCost: i.unitCost ?? null,
                    source: order.label,
                  })),
                )
              }
            >
              <Plus data-icon="inline-start" /> Add its lines
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Choice
              label="From a goods receipt"
              value={pickedReceipt}
              onChange={setPickedReceipt}
              placeholder={receipts.data?.items.length ? "From a delivery" : "No deliveries yet"}
              items={(receipts.data?.items ?? []).map((r) => ({
                value: r.id,
                label: `${r.label} · ${formatDate(r.receivedAt)}`,
              }))}
              className="w-56"
              disabled={!receipts.data?.items.length}
            />
            <Button
              variant="outline"
              disabled={!receipt || receipt.id !== pickedReceipt}
              onClick={() =>
                receipt &&
                addLines(
                  receipt.items
                    .filter((i) => toMilli(i.quantityAccepted) > 0)
                    .map((i) => ({
                      key: `grn-${i.id}`,
                      goodsReceiptItemId: i.id,
                      purchaseOrderItemId: i.purchaseOrderItemId,
                      variantId: i.variantId,
                      description: i.label,
                      unit: { id: "", name: i.unit, symbol: i.unit, precision: i.unitPrecision },
                      quantity: i.quantityAccepted,
                      cost: centavosToPesos(i.unitCost),
                      expectedQty: i.quantityAccepted,
                      expectedCost: i.unitCost ?? null,
                      source: receipt.label,
                    })),
                )
              }
            >
              <Plus data-icon="inline-start" /> Add its lines
            </Button>
          </div>
        </div>
      )}

      {lines.length > 0 && (
        <ul className="flex flex-col divide-y rounded-2xl border">
          {lines.map((line, i) => {
            const match = previewMatch(line);
            const cost = pesosToCentavos(line.cost);
            return (
              <li key={line.key} className="flex flex-col gap-2 px-3 py-2">
                <div className="flex flex-wrap items-center gap-2">
                  {line.source ? (
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">
                      {line.description}
                      <span className="ml-2 font-mono text-xs font-normal text-muted-foreground">{line.source}</span>
                    </span>
                  ) : (
                    <Input
                      className="min-w-40 flex-1"
                      aria-label="What it's for"
                      placeholder="Delivery fee, handling…"
                      value={line.description}
                      onChange={(e) => setLine(line.key, { description: e.target.value })}
                    />
                  )}
                  <MatchBadge status={match} />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <QuantityInput
                    value={line.quantity}
                    onChange={(v) => setLine(line.key, { quantity: v })}
                    unit={line.unit}
                    label={`Quantity billed for ${line.description || "this line"}`}
                    invalid={submitted && !!problems[i]}
                  />
                  <PesoInput
                    value={line.cost}
                    onChange={(v) => setLine(line.key, { cost: v })}
                    label={`Price billed per unit for ${line.description || "this line"}`}
                    placeholder="Price"
                  />
                  <span className="flex-1 text-right text-sm tabular-nums">
                    {!problems[i] && cost !== null ? formatCentavos(stockValue(line.quantity, cost)) : "—"}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remove ${line.description || "this line"}`}
                    onClick={() => {
                      setLines((prev) => prev.filter((l) => l.key !== line.key));
                      change();
                    }}
                  >
                    <Trash2 />
                  </Button>
                </div>
                {match && match !== "MATCHED" && (
                  <span className="text-xs text-muted-foreground">
                    Accepted {line.expectedQty} {line.unit.symbol}
                    {line.expectedCost != null && ` at ${formatCentavos(line.expectedCost)}`}. It still saves.
                  </span>
                )}
                {submitted && problems[i] && <span className="text-xs text-destructive">{problems[i]}</span>}
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <Button
          variant="ghost"
          onClick={() => {
            setLines((prev) => [
              ...prev,
              { key: `x-${Date.now()}`, description: "", unit: ANY_UNIT, quantity: "1", cost: "" },
            ]);
            change();
          }}
        >
          <Plus data-icon="inline-start" /> Add a line
        </Button>
        <div className="ml-auto flex flex-wrap items-end gap-3">
          {lines.length === 0 && (
            <Field className="w-auto">
              <FieldLabel>Amount before VAT</FieldLabel>
              <PesoInput
                value={amount}
                onChange={(v) => {
                  setAmount(v);
                  change();
                }}
                label="Amount before VAT"
              />
            </Field>
          )}
          <Field className="w-auto">
            <FieldLabel>VAT</FieldLabel>
            <PesoInput
              value={vat}
              onChange={(v) => {
                setVat(v);
                change();
              }}
              label="VAT"
            />
          </Field>
          <div className="flex flex-col items-end text-sm">
            <span className="text-xs text-muted-foreground">Total</span>
            <span className="text-base font-semibold tabular-nums">{formatCentavos(subtotal + vatCentavos)}</span>
          </div>
        </div>
      </div>

      <Field>
        <FieldLabel htmlFor="inv-notes">Notes</FieldLabel>
        <Textarea
          id="inv-notes"
          rows={2}
          value={notes}
          onChange={(e) => {
            setNotes(e.target.value);
            change();
          }}
        />
      </Field>

      {submitted && header && <FieldError>{header}</FieldError>}
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={save} disabled={pending}>
          {pending && <Spinner data-icon="inline-start" />}
          {invoice ? "Save changes" : "Record invoice"}
        </Button>
      </div>
    </div>
  );
}

/** "1.500" → 3: how many decimals a stored quantity was formatted with (its unit's precision). */
function decimals(quantity: string) {
  return quantity.split(".")[1]?.length ?? 0;
}

function InvoiceDetail({ invoice, onEdit }: { invoice: SupplierInvoice; onEdit: () => void }) {
  const voidIt = usePurchasingAction((t, reason: string) => purchasingService.invoices.void(t, invoice.id, reason));
  const [voiding, setVoiding] = useState(false);
  const [reason, setReason] = useState("");
  const untouched = invoice.status !== "VOID" && invoice.amountPaid === 0 && invoice.amountCredited === 0;

  return (
    <div className="flex flex-col gap-5">
      <DetailList
        items={[
          { label: "Supplier", value: invoice.supplier.name },
          { label: "Invoice number", value: invoice.invoiceNo },
          { label: "Dated", value: formatDate(invoice.invoiceDate) },
          {
            label: "Due",
            value: (
              <span className={cn(invoice.overdueDays > 0 && "font-medium text-destructive")}>
                {formatDate(invoice.dueDate)}
                {invoice.overdueDays > 0 &&
                  ` · ${invoice.overdueDays} ${invoice.overdueDays === 1 ? "day" : "days"} late`}
              </span>
            ),
          },
          ...(invoice.notes ? [{ label: "Notes", value: invoice.notes, wide: true }] : []),
          ...(invoice.voidReason ? [{ label: "Voided because", value: invoice.voidReason, wide: true }] : []),
        ]}
      />

      {invoice.items.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Line</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Price</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoice.items.map((i) => {
                const doc = i.receipt
                  ? { href: `${ROUTES.goodsReceipts}?receipt=${i.receipt.id}`, label: i.receipt.label }
                  : i.order
                    ? { href: `${ROUTES.purchaseOrders}?order=${i.order.id}`, label: i.order.label }
                    : null;
                return (
                  <TableRow key={i.id}>
                    <TableCell className="max-w-56">
                      <span className="block truncate font-medium">{i.description}</span>
                      <span className="flex flex-wrap items-center gap-2 text-xs">
                        {doc && (
                          <Link
                            href={doc.href}
                            className="font-mono text-muted-foreground underline-offset-4 hover:underline"
                          >
                            {doc.label}
                          </Link>
                        )}
                        <MatchBadge status={i.matchStatus} />
                      </span>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {i.quantity} {i.unit}
                    </TableCell>
                    <TableCell className="hidden text-right tabular-nums sm:table-cell">
                      {formatCentavos(i.unitCost)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{formatCentavos(i.lineTotal)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
            <TableFooter>
              <AmountRow label="Subtotal" value={invoice.subtotal} />
            </TableFooter>
          </Table>
        </div>
      )}

      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 rounded-2xl border p-3 text-sm sm:grid-cols-3">
        <Amount label="VAT" value={invoice.vat} />
        <Amount label="Total" value={invoice.total} strong />
        <Amount label="Paid" value={invoice.amountPaid} />
        <Amount label="Credited" value={invoice.amountCredited} />
        <Amount label="Balance" value={invoice.balance} strong danger={invoice.overdueDays > 0} />
      </dl>

      {(invoice.payments.length > 0 || invoice.credits.length > 0) && (
        <SheetSection title="Payments and credits">
          <ul className="flex flex-col gap-1 text-sm">
            {invoice.payments.map((p) => (
              <li
                key={p.id}
                className={cn(
                  "flex items-center justify-between gap-2",
                  p.voided && "text-muted-foreground line-through",
                )}
              >
                <Link
                  href={`${ROUTES.supplierPayments}?payment=${p.id}`}
                  className="font-mono underline-offset-4 hover:underline"
                >
                  {p.label}
                </Link>
                <span className="text-xs tabular-nums">
                  {formatDate(p.paidAt)} · {PAYMENT_METHOD_LABELS[p.method]} · {formatCentavos(p.amount)}
                  {p.voided && " · voided"}
                </span>
              </li>
            ))}
            {invoice.credits.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-2">
                <Link
                  href={`${ROUTES.purchaseReturns}?return=${c.id}`}
                  className="font-mono underline-offset-4 hover:underline"
                >
                  {c.label}
                </Link>
                <span className="text-xs tabular-nums">
                  {formatDate(c.settledAt)} · credit {formatCentavos(c.amount)}
                </span>
              </li>
            ))}
          </ul>
        </SheetSection>
      )}

      <Timeline
        steps={[
          { label: "Recorded", by: invoice.createdBy, at: invoice.createdAt },
          { label: "Voided", by: invoice.voidedBy, at: invoice.voidedAt },
        ]}
      />

      {invoice.status !== "VOID" && (
        <div className="flex flex-wrap justify-end gap-2">
          {untouched && (
            <>
              <Button variant="outline" onClick={() => setVoiding(true)}>
                <Ban data-icon="inline-start" /> Void
              </Button>
              <Button variant="outline" onClick={onEdit}>
                <Pencil data-icon="inline-start" /> Edit
              </Button>
            </>
          )}
          {invoice.balance > 0 && (
            <Button
              render={
                <Link
                  href={`${ROUTES.supplierPayments}?payment=new&supplier=${invoice.supplier.id}&invoice=${invoice.id}`}
                />
              }
              nativeButton={false}
            >
              <HandCoins data-icon="inline-start" /> Record payment
            </Button>
          )}
        </div>
      )}

      <AlertDialog open={voiding} onOpenChange={setVoiding}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Void invoice {invoice.invoiceNo}?</AlertDialogTitle>
            <AlertDialogDescription>
              For an invoice entered by mistake. It stays on record, marked void, and no longer counts as owed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Textarea
            aria-label="Why it's void"
            placeholder="Why: entered twice, wrong supplier…"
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
                  onSuccess: () => {
                    setVoiding(false);
                    toast.success(`Invoice ${invoice.invoiceNo} voided.`);
                  },
                  onError: (e) => toast.error(errorText(e)),
                })
              }
            >
              {voidIt.isPending && <Spinner data-icon="inline-start" />}
              Void invoice
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function AmountRow({ label, value }: { label: string; value: number }) {
  return (
    <TableRow>
      <TableCell colSpan={2} className="sm:hidden">
        {label}
      </TableCell>
      <TableCell colSpan={3} className="hidden sm:table-cell">
        {label}
      </TableCell>
      <TableCell className="text-right tabular-nums">{formatCentavos(value)}</TableCell>
    </TableRow>
  );
}

function Amount({
  label,
  value,
  strong,
  danger,
}: {
  label: string;
  value: number;
  strong?: boolean;
  danger?: boolean;
}) {
  return (
    <div className="flex flex-col">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn("tabular-nums", strong && "font-semibold", danger && "text-destructive")}>
        {formatCentavos(value)}
      </dd>
    </div>
  );
}
