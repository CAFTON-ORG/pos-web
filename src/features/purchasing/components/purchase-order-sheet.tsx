"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Ban, Copy, PackageCheck, Pencil, Send, Trash2, X } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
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
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { DetailList, RecordSheet } from "@/components/shared/records/record-sheet";
import { ROUTES } from "@/constants/routes";
import { useCurrentLocation } from "@/features/locations/hooks/use-current-location";
import { StockItemPicker, type StockItem } from "@/features/products/components/stock-item-picker";
import { centavosToPesos, formatCentavos, pesosToCentavos } from "@/features/products/lib/format";
import { quantityError, stockValue, toMilli } from "@/features/products/lib/quantity";
import { ApiError } from "@/lib/api/client";
import {
  usePurchasingAccess,
  usePurchasingAction,
  usePurchasingDoc,
  useReceivingLocationId,
} from "../hooks/use-purchasing";
import { purchasingService } from "../services/purchasing.service";
import { INVOICE_STATUS_LABELS, RETURN_STATUS_LABELS, type PurchaseOrder, type PurchaseOrderInput } from "../types";
import {
  ALL,
  Choice,
  errorText,
  formatDate,
  OrderStatusBadge,
  PesoInput,
  pesosProblem,
  QuantityInput,
  ReceiptStatusBadge,
  SheetSection,
  SupplierSelect,
  Timeline,
  toDateInput,
} from "./purchasing-ui";

type DraftLine = { item: StockItem; quantity: string; cost: string };

/** An order's line as a picker item, for editing or duplicating. */
const lineItem = (i: PurchaseOrder["items"][number]): StockItem => ({
  variantId: i.variantId,
  productName: i.label,
  variantName: null,
  unit: { id: "", name: i.unit, symbol: i.unit, precision: i.unitPrecision },
  onHand: "",
  cost: i.unitCost ?? null,
});

/**
 * One purchase order, from `?order=` (or `?order=new`). A draft is edited
 * here; "Mark as ordered" sends it; Receive opens Goods Received pre-filled;
 * Close short drops what's still outstanding. `defaultSupplierId` pre-fills a
 * new order (the list's supplier filter).
 */
export function PurchaseOrderSheet({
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
  const { data: order, error, isLoading } = usePurchasingDoc("orders", adding ? null : id);
  const [editing, setEditing] = useState(false);
  const [dirty, setDirty] = useState(false);
  const missing = !!id && !adding && error instanceof ApiError && error.status === 404;

  useEffect(() => {
    if (!missing) return;
    toast.error("That purchase order doesn't exist.");
    onClose();
  }, [missing, onClose]);

  const close = () => {
    setEditing(false);
    setDirty(false);
    onClose();
  };
  const showForm = adding || (editing && order?.status === "DRAFT");

  return (
    <RecordSheet
      wide
      open={!!id && !missing}
      onClose={close}
      dirty={showForm && dirty}
      title={adding ? "New purchase order" : (order?.label ?? "Purchase order")}
      description={
        order && !adding ? (
          <span className="flex flex-wrap items-center gap-2">
            {order.supplier.name} · to {order.location.name}
            <OrderStatusBadge status={order.status} />
          </span>
        ) : (
          "Nothing is expected until you mark it as ordered."
        )
      }
    >
      {showForm ? (
        <OrderForm
          key={order?.id ?? "new"}
          order={adding ? null : order!}
          defaultSupplierId={defaultSupplierId}
          onDirty={setDirty}
          onDone={(saved) => {
            setEditing(false);
            setDirty(false);
            if (adding) onOpen(saved.id);
          }}
          onCancel={() => (adding ? close() : (setEditing(false), setDirty(false)))}
        />
      ) : order ? (
        <OrderDetail order={order} onEdit={() => setEditing(true)} onOpen={onOpen} />
      ) : isLoading ? (
        <div className="flex flex-col gap-3" aria-busy aria-label="Loading purchase order">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-32 w-full rounded-2xl" />
        </div>
      ) : null}
    </RecordSheet>
  );
}

function OrderForm({
  order,
  defaultSupplierId,
  onDirty,
  onDone,
  onCancel,
}: {
  order: PurchaseOrder | null;
  defaultSupplierId?: string;
  onDirty: (dirty: boolean) => void;
  onDone: (saved: PurchaseOrder) => void;
  onCancel: () => void;
}) {
  const { canViewCost } = usePurchasingAccess();
  const { locations, current } = useCurrentLocation();
  const create = usePurchasingAction((t, input: PurchaseOrderInput) => purchasingService.orders.create(t, input));
  const update = usePurchasingAction((t, v: { id: string; input: Partial<PurchaseOrderInput> }) =>
    purchasingService.orders.update(t, v.id, v.input),
  );
  const [supplierId, setSupplierId] = useState(
    order?.supplier.id ?? (defaultSupplierId !== ALL ? defaultSupplierId : "") ?? "",
  );
  const receiving = useReceivingLocationId();
  const [locationId, setLocationId] = useState(order?.location.id ?? receiving ?? current?.id ?? "");
  const [expected, setExpected] = useState(toDateInput(order?.expectedDate));
  const [notes, setNotes] = useState(order?.notes ?? "");
  const [lines, setLines] = useState<DraftLine[]>(
    order?.items.map((i) => ({ item: lineItem(i), quantity: i.quantityOrdered, cost: centavosToPesos(i.unitCost) })) ??
      [],
  );
  const [submitted, setSubmitted] = useState(false);
  const pending = create.isPending || update.isPending;

  const touch =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      onDirty(true);
    };
  const setLine = (i: number, patch: Partial<DraftLine>) => {
    setLines((prev) => prev.map((l, j) => (j === i ? { ...l, ...patch } : l)));
    onDirty(true);
  };

  const problems = lines.map(
    (l) => quantityError(l.quantity, l.item.unit, { allowZero: false }) ?? (canViewCost ? pesosProblem(l.cost) : null),
  );
  const subtotal = lines.reduce((sum, l, i) => {
    const cost = pesosToCentavos(l.cost);
    return problems[i] || cost === null ? sum : sum + stockValue(l.quantity, cost);
  }, 0);

  function save() {
    setSubmitted(true);
    if (!supplierId || lines.length === 0 || problems.some(Boolean)) return;
    const payload: PurchaseOrderInput = {
      supplierId,
      locationId: locationId || undefined,
      expectedDate: expected || null,
      notes: notes.trim() || null,
      lines: lines.map((l) => ({
        variantId: l.item.variantId,
        quantity: l.quantity.trim(),
        ...(canViewCost && { unitCost: pesosToCentavos(l.cost) }),
      })),
    };
    const done = {
      onSuccess: (saved: PurchaseOrder) => {
        toast.success(`${saved.label} saved as a draft.`);
        onDone(saved);
      },
      onError: (e: unknown) => toast.error(errorText(e)),
    };
    if (order) update.mutate({ id: order.id, input: payload }, done);
    else create.mutate(payload, done);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Field>
          <FieldLabel>Supplier</FieldLabel>
          <SupplierSelect value={supplierId} onChange={touch(setSupplierId)} className="w-full" />
          {submitted && !supplierId && <FieldError>Choose who you&apos;re ordering from.</FieldError>}
        </Field>
        <Field>
          <FieldLabel>Deliver to</FieldLabel>
          <Choice
            label="Deliver to"
            value={locationId}
            onChange={touch(setLocationId)}
            items={locations.map((l) => ({ value: l.id, label: l.name }))}
            className="w-full"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="po-expected">Expected</FieldLabel>
          <Input id="po-expected" type="date" value={expected} onChange={(e) => touch(setExpected)(e.target.value)} />
        </Field>
      </div>

      <Field>
        <FieldLabel>Items</FieldLabel>
        <StockItemPicker
          onPick={(item) => {
            if (lines.some((l) => l.item.variantId === item.variantId)) {
              toast.info(`${item.productName} is already on the order.`);
              return;
            }
            setLines((prev) => [...prev, { item, quantity: "", cost: centavosToPesos(item.cost) }]);
            onDirty(true);
          }}
        />
        {submitted && lines.length === 0 && <FieldError>Add at least one item.</FieldError>}
      </Field>

      {lines.length > 0 && (
        <ul className="flex flex-col divide-y rounded-2xl border">
          {lines.map((line, i) => {
            const cost = pesosToCentavos(line.cost);
            const total = !problems[i] && cost !== null ? stockValue(line.quantity, cost) : null;
            return (
              <li key={line.item.variantId} className="flex flex-wrap items-start gap-3 px-3 py-2">
                <div className="flex min-w-40 flex-1 flex-col">
                  <span className="truncate text-sm font-medium">
                    {line.item.productName}
                    {line.item.variantName && ` ${line.item.variantName}`}
                  </span>
                  {line.item.onHand && (
                    <span className="text-xs text-muted-foreground">
                      {line.item.onHand} {line.item.unit.symbol} on hand
                    </span>
                  )}
                  {submitted && problems[i] && <span className="text-xs text-destructive">{problems[i]}</span>}
                </div>
                <QuantityInput
                  value={line.quantity}
                  onChange={(v) => setLine(i, { quantity: v })}
                  unit={line.item.unit}
                  label={`Quantity of ${line.item.productName}`}
                  invalid={submitted && !!problems[i]}
                />
                {canViewCost && (
                  <PesoInput
                    value={line.cost}
                    onChange={(v) => setLine(i, { cost: v })}
                    label={`Cost per ${line.item.unit.symbol} of ${line.item.productName}`}
                    placeholder="Cost"
                  />
                )}
                {canViewCost && (
                  <span className="w-24 pt-2 text-right text-sm tabular-nums">
                    {total === null ? "—" : formatCentavos(total)}
                  </span>
                )}
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remove ${line.item.productName}`}
                  onClick={() => {
                    setLines((prev) => prev.filter((_, j) => j !== i));
                    onDirty(true);
                  }}
                >
                  <Trash2 />
                </Button>
              </li>
            );
          })}
        </ul>
      )}

      <Field>
        <FieldLabel htmlFor="po-notes">Notes</FieldLabel>
        <Textarea
          id="po-notes"
          rows={2}
          placeholder="Terms agreed, contact person, delivery instructions…"
          value={notes}
          onChange={(e) => touch(setNotes)(e.target.value)}
        />
      </Field>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm text-muted-foreground">
          {lines.length} {lines.length === 1 ? "item" : "items"}
          {canViewCost && subtotal > 0 && <> · {formatCentavos(subtotal)}</>}
        </span>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button onClick={save} disabled={pending}>
            {pending && <Spinner data-icon="inline-start" />}
            Save draft
          </Button>
        </div>
      </div>
    </div>
  );
}

type Confirming = "order" | "cancel" | "close" | null;

function OrderDetail({
  order,
  onEdit,
  onOpen,
}: {
  order: PurchaseOrder;
  onEdit: () => void;
  onOpen: (id: string) => void;
}) {
  const { canManage, canViewCost } = usePurchasingAccess();
  const [confirming, setConfirming] = useState<Confirming>(null);
  const markOrdered = usePurchasingAction((t, id: string) => purchasingService.orders.order(t, id));
  const cancel = usePurchasingAction((t, id: string) => purchasingService.orders.cancel(t, id));
  const close = usePurchasingAction((t, id: string) => purchasingService.orders.close(t, id));
  const duplicate = usePurchasingAction((t, input: PurchaseOrderInput) => purchasingService.orders.create(t, input));
  const open = order.status === "ORDERED" || order.status === "PARTIALLY_RECEIVED";
  const busy = markOrdered.isPending || cancel.isPending || close.isPending || duplicate.isPending;

  const copy = {
    order: {
      title: `Mark ${order.label} as ordered?`,
      body: `Do this once it's been sent to ${order.supplier.name}. Its goods are expected from then on, and it can't be edited.`,
      action: "Mark as ordered",
      run: markOrdered,
      done: (o: PurchaseOrder) => `${o.label} is on order.`,
    },
    cancel: {
      title: `Cancel ${order.label}?`,
      body: "Nothing has arrived for it, so stock doesn't change.",
      action: "Cancel order",
      run: cancel,
      done: (o: PurchaseOrder) => `${o.label} cancelled.`,
    },
    close: {
      title: `Close ${order.label} short?`,
      body: "What's still outstanding is no longer expected. Goods already received stay in stock.",
      action: "Close short",
      run: close,
      done: (o: PurchaseOrder) => `${o.label} closed.`,
    },
  };

  return (
    <div className="flex flex-col gap-5">
      <DetailList
        items={[
          { label: "Supplier", value: order.supplier.name },
          { label: "Deliver to", value: order.location.name },
          { label: "Order date", value: formatDate(order.orderDate) },
          { label: "Expected", value: order.expectedDate ? formatDate(order.expectedDate) : null },
          ...(order.notes ? [{ label: "Notes", value: order.notes, wide: true }] : []),
        ]}
      />

      <div className="overflow-x-auto rounded-2xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Item</TableHead>
              <TableHead className="text-right">Ordered</TableHead>
              <TableHead className="text-right">Received</TableHead>
              <TableHead className="hidden text-right sm:table-cell">Turned away</TableHead>
              <TableHead className="text-right">Outstanding</TableHead>
              {canViewCost && <TableHead className="hidden text-right sm:table-cell">Cost</TableHead>}
              {canViewCost && <TableHead className="text-right">Total</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {order.items.map((i) => (
              <TableRow key={i.id}>
                <TableCell className="max-w-48">
                  <span className="block truncate font-medium">{i.label}</span>
                  {i.sku && <span className="block text-xs text-muted-foreground">{i.sku}</span>}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {i.quantityOrdered} {i.unit}
                </TableCell>
                <TableCell className="text-right tabular-nums">{i.quantityReceived}</TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">
                  {toMilli(i.quantityRejected) > 0 ? (
                    <span className="text-destructive">{i.quantityRejected}</span>
                  ) : (
                    "—"
                  )}
                </TableCell>
                <TableCell className="text-right font-medium tabular-nums">
                  {toMilli(i.outstanding) > 0 ? i.outstanding : "—"}
                </TableCell>
                {canViewCost && (
                  <TableCell className="hidden text-right tabular-nums sm:table-cell">
                    {i.unitCost == null ? "—" : formatCentavos(i.unitCost)}
                  </TableCell>
                )}
                {canViewCost && (
                  <TableCell className="text-right tabular-nums">
                    {i.lineTotal == null ? "—" : formatCentavos(i.lineTotal)}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
          {canViewCost && (
            <TableFooter>
              <TableRow>
                <TableCell colSpan={4} className="sm:hidden">
                  Total
                </TableCell>
                <TableCell colSpan={6} className="hidden sm:table-cell">
                  Total
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatCentavos(order.subtotal ?? 0)}</TableCell>
              </TableRow>
            </TableFooter>
          )}
        </Table>
      </div>

      {order.receipts.length > 0 && (
        <SheetSection title="Goods received">
          <ul className="flex flex-col gap-1 text-sm">
            {order.receipts.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-2">
                <Link
                  href={`${ROUTES.goodsReceipts}?receipt=${r.id}`}
                  className="font-mono underline-offset-4 hover:underline"
                >
                  {r.label}
                </Link>
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                  {formatDate(r.receivedAt)} <ReceiptStatusBadge status={r.status} />
                </span>
              </li>
            ))}
          </ul>
        </SheetSection>
      )}
      {(order.invoices?.length ?? 0) > 0 && (
        <SheetSection title="Invoices">
          <ul className="flex flex-col gap-1 text-sm">
            {order.invoices!.map((inv) => (
              <li key={inv.id} className="flex items-center justify-between gap-2">
                <Link
                  href={`${ROUTES.supplierInvoices}?invoice=${inv.id}`}
                  className="underline-offset-4 hover:underline"
                >
                  {inv.invoiceNo}
                </Link>
                <span className="text-xs text-muted-foreground">
                  {formatCentavos(inv.total)} · {INVOICE_STATUS_LABELS[inv.status]}
                </span>
              </li>
            ))}
          </ul>
        </SheetSection>
      )}
      {(order.returns?.length ?? 0) > 0 && (
        <SheetSection title="Returns">
          <ul className="flex flex-col gap-1 text-sm">
            {order.returns!.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-2">
                <Link
                  href={`${ROUTES.purchaseReturns}?return=${r.id}`}
                  className="font-mono underline-offset-4 hover:underline"
                >
                  {r.label}
                </Link>
                <span className="text-xs text-muted-foreground">{RETURN_STATUS_LABELS[r.status]}</span>
              </li>
            ))}
          </ul>
        </SheetSection>
      )}

      <Timeline
        steps={[
          { label: "Drafted", by: order.createdBy, at: order.createdAt },
          { label: "Ordered", by: order.orderedBy, at: order.orderedAt },
          { label: order.status === "CANCELLED" ? "Cancelled" : "Closed", by: order.closedBy, at: order.closedAt },
        ]}
      />

      {canManage && (
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            variant="ghost"
            disabled={busy}
            onClick={() =>
              duplicate.mutate(
                {
                  supplierId: order.supplier.id,
                  locationId: order.location.id,
                  expectedDate: null,
                  notes: order.notes,
                  lines: order.items.map((i) => ({
                    variantId: i.variantId,
                    quantity: i.quantityOrdered,
                    ...(canViewCost && { unitCost: i.unitCost ?? null }),
                  })),
                },
                {
                  onSuccess: (o) => {
                    toast.success(`Copied to ${o.label}, a new draft.`);
                    onOpen(o.id);
                  },
                  onError: (e) => toast.error(errorText(e)),
                },
              )
            }
          >
            {duplicate.isPending ? <Spinner data-icon="inline-start" /> : <Copy data-icon="inline-start" />}
            Duplicate
          </Button>
          {(order.status === "DRAFT" || order.status === "ORDERED") && (
            <Button variant="outline" disabled={busy} onClick={() => setConfirming("cancel")}>
              <X data-icon="inline-start" /> Cancel order
            </Button>
          )}
          {(order.status === "PARTIALLY_RECEIVED" || order.status === "RECEIVED") && (
            <Button variant="outline" disabled={busy} onClick={() => setConfirming("close")}>
              <Ban data-icon="inline-start" /> {order.status === "RECEIVED" ? "Close" : "Close short"}
            </Button>
          )}
          {order.status === "DRAFT" && (
            <>
              <Button variant="outline" disabled={busy} onClick={onEdit}>
                <Pencil data-icon="inline-start" /> Edit
              </Button>
              <Button disabled={busy} onClick={() => setConfirming("order")}>
                {markOrdered.isPending ? <Spinner data-icon="inline-start" /> : <Send data-icon="inline-start" />}
                Mark as ordered
              </Button>
            </>
          )}
          {open && (
            <Button render={<Link href={`${ROUTES.goodsReceipts}?receipt=new&po=${order.id}`} />} nativeButton={false}>
              <PackageCheck data-icon="inline-start" /> Receive
            </Button>
          )}
        </div>
      )}

      <AlertDialog open={!!confirming} onOpenChange={(o) => !o && setConfirming(null)}>
        {confirming && (
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{copy[confirming].title}</AlertDialogTitle>
              <AlertDialogDescription>{copy[confirming].body}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Back</AlertDialogCancel>
              <AlertDialogAction
                variant={confirming === "order" ? "default" : "destructive"}
                onClick={() => {
                  const step = copy[confirming];
                  setConfirming(null);
                  step.run.mutate(order.id, {
                    onSuccess: (o) => toast.success(step.done(o)),
                    onError: (e) => toast.error(errorText(e)),
                  });
                }}
              >
                {copy[confirming].action}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </div>
  );
}
