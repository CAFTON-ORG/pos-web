"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowRight, PackageCheck, Pencil, Send, Trash2, X } from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { RecordSheet } from "@/components/shared/records/record-sheet";
import { useCurrentLocation } from "@/features/locations/hooks/use-current-location";
import { StockItemPicker, type StockItem } from "@/features/products/components/stock-item-picker";
import { quantityError, toMilli } from "@/features/products/lib/quantity";
import { ApiError } from "@/lib/api/client";
import { useTransfer, useTransferActions } from "../hooks/use-inventory";
import { TRANSFER_STATUS_LABELS, type StockTransfer } from "../types";

const errorText = (e: unknown) => (e instanceof ApiError ? e.message : "Something went wrong. Try again.");
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString() : null);

type DraftLine = { item: StockItem; quantity: string };

/**
 * One transfer, from `?transfer=` (or `?transfer=new`). A draft is edited
 * here (from, to, items, note) and moves nothing; Dispatch takes the stock out
 * of the source; Receive records what arrived, asking why for anything short.
 */
export function TransferSheet({
  id,
  onClose,
  onCreated,
}: {
  id: string | null;
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const adding = id === "new";
  const { data: transfer, error, isLoading } = useTransfer(adding ? null : id);
  const [editing, setEditing] = useState(false);
  const missing = !!id && !adding && error instanceof ApiError && error.status === 404;

  useEffect(() => {
    if (!missing) return;
    toast.error("That transfer doesn't exist.");
    onClose();
  }, [missing, onClose]);

  const close = () => {
    setEditing(false);
    onClose();
  };

  const title = adding ? "New transfer" : (transfer?.label ?? "Transfer");
  const showForm = adding || (editing && transfer?.status === "DRAFT");

  return (
    <RecordSheet
      open={!!id && !missing}
      onClose={close}
      title={title}
      description={
        transfer && !adding ? (
          <span className="flex flex-wrap items-center gap-2">
            {transfer.from.name} <ArrowRight className="size-3.5" /> {transfer.to.name}
            <StatusBadge status={transfer.status} />
          </span>
        ) : (
          "Stock stays where it is until you dispatch."
        )
      }
    >
      {showForm ? (
        <TransferForm
          key={transfer?.id ?? "new"}
          transfer={adding ? null : transfer!}
          onDone={(saved) => {
            setEditing(false);
            if (adding) onCreated(saved.id);
          }}
          onCancel={() => (adding ? close() : setEditing(false))}
        />
      ) : transfer ? (
        <TransferDetail transfer={transfer} onEdit={() => setEditing(true)} />
      ) : isLoading ? (
        <div className="flex flex-col gap-3" aria-busy aria-label="Loading transfer">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-24 w-full rounded-2xl" />
        </div>
      ) : null}
    </RecordSheet>
  );
}

export function StatusBadge({ status }: { status: StockTransfer["status"] }) {
  const variant =
    status === "PARTIALLY_RECEIVED"
      ? "destructive"
      : status === "DISPATCHED"
        ? "default"
        : status === "DRAFT"
          ? "outline"
          : "secondary";
  return <Badge variant={variant}>{TRANSFER_STATUS_LABELS[status]}</Badge>;
}

/** Create a draft, or change one: where from and to, which items, a note. */
function TransferForm({
  transfer,
  onDone,
  onCancel,
}: {
  transfer: StockTransfer | null;
  onDone: (saved: StockTransfer) => void;
  onCancel: () => void;
}) {
  const { locations, current } = useCurrentLocation();
  const { create, update } = useTransferActions();
  const [fromId, setFromId] = useState(transfer?.from.id ?? current?.id ?? "");
  const [toId, setToId] = useState(transfer?.to.id ?? locations.find((l) => l.id !== (current?.id ?? ""))?.id ?? "");
  const [note, setNote] = useState(transfer?.note ?? "");
  const [lines, setLines] = useState<DraftLine[]>(
    transfer?.items.map((i) => ({
      item: {
        variantId: i.variantId,
        productName: i.label,
        variantName: null,
        unit: { id: "", name: i.unit, symbol: i.unit, precision: i.unitPrecision },
        onHand: "",
        cost: null,
      },
      quantity: i.quantitySent,
    })) ?? [],
  );
  const [submitted, setSubmitted] = useState(false);
  const pending = create.isPending || update.isPending;

  const problems = lines.map((l) => quantityError(l.quantity, l.item.unit, { allowZero: false }));
  const placeProblem =
    !fromId || !toId ? "Choose where it's from and where it goes." : fromId === toId ? "Send it somewhere else." : null;
  const items = locations.map((l) => ({ value: l.id, label: l.name }));

  function save() {
    setSubmitted(true);
    if (placeProblem || lines.length === 0 || problems.some(Boolean)) return;
    const payload = {
      toLocationId: toId,
      note: note.trim() || null,
      lines: lines.map((l) => ({ variantId: l.item.variantId, quantity: l.quantity.trim() })),
    };
    const done = {
      onSuccess: (saved: StockTransfer) => (toast.success(`${saved.label} saved as a draft.`), onDone(saved)),
      onError: (e: unknown) => toast.error(errorText(e)),
    };
    if (transfer) update.mutate({ id: transfer.id, input: payload }, done);
    else create.mutate({ ...payload, fromLocationId: fromId }, done);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>From</FieldLabel>
          <Select items={items} value={fromId} onValueChange={(v) => v && setFromId(v)} disabled={!!transfer}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Choose a location" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {items.map((i) => (
                  <SelectItem key={i.value} value={i.value}>
                    {i.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel>To</FieldLabel>
          <Select items={items} value={toId} onValueChange={(v) => v && setToId(v)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Choose a location" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {items
                  .filter((i) => i.value !== fromId)
                  .map((i) => (
                    <SelectItem key={i.value} value={i.value}>
                      {i.label}
                    </SelectItem>
                  ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
      </div>
      {submitted && placeProblem && <FieldError>{placeProblem}</FieldError>}

      <Field>
        <FieldLabel>Items</FieldLabel>
        <StockItemPicker
          onPick={(item) =>
            setLines((prev) =>
              prev.some((l) => l.item.variantId === item.variantId) ? prev : [...prev, { item, quantity: "" }],
            )
          }
        />
        {submitted && lines.length === 0 && <FieldError>Add at least one item.</FieldError>}
      </Field>

      {lines.length > 0 && (
        <ul className="flex flex-col divide-y rounded-2xl border">
          {lines.map((line, i) => (
            <li key={line.item.variantId} className="flex items-start gap-3 px-3 py-2">
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">
                  {line.item.productName}
                  {line.item.variantName && ` ${line.item.variantName}`}
                </span>
                {line.item.onHand && (
                  <span className="text-xs text-muted-foreground">
                    {line.item.onHand} {line.item.unit.symbol} on hand here
                  </span>
                )}
                {submitted && problems[i] && <span className="text-xs text-destructive">{problems[i]}</span>}
              </div>
              <InputGroup className="w-32">
                <InputGroupInput
                  inputMode="decimal"
                  aria-label={`Quantity of ${line.item.productName}`}
                  value={line.quantity}
                  onChange={(e) =>
                    setLines((prev) => prev.map((l, j) => (j === i ? { ...l, quantity: e.target.value } : l)))
                  }
                  aria-invalid={submitted && !!problems[i]}
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupText>{line.item.unit.symbol}</InputGroupText>
                </InputGroupAddon>
              </InputGroup>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove ${line.item.productName}`}
                onClick={() => setLines((prev) => prev.filter((_, j) => j !== i))}
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <Field>
        <FieldLabel htmlFor="transfer-note">Note</FieldLabel>
        <Textarea
          id="transfer-note"
          rows={2}
          placeholder="Weekly top-up, driver, plate number…"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </Field>

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={save} disabled={pending}>
          {pending && <Spinner data-icon="inline-start" />}
          Save draft
        </Button>
      </div>
    </div>
  );
}

/** A saved transfer: its lines, what happened when, and the next step. */
function TransferDetail({ transfer, onEdit }: { transfer: StockTransfer; onEdit: () => void }) {
  const { dispatch, cancel } = useTransferActions();
  const [confirming, setConfirming] = useState<"dispatch" | "cancel" | null>(null);
  const [receiving, setReceiving] = useState(false);

  return (
    <div className="flex flex-col gap-5">
      {receiving ? (
        <ReceiveForm transfer={transfer} onDone={() => setReceiving(false)} />
      ) : (
        <>
          <ul className="flex flex-col divide-y rounded-2xl border">
            {transfer.items.map((item) => {
              const short =
                item.quantityReceived !== null && toMilli(item.quantityReceived) < toMilli(item.quantitySent);
              return (
                <li key={item.id} className="flex flex-col gap-0.5 px-3 py-2 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="min-w-0 truncate font-medium">{item.label}</span>
                    <span className="shrink-0 tabular-nums">
                      {item.quantityReceived !== null && item.quantityReceived !== item.quantitySent && (
                        <span className="text-destructive">{item.quantityReceived} of </span>
                      )}
                      {item.quantitySent} {item.unit}
                    </span>
                  </div>
                  {short && <span className="text-xs text-destructive">Short: {item.discrepancyReason}</span>}
                </li>
              );
            })}
          </ul>

          {transfer.note && <p className="text-sm whitespace-pre-line text-muted-foreground">{transfer.note}</p>}

          <ol className="flex flex-col gap-1 text-xs text-muted-foreground">
            <li>
              Drafted by {transfer.createdBy.name}, {when(transfer.createdAt)}
            </li>
            {transfer.dispatchedAt && (
              <li>
                Dispatched by {transfer.dispatchedBy?.name}, {when(transfer.dispatchedAt)}
              </li>
            )}
            {transfer.receivedAt && (
              <li>
                Received by {transfer.receivedBy?.name}, {when(transfer.receivedAt)}
              </li>
            )}
          </ol>

          <div className="flex flex-wrap justify-end gap-2">
            {transfer.status === "DRAFT" && (
              <>
                <Button variant="outline" onClick={() => setConfirming("cancel")}>
                  <X data-icon="inline-start" /> Cancel transfer
                </Button>
                <Button variant="outline" onClick={onEdit}>
                  <Pencil data-icon="inline-start" /> Edit
                </Button>
                <Button onClick={() => setConfirming("dispatch")} disabled={dispatch.isPending}>
                  {dispatch.isPending ? <Spinner data-icon="inline-start" /> : <Send data-icon="inline-start" />}
                  Dispatch
                </Button>
              </>
            )}
            {transfer.status === "DISPATCHED" && (
              <Button onClick={() => setReceiving(true)}>
                <PackageCheck data-icon="inline-start" /> Receive
              </Button>
            )}
          </div>
        </>
      )}

      <AlertDialog open={!!confirming} onOpenChange={(open) => !open && setConfirming(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirming === "dispatch" ? `Dispatch ${transfer.label}?` : `Cancel ${transfer.label}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirming === "dispatch"
                ? `The stock leaves ${transfer.from.name} now. It's added at ${transfer.to.name} when it's received there.`
                : "Nothing has moved yet, so nothing changes in stock."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Back</AlertDialogCancel>
            <AlertDialogAction
              variant={confirming === "cancel" ? "destructive" : "default"}
              onClick={() => {
                const action = confirming === "dispatch" ? dispatch : cancel;
                setConfirming(null);
                action.mutate(transfer.id, {
                  onSuccess: (t) =>
                    toast.success(confirming === "dispatch" ? `${t.label} is on its way.` : `${t.label} cancelled.`),
                  onError: (e) => toast.error(errorText(e)),
                });
              }}
            >
              {confirming === "dispatch" ? "Dispatch" : "Cancel transfer"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/** What arrived, line by line: everything by default; less than sent needs a reason. */
function ReceiveForm({ transfer, onDone }: { transfer: StockTransfer; onDone: () => void }) {
  const { receive } = useTransferActions();
  const [got, setGot] = useState(() => Object.fromEntries(transfer.items.map((i) => [i.id, i.quantitySent])));
  const [why, setWhy] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const rows = transfer.items.map((item) => {
    const unit = { id: "", name: item.unit, symbol: item.unit, precision: item.unitPrecision };
    const value = got[item.id] ?? "";
    let problem = quantityError(value, unit);
    if (!problem && toMilli(value) > toMilli(item.quantitySent)) problem = `At most ${item.quantitySent} was sent.`;
    const short = !problem && toMilli(value) < toMilli(item.quantitySent);
    return { item, value, problem, short, reasonMissing: short && !why[item.id]?.trim() };
  });

  function submit() {
    setSubmitted(true);
    if (rows.some((r) => r.problem || r.reasonMissing)) return;
    receive.mutate(
      {
        id: transfer.id,
        input: {
          lines: rows.map((r) => ({
            itemId: r.item.id,
            quantityReceived: r.value.trim(),
            discrepancyReason: r.short ? why[r.item.id].trim() : null,
          })),
        },
      },
      {
        onSuccess: (t) => {
          toast.success(t.status === "RECEIVED" ? `${t.label} received in full.` : `${t.label} received short.`);
          onDone();
        },
        onError: (e) => toast.error(errorText(e)),
      },
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        Enter what arrived at {transfer.to.name}. Only that is added to stock there.
      </p>
      <ul className="flex flex-col divide-y rounded-2xl border">
        {rows.map(({ item, value, problem, short, reasonMissing }) => (
          <li key={item.id} className="flex flex-col gap-2 px-3 py-2">
            <div className="flex items-center gap-3">
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">{item.label}</span>
                <span className="text-xs text-muted-foreground">
                  {item.quantitySent} {item.unit} sent
                </span>
              </div>
              <InputGroup className="w-32">
                <InputGroupInput
                  inputMode="decimal"
                  aria-label={`Received of ${item.label}`}
                  value={value}
                  onChange={(e) => setGot((prev) => ({ ...prev, [item.id]: e.target.value }))}
                  aria-invalid={submitted && !!problem}
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupText>{item.unit}</InputGroupText>
                </InputGroupAddon>
              </InputGroup>
            </div>
            {submitted && problem && <span className="text-xs text-destructive">{problem}</span>}
            {short && (
              <Input
                aria-label={`Why ${item.label} arrived short`}
                placeholder="Why less arrived: broken, missing from the truck…"
                value={why[item.id] ?? ""}
                onChange={(e) => setWhy((prev) => ({ ...prev, [item.id]: e.target.value }))}
                aria-invalid={submitted && reasonMissing}
              />
            )}
          </li>
        ))}
      </ul>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onDone}>
          Back
        </Button>
        <Button onClick={submit} disabled={receive.isPending}>
          {receive.isPending ? <Spinner data-icon="inline-start" /> : <PackageCheck data-icon="inline-start" />}
          Confirm receipt
        </Button>
      </div>
    </div>
  );
}
