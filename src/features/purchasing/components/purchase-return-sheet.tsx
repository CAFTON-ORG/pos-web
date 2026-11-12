"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Handshake, Send, Trash2, X } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { DetailList, RecordSheet } from "@/components/shared/records/record-sheet";
import { ROUTES } from "@/constants/routes";
import { useCurrentLocation } from "@/features/locations/hooks/use-current-location";
import { StockItemPicker, type StockItem } from "@/features/products/components/stock-item-picker";
import { centavosToPesos, formatCentavos, pesosToCentavos } from "@/features/products/lib/format";
import { fromMilli, quantityError, toMilli } from "@/features/products/lib/quantity";
import { ApiError } from "@/lib/api/client";
import { usePurchasingAccess, usePurchasingAction, usePurchasingDoc, usePurchasingList } from "../hooks/use-purchasing";
import { purchasingService } from "../services/purchasing.service";
import {
  RETURN_REASON_LABELS,
  SETTLEMENT_LABELS,
  type PurchaseReturn,
  type PurchaseReturnInput,
  type ReturnReason,
  type Settlement,
  type SettleInput,
} from "../types";
import {
  ALL,
  Choice,
  errorText,
  formatDate,
  PesoInput,
  pesosProblem,
  QuantityInput,
  ReceiptStatusBadge,
  ReturnStatusBadge,
  SupplierSelect,
  Timeline,
} from "./purchasing-ui";

type Unit = { id: string; name: string; symbol: string; precision: number };
type Line = {
  key: string;
  variantId: string;
  label: string;
  unit: Unit;
  fromStock: boolean;
  goodsReceiptItemId: string | null;
  /** Turned-away goods: the most that can go back. */
  max?: string;
  quantity: string;
  reason: ReturnReason;
  note: string;
  cost: string;
};

const REASONS = (Object.keys(RETURN_REASON_LABELS) as ReturnReason[]).map((r) => ({
  value: r,
  label: RETURN_REASON_LABELS[r],
}));

/** "3 pc Rice, 1 kg Sugar". */
const listOf = (lines: { label: string; unit: string; precision: number; quantity: string }[]) =>
  lines.map((l) => `${fromMilli(toMilli(l.quantity), l.precision)} ${l.unit} ${l.label}`).join(", ");

/**
 * One purchase return, from `?return=` (or `?return=new`, with `receiptId` to
 * return a delivery's turned-away goods). Send hands it back (stock goes down
 * for lines from stock only); Settle records what the supplier gave in return.
 */
export function PurchaseReturnSheet({
  id,
  receiptId,
  onClose,
  onOpen,
}: {
  id: string | null;
  receiptId: string | null;
  onClose: () => void;
  onOpen: (id: string) => void;
}) {
  const adding = id === "new";
  const { data: ret, error, isLoading } = usePurchasingDoc("returns", adding ? null : id);
  const [dirty, setDirty] = useState(false);
  const missing = !!id && !adding && error instanceof ApiError && error.status === 404;

  useEffect(() => {
    if (!missing) return;
    toast.error("That return doesn't exist.");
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
      title={adding ? "Return goods to a supplier" : (ret?.label ?? "Purchase return")}
      description={
        ret && !adding ? (
          <span className="flex flex-wrap items-center gap-2">
            {ret.supplier.name} · from {ret.location.name}
            <ReturnStatusBadge status={ret.status} />
          </span>
        ) : (
          "Nothing leaves stock until you send it back."
        )
      }
    >
      {adding ? (
        <ReturnForm
          key={receiptId ?? "new"}
          receiptId={receiptId}
          onDirty={setDirty}
          onDone={(saved) => {
            setDirty(false);
            onOpen(saved.id);
          }}
          onCancel={close}
        />
      ) : ret ? (
        <ReturnDetail ret={ret} />
      ) : isLoading ? (
        <div className="flex flex-col gap-3" aria-busy aria-label="Loading return">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-24 w-full rounded-2xl" />
        </div>
      ) : null}
    </RecordSheet>
  );
}

function ReturnForm({
  receiptId,
  onDirty,
  onDone,
  onCancel,
}: {
  receiptId: string | null;
  onDirty: (dirty: boolean) => void;
  onDone: (saved: PurchaseReturn) => void;
  onCancel: () => void;
}) {
  const { canViewCost } = usePurchasingAccess();
  const { locations, current } = useCurrentLocation();
  const create = usePurchasingAction((t, input: PurchaseReturnInput) => purchasingService.returns.create(t, input));
  const [mode, setMode] = useState<"receipt" | "stock">(receiptId ? "receipt" : "stock");
  const [pickedReceipt, setPickedReceipt] = useState(receiptId ?? "");
  const [supplierId, setSupplierId] = useState("");
  const [locationId, setLocationId] = useState(current?.id ?? "");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [submitted, setSubmitted] = useState(false);

  const fromReceipt = mode === "receipt";
  const receipts = usePurchasingList("receipts", { status: "CONFIRMED", pageSize: 50 }, fromReceipt);
  const { data: receipt } = usePurchasingDoc("receipts", fromReceipt && pickedReceipt ? pickedReceipt : null);

  // A delivery picked (or arriving from one): start from what was turned away at the door.
  const [linesFor, setLinesFor] = useState<string | null>(null);
  if (fromReceipt && receipt && receipt.id === pickedReceipt && linesFor !== receipt.id) {
    setLinesFor(receipt.id);
    setLines(
      receipt.items
        .filter((i) => toMilli(i.quantityDamaged) + toMilli(i.quantityRejected) > 0)
        .map((i) => {
          const away = fromMilli(toMilli(i.quantityDamaged) + toMilli(i.quantityRejected), i.unitPrecision);
          return {
            key: `away-${i.id}`,
            variantId: i.variantId,
            label: i.label,
            unit: { id: "", name: i.unit, symbol: i.unit, precision: i.unitPrecision },
            fromStock: false,
            goodsReceiptItemId: i.id,
            max: away,
            quantity: away,
            reason: "DEFECTIVE" as const,
            note: i.rejectionReason ?? "",
            cost: centavosToPesos(i.unitCost),
          };
        }),
    );
  }

  const setLine = (key: string, patch: Partial<Line>) => {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));
    onDirty(true);
  };
  function addFromStock(item: StockItem) {
    if (lines.some((l) => l.fromStock && l.variantId === item.variantId)) {
      return toast.info(`${item.productName} is already going back from stock.`);
    }
    const receiptLine = receipt?.items.find((i) => i.variantId === item.variantId);
    setLines((prev) => [
      ...prev,
      {
        key: `stock-${item.variantId}`,
        variantId: item.variantId,
        label: item.variantName ? `${item.productName} ${item.variantName}` : item.productName,
        unit: item.unit,
        fromStock: true,
        goodsReceiptItemId: fromReceipt ? (receiptLine?.id ?? null) : null,
        quantity: "",
        reason: "DEFECTIVE",
        note: "",
        cost: centavosToPesos(receiptLine?.unitCost ?? item.cost),
      },
    ]);
    onDirty(true);
  }

  const problems = lines.map((l) => {
    const q = quantityError(l.quantity, l.unit, { allowZero: false });
    if (q) return q;
    if (l.max && toMilli(l.quantity) > toMilli(l.max)) return `Only ${l.max} ${l.unit.symbol} was turned away.`;
    return canViewCost ? pesosProblem(l.cost) : null;
  });
  const header =
    (fromReceipt && !pickedReceipt ? "Choose the delivery the goods came in on." : null) ??
    (!fromReceipt && !supplierId ? "Choose the supplier it goes back to." : null) ??
    (lines.length === 0 ? "Add what's going back." : null);

  function save() {
    setSubmitted(true);
    if (header || problems.some(Boolean)) return;
    create.mutate(
      {
        ...(fromReceipt ? { goodsReceiptId: pickedReceipt } : { supplierId, locationId: locationId || undefined }),
        notes: notes.trim() || null,
        lines: lines.map((l) => ({
          variantId: l.variantId,
          goodsReceiptItemId: l.goodsReceiptItemId,
          fromStock: l.fromStock,
          quantity: l.quantity.trim(),
          reason: l.reason,
          note: l.note.trim() || null,
          ...(canViewCost && { unitCost: pesosToCentavos(l.cost) }),
        })),
      },
      {
        onSuccess: (r) => {
          toast.success(`${r.label} saved as a draft. Send it back when the goods leave.`);
          onDone(r);
        },
        onError: (e) => toast.error(errorText(e)),
      },
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <ToggleGroup
        variant="outline"
        value={[mode]}
        onValueChange={(next) => {
          if (!next[0]) return;
          setMode(next[0] as "receipt" | "stock");
          setLines([]);
          setLinesFor(null);
          setSubmitted(false);
        }}
        aria-label="Where the goods are"
      >
        <ToggleGroupItem value="receipt">From a delivery</ToggleGroupItem>
        <ToggleGroupItem value="stock">From stock</ToggleGroupItem>
      </ToggleGroup>

      {fromReceipt ? (
        <Field>
          <FieldLabel>Delivery</FieldLabel>
          <Choice
            label="Delivery"
            value={pickedReceipt}
            onChange={(v) => {
              setPickedReceipt(v);
              onDirty(true);
            }}
            placeholder="Choose a goods receipt"
            items={[
              ...(receipt && !receipts.data?.items.some((r) => r.id === receipt.id) ? [receipt] : []),
              ...(receipts.data?.items ?? []),
            ].map((r) => ({ value: r.id, label: `${r.label} · ${r.supplier.name} · ${formatDate(r.receivedAt)}` }))}
            className="w-full"
          />
          {receipt && (
            <FieldDescription className="flex flex-wrap items-center gap-2">
              {receipt.supplier.name} · at {receipt.location.name}
              <ReceiptStatusBadge status={receipt.status} />
              {lines.every((l) => l.fromStock) && " · nothing was turned away; add goods from stock below."}
            </FieldDescription>
          )}
        </Field>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field>
            <FieldLabel>Supplier</FieldLabel>
            <SupplierSelect
              value={supplierId}
              onChange={(v) => {
                setSupplierId(v);
                onDirty(true);
              }}
              className="w-full"
            />
          </Field>
          <Field>
            <FieldLabel>Goes back from</FieldLabel>
            <Choice
              label="Goes back from"
              value={locationId}
              onChange={setLocationId}
              items={locations.map((l) => ({ value: l.id, label: l.name }))}
              className="w-full"
            />
          </Field>
        </div>
      )}

      {(!fromReceipt || receipt) && (
        <Field>
          <FieldLabel>{fromReceipt ? "Also from stock" : "Items"}</FieldLabel>
          <StockItemPicker onPick={addFromStock} />
        </Field>
      )}

      {lines.length > 0 && (
        <ul className="flex flex-col divide-y rounded-2xl border">
          {lines.map((line, i) => (
            <li key={line.key} className="flex flex-col gap-2 px-3 py-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{line.label}</span>
                <Badge variant={line.fromStock ? "outline" : "secondary"}>
                  {line.fromStock ? "From stock" : `Turned away · up to ${line.max}`}
                </Badge>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remove ${line.label}`}
                  onClick={() => {
                    setLines((prev) => prev.filter((l) => l.key !== line.key));
                    onDirty(true);
                  }}
                >
                  <Trash2 />
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <QuantityInput
                  value={line.quantity}
                  onChange={(v) => setLine(line.key, { quantity: v })}
                  unit={line.unit}
                  label={`Quantity of ${line.label} going back`}
                  invalid={submitted && !!problems[i]}
                />
                <Choice
                  label={`Why ${line.label} goes back`}
                  value={line.reason}
                  onChange={(v) => setLine(line.key, { reason: v as ReturnReason })}
                  items={REASONS}
                  className="w-40"
                />
                {canViewCost && (
                  <PesoInput
                    value={line.cost}
                    onChange={(v) => setLine(line.key, { cost: v })}
                    label={`Cost per ${line.unit.symbol} of ${line.label}`}
                    placeholder="Cost"
                  />
                )}
                <Input
                  className="min-w-40 flex-1"
                  aria-label={`Note for ${line.label}`}
                  placeholder="Note (optional)"
                  value={line.note}
                  onChange={(e) => setLine(line.key, { note: e.target.value })}
                />
              </div>
              {submitted && problems[i] && <span className="text-xs text-destructive">{problems[i]}</span>}
            </li>
          ))}
        </ul>
      )}

      <Field>
        <FieldLabel htmlFor="ret-notes">Notes</FieldLabel>
        <Textarea
          id="ret-notes"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="RMA number, who picked it up…"
        />
      </Field>

      {submitted && header && <FieldError>{header}</FieldError>}
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={save} disabled={create.isPending}>
          {create.isPending && <Spinner data-icon="inline-start" />}
          Save draft
        </Button>
      </div>
    </div>
  );
}

function ReturnDetail({ ret }: { ret: PurchaseReturn }) {
  const { canViewCost, canPay } = usePurchasingAccess();
  const send = usePurchasingAction((t, id: string) => purchasingService.returns.send(t, id));
  const cancel = usePurchasingAction((t, id: string) => purchasingService.returns.cancel(t, id));
  const [confirming, setConfirming] = useState<"send" | "cancel" | null>(null);
  const [settling, setSettling] = useState(false);
  const stock = ret.items.filter((i) => i.fromStock);
  const away = ret.items.filter((i) => !i.fromStock);
  const asList = (items: PurchaseReturn["items"]) =>
    listOf(items.map((i) => ({ label: i.label, unit: i.unit, precision: i.unitPrecision, quantity: i.quantity })));

  return (
    <div className="flex flex-col gap-5">
      <DetailList
        items={[
          { label: "Supplier", value: ret.supplier.name },
          { label: "From", value: ret.location.name },
          {
            label: "Delivery",
            value: ret.goodsReceipt ? (
              <Link
                href={`${ROUTES.goodsReceipts}?receipt=${ret.goodsReceipt.id}`}
                className="font-mono underline-offset-4 hover:underline"
              >
                {ret.goodsReceipt.label}
              </Link>
            ) : null,
          },
          ...(canViewCost ? [{ label: "Value at cost", value: formatCentavos(ret.value ?? 0) }] : []),
          ...(ret.settlement
            ? [
                {
                  label: "Settled with",
                  value: (
                    <span className="flex flex-col gap-0.5">
                      <span>
                        {SETTLEMENT_LABELS[ret.settlement]}
                        {canViewCost &&
                          ret.settlement !== "REPLACEMENT" &&
                          ` of ${formatCentavos(ret.creditAmount ?? 0)}`}
                      </span>
                      {ret.invoice && (
                        <Link
                          href={`${ROUTES.supplierInvoices}?invoice=${ret.invoice.id}`}
                          className="text-xs underline-offset-4 hover:underline"
                        >
                          On invoice {ret.invoice.invoiceNo}
                        </Link>
                      )}
                      {ret.settlement === "CREDIT" && !ret.invoice && (
                        <span className="text-xs text-muted-foreground">Held against what they&apos;re owed</span>
                      )}
                      {ret.replacementReceipt && (
                        <Link
                          href={`${ROUTES.goodsReceipts}?receipt=${ret.replacementReceipt.id}`}
                          className="flex items-center gap-2 text-xs underline-offset-4 hover:underline"
                        >
                          Replacement {ret.replacementReceipt.label}{" "}
                          <ReceiptStatusBadge status={ret.replacementReceipt.status} />
                        </Link>
                      )}
                    </span>
                  ),
                },
              ]
            : []),
          ...(ret.notes ? [{ label: "Notes", value: ret.notes, wide: true }] : []),
        ]}
      />

      <div className="overflow-x-auto rounded-2xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Item</TableHead>
              <TableHead>From</TableHead>
              <TableHead className="text-right">Qty</TableHead>
              <TableHead className="hidden sm:table-cell">Reason</TableHead>
              {canViewCost && <TableHead className="hidden text-right sm:table-cell">Cost</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {ret.items.map((i) => (
              <TableRow key={i.id}>
                <TableCell className="max-w-48">
                  <span className="block truncate font-medium">{i.label}</span>
                  {i.note && <span className="block truncate text-xs text-muted-foreground">{i.note}</span>}
                  <span className="block text-xs text-muted-foreground sm:hidden">
                    {RETURN_REASON_LABELS[i.reason]}
                  </span>
                </TableCell>
                <TableCell>
                  <Badge variant={i.fromStock ? "outline" : "secondary"}>{i.fromStock ? "Stock" : "Turned away"}</Badge>
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {i.quantity} {i.unit}
                </TableCell>
                <TableCell className="hidden sm:table-cell">{RETURN_REASON_LABELS[i.reason]}</TableCell>
                {canViewCost && (
                  <TableCell className="hidden text-right tabular-nums sm:table-cell">
                    {i.unitCost == null ? "—" : formatCentavos(i.unitCost)}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Timeline
        steps={[
          { label: "Drafted", by: ret.createdBy, at: ret.createdAt },
          { label: "Sent back", by: ret.sentBy, at: ret.sentAt },
          { label: "Settled", by: ret.settledBy, at: ret.settledAt },
        ]}
      />

      <div className="flex flex-wrap justify-end gap-2">
        {ret.status === "DRAFT" && (
          <>
            <Button variant="outline" onClick={() => setConfirming("cancel")} disabled={cancel.isPending}>
              <X data-icon="inline-start" /> Cancel return
            </Button>
            <Button onClick={() => setConfirming("send")} disabled={send.isPending}>
              {send.isPending ? <Spinner data-icon="inline-start" /> : <Send data-icon="inline-start" />}
              Send back
            </Button>
          </>
        )}
        {ret.status === "SENT" && (
          <Button onClick={() => setSettling(true)}>
            <Handshake data-icon="inline-start" /> Settle
          </Button>
        )}
      </div>

      <AlertDialog open={!!confirming} onOpenChange={(o) => !o && setConfirming(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirming === "send" ? `Send ${ret.label} back?` : `Cancel ${ret.label}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirming === "send" ? (
                <>
                  {stock.length > 0
                    ? `Leaves stock at ${ret.location.name} now: ${asList(stock)}.`
                    : "No stock changes."}
                  {away.length > 0 &&
                    ` Turned-away goods (${asList(away)}) never entered stock, so they don't move it.`}
                </>
              ) : (
                "Nothing has gone back yet, so nothing changes in stock."
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Back</AlertDialogCancel>
            <Button
              variant={confirming === "cancel" ? "destructive" : "default"}
              onClick={() => {
                const action = confirming === "send" ? send : cancel;
                const sending = confirming === "send";
                setConfirming(null);
                action.mutate(ret.id, {
                  onSuccess: (r) => toast.success(sending ? `${r.label} sent back.` : `${r.label} cancelled.`),
                  onError: (e) => toast.error(errorText(e)),
                });
              }}
            >
              {confirming === "send" ? "Send back" : "Cancel return"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {settling && <SettleDialog ret={ret} canPay={canPay} onClose={() => setSettling(false)} />}
    </div>
  );
}

/** Credit (on an invoice, or against their balance), replacement, or refund. Money needs SUPPLIER_PAYMENTS. */
function SettleDialog({ ret, canPay, onClose }: { ret: PurchaseReturn; canPay: boolean; onClose: () => void }) {
  const settle = usePurchasingAction((t, input: SettleInput) => purchasingService.returns.settle(t, ret.id, input));
  const options = (["CREDIT", "REPLACEMENT", "REFUND"] as Settlement[]).filter((s) => canPay || s === "REPLACEMENT");
  const [settlement, setSettlement] = useState<Settlement>(options[0]);
  const [amount, setAmount] = useState(centavosToPesos(ret.value ?? 0));
  const [invoiceId, setInvoiceId] = useState(ALL);
  const invoices = usePurchasingList("invoices", { supplierId: ret.supplier.id, open: true, pageSize: 100 }, canPay);
  const money = settlement !== "REPLACEMENT";
  const cents = pesosToCentavos(amount);
  const problem = money && (!cents || pesosProblem(amount)) ? "Enter the amount." : null;

  return (
    <AlertDialog open onOpenChange={(o) => !o && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Settle {ret.label}</AlertDialogTitle>
          <AlertDialogDescription>What did {ret.supplier.name} give back?</AlertDialogDescription>
        </AlertDialogHeader>
        <RadioGroup value={settlement} onValueChange={(v) => setSettlement(v as Settlement)} className="gap-3">
          {options.map((s) => (
            <div key={s} className="flex items-start gap-2">
              <RadioGroupItem value={s} id={`settle-${s}`} />
              <Label htmlFor={`settle-${s}`} className="flex flex-col items-start gap-0.5">
                {SETTLEMENT_LABELS[s]}
                <span className="text-xs font-normal text-muted-foreground">
                  {s === "CREDIT"
                    ? "Lowers what you owe them."
                    : s === "REPLACEMENT"
                      ? "The same goods come again: opens a draft goods receipt to count them."
                      : "They paid the money back."}
                </span>
              </Label>
            </div>
          ))}
        </RadioGroup>
        {!canPay && (
          <p className="text-xs text-muted-foreground">
            Recording a credit or refund needs permission for supplier payments.
          </p>
        )}
        {money && (
          <div className="flex flex-wrap items-end gap-3">
            <Field className="w-auto">
              <FieldLabel>Amount</FieldLabel>
              <PesoInput value={amount} onChange={setAmount} label="Amount credited or refunded" />
            </Field>
            {settlement === "CREDIT" && (
              <Field className="min-w-48 flex-1">
                <FieldLabel>Apply to</FieldLabel>
                <Choice
                  label="Apply the credit to"
                  value={invoiceId}
                  onChange={setInvoiceId}
                  items={[
                    { value: ALL, label: "Their balance" },
                    ...(invoices.data?.items ?? []).map((i) => ({
                      value: i.id,
                      label: `${i.invoiceNo} · ${formatCentavos(i.balance)} owed`,
                    })),
                  ]}
                  className="w-full"
                />
              </Field>
            )}
          </div>
        )}
        {problem && <FieldError>{problem}</FieldError>}
        <AlertDialogFooter>
          <AlertDialogCancel>Back</AlertDialogCancel>
          <Button
            disabled={!!problem || settle.isPending}
            onClick={() =>
              settle.mutate(
                {
                  settlement,
                  amount: money ? cents : null,
                  invoiceId: settlement === "CREDIT" && invoiceId !== ALL ? invoiceId : null,
                },
                {
                  onSuccess: (r) => {
                    onClose();
                    toast.success(
                      r.replacementReceipt
                        ? `${r.label} settled. Count the replacement on ${r.replacementReceipt.label} when it arrives.`
                        : `${r.label} settled.`,
                    );
                  },
                  onError: (e) => toast.error(errorText(e)),
                },
              )
            }
          >
            {settle.isPending && <Spinner data-icon="inline-start" />}
            Settle
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
