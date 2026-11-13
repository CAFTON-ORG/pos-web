"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { PackageCheck, Pencil, Trash2, Undo2, X } from "lucide-react";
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
import {
  usePurchasingAccess,
  usePurchasingAction,
  usePurchasingDoc,
  usePurchasingList,
  useReceivingLocationId,
} from "../hooks/use-purchasing";
import { purchasingService } from "../services/purchasing.service";
import type { GoodsReceipt, GoodsReceiptInput, PurchaseOrder } from "../types";
import {
  Choice,
  errorText,
  formatDate,
  formatWhen,
  OrderStatusBadge,
  PesoInput,
  pesosProblem,
  QuantityInput,
  ReceiptStatusBadge,
  SupplierSelect,
  Timeline,
} from "./purchasing-ui";

type Unit = { id: string; name: string; symbol: string; precision: number };

/** One line being counted. Quantities are typed text; blank damaged / rejected mean none. */
type Line = {
  variantId: string;
  label: string;
  unit: Unit;
  /** Against an order: what its line ordered, and what's still to come. */
  ordered?: string;
  outstanding?: string;
  received: string;
  damaged: string;
  rejected: string;
  reason: string;
  cost: string;
};

const zero = (v: string) => (v.trim() ? v.trim() : "0");

/** What each line works out to, and what's wrong with it (null when fine). */
function check(line: Line, againstOrder: boolean, canViewCost: boolean) {
  const received = againstOrder ? zero(line.received) : line.received;
  const problem =
    quantityError(received, line.unit, { allowZero: againstOrder }) ??
    quantityError(zero(line.damaged), line.unit) ??
    quantityError(zero(line.rejected), line.unit) ??
    (canViewCost ? pesosProblem(line.cost) : null);
  if (problem) return { problem, accepted: 0, turnedAway: 0, included: false };
  const turnedAway = toMilli(zero(line.damaged)) + toMilli(zero(line.rejected));
  const accepted = toMilli(received) - turnedAway;
  const included = toMilli(received) > 0;
  if (accepted < 0)
    return { problem: "Damaged and rejected add up to more than arrived.", accepted, turnedAway, included };
  if (turnedAway > 0 && !line.reason.trim())
    return { problem: "Say why some was turned away.", accepted, turnedAway, included };
  return { problem: null, accepted, turnedAway, included };
}

/** "4 pc Rice, 2 kg Sugar" from milli-quantities. */
const listOf = (parts: { label: string; unit: Unit; milli: number }[]) =>
  parts
    .filter((p) => p.milli > 0)
    .map((p) => `${fromMilli(p.milli, p.unit.precision)} ${p.unit.symbol} ${p.label}`)
    .join(", ");

/** An order's lines to count, with what a draft already says for them. */
function linesFromOrder(order: PurchaseOrder, draft: GoodsReceipt | null): Line[] {
  const counted = new Map(draft?.items.map((i) => [i.variantId, i]));
  return order.items.map((i) => {
    const d = counted.get(i.variantId);
    return {
      variantId: i.variantId,
      label: i.label,
      unit: { id: "", name: i.unit, symbol: i.unit, precision: i.unitPrecision },
      ordered: i.quantityOrdered,
      outstanding: i.outstanding,
      // Counting starts from what's still expected; a draft keeps what was entered.
      received: d ? d.quantityReceived : toMilli(i.outstanding) > 0 ? i.outstanding : "",
      damaged: d && toMilli(d.quantityDamaged) > 0 ? d.quantityDamaged : "",
      rejected: d && toMilli(d.quantityRejected) > 0 ? d.quantityRejected : "",
      reason: d?.rejectionReason ?? "",
      cost: centavosToPesos(d?.unitCost ?? i.unitCost),
    };
  });
}

/**
 * One goods receipt, from `?receipt=` (or `?receipt=new`, with `orderId` to
 * receive that purchase order). A draft changes nothing; Confirm adds what was
 * accepted to stock and says exactly what first.
 */
export function GoodsReceiptSheet({
  id,
  orderId,
  onClose,
  onOpen,
}: {
  id: string | null;
  orderId: string | null;
  onClose: () => void;
  onOpen: (id: string) => void;
}) {
  const adding = id === "new";
  const { data: receipt, error, isLoading } = usePurchasingDoc("receipts", adding ? null : id);
  const [editing, setEditing] = useState(false);
  const [dirty, setDirty] = useState(false);
  const missing = !!id && !adding && error instanceof ApiError && error.status === 404;

  useEffect(() => {
    if (!missing) return;
    toast.error("That goods receipt doesn't exist.");
    onClose();
  }, [missing, onClose]);

  const close = () => {
    setEditing(false);
    setDirty(false);
    onClose();
  };
  const showForm = adding || (editing && receipt?.status === "DRAFT");

  return (
    <RecordSheet
      wide
      open={!!id && !missing}
      onClose={close}
      dirty={showForm && dirty}
      title={adding ? "Receive a delivery" : (receipt?.label ?? "Goods receipt")}
      description={
        receipt && !adding ? (
          <span className="flex flex-wrap items-center gap-2">
            {receipt.supplier.name} · at {receipt.location.name}
            <ReceiptStatusBadge status={receipt.status} />
          </span>
        ) : (
          "Count what arrived. Stock changes only when you confirm."
        )
      }
    >
      {showForm ? (
        <ReceiptForm
          key={receipt?.id ?? `new-${orderId ?? ""}`}
          receipt={adding ? null : receipt!}
          orderId={orderId}
          onDirty={setDirty}
          onSaved={(saved) => {
            setEditing(false);
            setDirty(false);
            if (adding) onOpen(saved.id);
          }}
          onCancel={() => (adding ? close() : (setEditing(false), setDirty(false)))}
        />
      ) : receipt ? (
        <ReceiptDetail receipt={receipt} onEdit={() => setEditing(true)} />
      ) : isLoading ? (
        <div className="flex flex-col gap-3" aria-busy aria-label="Loading goods receipt">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-32 w-full rounded-2xl" />
        </div>
      ) : null}
    </RecordSheet>
  );
}

function ReceiptForm({
  receipt,
  orderId,
  onDirty,
  onSaved,
  onCancel,
}: {
  receipt: GoodsReceipt | null;
  orderId: string | null;
  onDirty: (dirty: boolean) => void;
  onSaved: (saved: GoodsReceipt) => void;
  onCancel: () => void;
}) {
  const { canViewCost } = usePurchasingAccess();
  const { locations, current } = useCurrentLocation();
  const create = usePurchasingAction((t, input: GoodsReceiptInput) => purchasingService.receipts.create(t, input));
  const update = usePurchasingAction((t, v: { id: string; input: Partial<GoodsReceiptInput> }) =>
    purchasingService.receipts.update(t, v.id, v.input),
  );
  const confirm = usePurchasingAction((t, v: { id: string; allow: boolean }) =>
    purchasingService.receipts.confirm(t, v.id, v.allow),
  );

  const [mode, setMode] = useState<"po" | "none">(receipt ? (receipt.purchaseOrder ? "po" : "none") : "po");
  const [poId, setPoId] = useState(receipt?.purchaseOrder?.id ?? orderId ?? "");
  const [supplierId, setSupplierId] = useState(receipt?.supplier.id ?? "");
  const receiving = useReceivingLocationId();
  const [locationId, setLocationId] = useState(receipt?.location.id ?? receiving ?? current?.id ?? "");
  const [deliveryRef, setDeliveryRef] = useState(receipt?.deliveryRef ?? "");
  const [notes, setNotes] = useState(receipt?.notes ?? "");
  const [lines, setLines] = useState<Line[]>(() =>
    receipt && !receipt.purchaseOrder
      ? receipt.items.map((i) => ({
          variantId: i.variantId,
          label: i.label,
          unit: { id: "", name: i.unit, symbol: i.unit, precision: i.unitPrecision },
          received: i.quantityReceived,
          damaged: toMilli(i.quantityDamaged) > 0 ? i.quantityDamaged : "",
          rejected: toMilli(i.quantityRejected) > 0 ? i.quantityRejected : "",
          reason: i.rejectionReason ?? "",
          cost: centavosToPesos(i.unitCost),
        }))
      : [],
  );
  const [submitted, setSubmitted] = useState(false);
  const [confirming, setConfirming] = useState(false);
  // The draft this form has saved: set once it's created, so a failed confirm and a second save don't make another.
  const [savedId, setSavedId] = useState<string | null>(receipt?.id ?? null);

  const againstOrder = mode === "po";
  const openOrders = usePurchasingList("orders", { outstanding: true, pageSize: 100 }, againstOrder && !receipt);
  const { data: order } = usePurchasingDoc("orders", againstOrder && poId ? poId : null);

  // When the order (re)loads for a different order than the lines were made from, start from its lines.
  const [linesFor, setLinesFor] = useState<string | null>(null);
  if (againstOrder && order && order.id === poId && linesFor !== order.id) {
    setLinesFor(order.id);
    setLines(linesFromOrder(order, receipt));
  }

  const checks = lines.map((l) => check(l, againstOrder, canViewCost));
  const included = lines.filter((_, i) => checks[i].included);
  const orderProblem = againstOrder && !poId ? "Choose the purchase order this delivery is for." : null;
  const supplierProblem = !againstOrder && !supplierId ? "Choose who delivered it." : null;
  const nothing = included.length === 0 ? "Enter what arrived." : null;
  const invalid = !!(orderProblem || supplierProblem || nothing || checks.some((c) => c.problem));
  const pending = create.isPending || update.isPending || confirm.isPending;

  const setLine = (variantId: string, patch: Partial<Line>) => {
    setLines((prev) => prev.map((l) => (l.variantId === variantId ? { ...l, ...patch } : l)));
    onDirty(true);
  };

  function onScan(item: StockItem) {
    const existing = lines.find((l) => l.variantId === item.variantId);
    if (againstOrder) {
      if (!existing)
        return toast.error(`${item.productName} isn't on ${order?.label ?? "this order"}. Receive it without a PO.`);
      document.getElementById(`grn-received-${item.variantId}`)?.focus();
      return;
    }
    if (existing) {
      // Scanning a piece again counts it up; weighed items get their amount typed.
      if (item.unit.precision === 0 && !quantityError(existing.received, item.unit)) {
        setLine(item.variantId, { received: fromMilli(toMilli(existing.received) + 1000, 0) });
      } else document.getElementById(`grn-received-${item.variantId}`)?.focus();
      return;
    }
    setLines((prev) => [
      ...prev,
      {
        variantId: item.variantId,
        label: item.variantName ? `${item.productName} ${item.variantName}` : item.productName,
        unit: item.unit,
        received: item.unit.precision === 0 ? "1" : "",
        damaged: "",
        rejected: "",
        reason: "",
        cost: centavosToPesos(item.cost),
      },
    ]);
    onDirty(true);
  }

  function payload(): GoodsReceiptInput {
    return {
      ...(!savedId && (againstOrder ? { purchaseOrderId: poId } : { supplierId, locationId: locationId || undefined })),
      deliveryRef: deliveryRef.trim() || null,
      notes: notes.trim() || null,
      lines: included.map((l) => ({
        variantId: l.variantId,
        quantityReceived: zero(l.received),
        quantityDamaged: l.damaged.trim() || undefined,
        quantityRejected: l.rejected.trim() || undefined,
        rejectionReason: l.reason.trim() || null,
        ...(canViewCost && { unitCost: pesosToCentavos(l.cost) }),
      })),
    };
  }

  async function save() {
    const input = payload();
    if (savedId) return update.mutateAsync({ id: savedId, input });
    const created = await create.mutateAsync(input);
    setSavedId(created.id);
    return created;
  }

  async function saveDraft() {
    setSubmitted(true);
    if (invalid) return;
    try {
      const saved = await save();
      toast.success(`${saved.label} saved as a draft. Stock hasn't changed yet.`);
      onSaved(saved);
    } catch (e) {
      toast.error(errorText(e));
    }
  }

  const location = againstOrder ? order?.location.name : locations.find((l) => l.id === locationId)?.name;
  const summary = {
    accepted: listOf(included.map((l) => ({ label: l.label, unit: l.unit, milli: checks[lines.indexOf(l)].accepted }))),
    turnedAway: listOf(
      included.map((l) => ({ label: l.label, unit: l.unit, milli: checks[lines.indexOf(l)].turnedAway })),
    ),
  };

  return (
    <div className="flex flex-col gap-5">
      {!receipt && (
        <ToggleGroup
          variant="outline"
          value={[mode]}
          onValueChange={(next) => {
            if (!next[0]) return;
            setMode(next[0] as "po" | "none");
            setLines([]);
            setLinesFor(null);
            setSubmitted(false);
          }}
          aria-label="What it's for"
        >
          <ToggleGroupItem value="po">Against a purchase order</ToggleGroupItem>
          <ToggleGroupItem value="none">No purchase order</ToggleGroupItem>
        </ToggleGroup>
      )}

      {againstOrder ? (
        <Field>
          <FieldLabel>Purchase order</FieldLabel>
          {receipt ? (
            <p className="text-sm">
              <span className="font-mono">{receipt.purchaseOrder?.label}</span> · {receipt.supplier.name}
            </p>
          ) : (
            <Choice
              label="Purchase order"
              value={poId}
              onChange={(v) => {
                setPoId(v);
                onDirty(true);
              }}
              placeholder={openOrders.data?.items.length === 0 ? "No orders waiting on goods" : "Choose an order"}
              items={[
                // An order linked from elsewhere may not be on the first page of open ones.
                ...(order && !openOrders.data?.items.some((o) => o.id === order.id) ? [order] : []),
                ...(openOrders.data?.items ?? []),
              ].map((o) => ({ value: o.id, label: `${o.label} · ${o.supplier.name}` }))}
              className="w-full"
            />
          )}
          {order && (
            <FieldDescription className="flex flex-wrap items-center gap-2">
              {order.supplier.name} · to {order.location.name} · ordered{" "}
              {formatDate(order.orderedAt ?? order.orderDate)}
              <OrderStatusBadge status={order.status} />
            </FieldDescription>
          )}
          {submitted && orderProblem && <FieldError>{orderProblem}</FieldError>}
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
              disabled={!!receipt}
            />
            {submitted && supplierProblem && <FieldError>{supplierProblem}</FieldError>}
          </Field>
          <Field>
            <FieldLabel>Received at</FieldLabel>
            <Choice
              label="Received at"
              value={locationId}
              onChange={(v) => {
                setLocationId(v);
                onDirty(true);
              }}
              items={locations.map((l) => ({ value: l.id, label: l.name }))}
              className="w-full"
              disabled={!!receipt}
            />
          </Field>
        </div>
      )}

      {(!againstOrder || order) && (
        <Field>
          <FieldLabel>{againstOrder ? "Scan to find a line" : "Items"}</FieldLabel>
          <StockItemPicker onPick={onScan} />
        </Field>
      )}

      {lines.length > 0 && (
        <ul className="flex flex-col divide-y rounded-2xl border">
          {lines.map((line, i) => {
            const c = checks[i];
            return (
              <li key={line.variantId} className="flex flex-col gap-2 px-3 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="min-w-0 truncate text-sm font-medium">{line.label}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {line.outstanding !== undefined
                      ? `${line.outstanding} of ${line.ordered} ${line.unit.symbol} still expected`
                      : null}
                  </span>
                </div>
                <div className="flex flex-wrap items-end gap-2">
                  <LabeledQty label="Received">
                    <QuantityInput
                      id={`grn-received-${line.variantId}`}
                      value={line.received}
                      onChange={(v) => setLine(line.variantId, { received: v })}
                      unit={line.unit}
                      label={`Received of ${line.label}`}
                      invalid={submitted && !!c.problem}
                    />
                  </LabeledQty>
                  <LabeledQty label="Damaged">
                    <QuantityInput
                      value={line.damaged}
                      onChange={(v) => setLine(line.variantId, { damaged: v })}
                      unit={line.unit}
                      label={`Damaged of ${line.label}`}
                    />
                  </LabeledQty>
                  <LabeledQty label="Rejected">
                    <QuantityInput
                      value={line.rejected}
                      onChange={(v) => setLine(line.variantId, { rejected: v })}
                      unit={line.unit}
                      label={`Rejected of ${line.label}`}
                    />
                  </LabeledQty>
                  {canViewCost && (
                    <LabeledQty label={`Cost / ${line.unit.symbol}`}>
                      <PesoInput
                        value={line.cost}
                        onChange={(v) => setLine(line.variantId, { cost: v })}
                        label={`Cost per ${line.unit.symbol} of ${line.label}`}
                      />
                    </LabeledQty>
                  )}
                  <div className="flex min-w-24 flex-1 flex-col items-end text-sm">
                    <span className="text-xs text-muted-foreground">Accepted</span>
                    <span className="font-medium tabular-nums">
                      {c.problem && c.accepted < 0
                        ? "—"
                        : `${fromMilli(Math.max(c.accepted, 0), line.unit.precision)} ${line.unit.symbol}`}
                    </span>
                  </div>
                  {!againstOrder && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remove ${line.label}`}
                      onClick={() => {
                        setLines((prev) => prev.filter((l) => l.variantId !== line.variantId));
                        onDirty(true);
                      }}
                    >
                      <Trash2 />
                    </Button>
                  )}
                </div>
                {c.turnedAway > 0 && (
                  <Input
                    aria-label={`Why ${line.label} was turned away`}
                    placeholder="Why: crushed boxes, expired, wrong size…"
                    value={line.reason}
                    onChange={(e) => setLine(line.variantId, { reason: e.target.value })}
                    aria-invalid={submitted && !line.reason.trim()}
                  />
                )}
                {submitted && c.problem && <span className="text-xs text-destructive">{c.problem}</span>}
              </li>
            );
          })}
        </ul>
      )}
      {submitted && nothing && lines.length > 0 && <FieldError>{nothing}</FieldError>}

      <div className="grid gap-3 sm:grid-cols-[minmax(0,12rem)_1fr]">
        <Field>
          <FieldLabel htmlFor="grn-ref">Delivery reference</FieldLabel>
          <Input
            id="grn-ref"
            placeholder="DR or invoice no."
            maxLength={60}
            value={deliveryRef}
            onChange={(e) => {
              setDeliveryRef(e.target.value);
              onDirty(true);
            }}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="grn-notes">Notes</FieldLabel>
          <Textarea
            id="grn-notes"
            rows={1}
            maxLength={300}
            placeholder="Driver, condition of the delivery…"
            value={notes}
            onChange={(e) => {
              setNotes(e.target.value);
              onDirty(true);
            }}
          />
        </Field>
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button variant="outline" onClick={saveDraft} disabled={pending}>
          Save draft
        </Button>
        <Button
          onClick={() => {
            setSubmitted(true);
            if (!invalid) setConfirming(true);
          }}
          disabled={pending}
        >
          {pending ? <Spinner data-icon="inline-start" /> : <PackageCheck data-icon="inline-start" />}
          Confirm receipt
        </Button>
      </div>

      <ConfirmReceiptDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Add this delivery to stock?"
        location={location ?? "this location"}
        summary={summary}
        run={async (allow) => {
          const saved = await save();
          return confirm.mutateAsync({ id: saved.id, allow });
        }}
        onDone={(confirmed) => {
          toast.success(`${confirmed.label} confirmed. Stock is updated.`);
          onSaved(confirmed);
        }}
      />
    </div>
  );
}

function LabeledQty({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}

/**
 * "Adds to stock at Main store: …". Confirming more than an order still
 * expects is refused; an admin is then offered to accept it anyway.
 */
function ConfirmReceiptDialog({
  open,
  onOpenChange,
  title,
  location,
  summary,
  run,
  onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  location: string;
  summary: { accepted: string; turnedAway: string };
  run: (allowOverReceive: boolean) => Promise<GoodsReceipt>;
  onDone: (receipt: GoodsReceipt) => void;
}) {
  const { isAdmin } = usePurchasingAccess();
  const [over, setOver] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function go(allow: boolean) {
    setPending(true);
    try {
      const done = await run(allow);
      setOver(null);
      onOpenChange(false);
      onDone(done);
    } catch (e) {
      if (!allow && isAdmin && e instanceof ApiError && e.status === 409 && /admin can accept/i.test(e.message)) {
        setOver(e.message);
      } else {
        toast.error(errorText(e));
        onOpenChange(false);
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        if (!next) setOver(null);
        onOpenChange(next);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{over ? "More than was ordered" : title}</AlertDialogTitle>
          <AlertDialogDescription>
            {over ? (
              <>
                {over.replace(/ An admin can accept more than was ordered\.$/, "")} Accept the extra into stock anyway?
              </>
            ) : (
              <>
                {summary.accepted ? `Adds to stock at ${location}: ${summary.accepted}.` : "Nothing is added to stock."}
                {summary.turnedAway && ` Turned away, not stocked: ${summary.turnedAway}.`}
              </>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Back</AlertDialogCancel>
          <Button onClick={() => go(!!over)} disabled={pending}>
            {pending ? <Spinner data-icon="inline-start" /> : <PackageCheck data-icon="inline-start" />}
            {over ? "Accept anyway" : "Confirm"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function ReceiptDetail({ receipt, onEdit }: { receipt: GoodsReceipt; onEdit: () => void }) {
  const { canManage, canViewCost } = usePurchasingAccess();
  const confirm = usePurchasingAction((t, allow: boolean) => purchasingService.receipts.confirm(t, receipt.id, allow));
  const cancel = usePurchasingAction((t, id: string) => purchasingService.receipts.cancel(t, id));
  const [confirming, setConfirming] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const unitOf = (i: GoodsReceipt["items"][number]): Unit => ({
    id: "",
    name: i.unit,
    symbol: i.unit,
    precision: i.unitPrecision,
  });
  const turnedAway = receipt.items.some((i) => toMilli(i.quantityDamaged) + toMilli(i.quantityRejected) > 0);

  return (
    <div className="flex flex-col gap-5">
      <DetailList
        items={[
          { label: "Supplier", value: receipt.supplier.name },
          {
            label: "Purchase order",
            value: receipt.purchaseOrder ? (
              <Link
                href={`${ROUTES.purchaseOrders}?order=${receipt.purchaseOrder.id}`}
                className="font-mono underline-offset-4 hover:underline"
              >
                {receipt.purchaseOrder.label}
              </Link>
            ) : (
              "None"
            ),
          },
          { label: "Received at", value: receipt.location.name },
          { label: "Arrived", value: formatWhen(receipt.receivedAt) },
          { label: "Delivery reference", value: receipt.deliveryRef },
          ...(canViewCost ? [{ label: "Accepted value", value: formatCentavos(receipt.acceptedValue ?? 0) }] : []),
          ...(receipt.replacementFor
            ? [
                {
                  label: "Replaces",
                  value: (
                    <Link
                      href={`${ROUTES.purchaseReturns}?return=${receipt.replacementFor.id}`}
                      className="font-mono underline-offset-4 hover:underline"
                    >
                      {receipt.replacementFor.label}
                    </Link>
                  ),
                },
              ]
            : []),
          ...(receipt.notes ? [{ label: "Notes", value: receipt.notes, wide: true }] : []),
        ]}
      />

      <div className="overflow-x-auto rounded-2xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Item</TableHead>
              <TableHead className="text-right">Received</TableHead>
              <TableHead className="text-right">Accepted</TableHead>
              <TableHead className="text-right">Turned away</TableHead>
              {canViewCost && <TableHead className="hidden text-right sm:table-cell">Cost</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {receipt.items.map((i) => {
              const away = toMilli(i.quantityDamaged) + toMilli(i.quantityRejected);
              return (
                <TableRow key={i.id}>
                  <TableCell className="max-w-56">
                    <span className="block truncate font-medium">{i.label}</span>
                    {i.ordered && (
                      <span className="block text-xs text-muted-foreground">
                        Ordered {i.ordered} · {i.outstanding} still expected
                      </span>
                    )}
                    {away > 0 && i.rejectionReason && (
                      <span className="block text-xs text-destructive">{i.rejectionReason}</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {i.quantityReceived} {i.unit}
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{i.quantityAccepted}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {away > 0 ? (
                      <span className="text-destructive">
                        {toMilli(i.quantityDamaged) > 0 && `${i.quantityDamaged} damaged`}
                        {toMilli(i.quantityDamaged) > 0 && toMilli(i.quantityRejected) > 0 && ", "}
                        {toMilli(i.quantityRejected) > 0 && `${i.quantityRejected} rejected`}
                      </span>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  {canViewCost && (
                    <TableCell className="hidden text-right tabular-nums sm:table-cell">
                      {i.unitCost == null ? "—" : formatCentavos(i.unitCost)}
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <Timeline
        steps={[
          { label: "Counted", by: receipt.receivedBy, at: receipt.createdAt },
          { label: "Confirmed into stock", by: receipt.confirmedBy, at: receipt.confirmedAt },
        ]}
      />

      {canManage && (
        <div className="flex flex-wrap justify-end gap-2">
          {receipt.status === "DRAFT" && (
            <>
              <Button variant="outline" onClick={() => setCancelling(true)} disabled={cancel.isPending}>
                <X data-icon="inline-start" /> Cancel receipt
              </Button>
              <Button variant="outline" onClick={onEdit}>
                <Pencil data-icon="inline-start" /> Edit
              </Button>
              <Button onClick={() => setConfirming(true)}>
                <PackageCheck data-icon="inline-start" /> Confirm receipt
              </Button>
            </>
          )}
          {receipt.status === "CONFIRMED" && (
            <Button
              variant="outline"
              render={<Link href={`${ROUTES.purchaseReturns}?return=new&receipt=${receipt.id}`} />}
              nativeButton={false}
            >
              <Undo2 data-icon="inline-start" /> {turnedAway ? "Return turned-away goods" : "Return goods"}
            </Button>
          )}
        </div>
      )}

      <ConfirmReceiptDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Confirm ${receipt.label}?`}
        location={receipt.location.name}
        summary={{
          accepted: listOf(
            receipt.items.map((i) => ({ label: i.label, unit: unitOf(i), milli: toMilli(i.quantityAccepted) })),
          ),
          turnedAway: listOf(
            receipt.items.map((i) => ({
              label: i.label,
              unit: unitOf(i),
              milli: toMilli(i.quantityDamaged) + toMilli(i.quantityRejected),
            })),
          ),
        }}
        run={(allow) => confirm.mutateAsync(allow)}
        onDone={(r) => toast.success(`${r.label} confirmed. Stock is updated.`)}
      />

      <AlertDialog open={cancelling} onOpenChange={setCancelling}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel {receipt.label}?</AlertDialogTitle>
            <AlertDialogDescription>It was never confirmed, so stock doesn&apos;t change.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Back</AlertDialogCancel>
            <Button
              variant="destructive"
              onClick={() => {
                setCancelling(false);
                cancel.mutate(receipt.id, {
                  onSuccess: (r) => toast.success(`${r.label} cancelled.`),
                  onError: (e) => toast.error(errorText(e)),
                });
              }}
            >
              Cancel receipt
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
