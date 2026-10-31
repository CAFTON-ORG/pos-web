"use client";

import { useState } from "react";
import { toast } from "sonner";
import { PackagePlus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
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
import { ApiError } from "@/lib/api/client";
import { useCatalogAccess } from "../hooks/use-catalog-access";
import { useReceiveDelivery } from "../hooks/use-product-mutations";
import { centavosToPesos, formatCentavos, formatQuantity, pesosToCentavos } from "../lib/format";
import { fromMilli, quantityError, toMilli } from "../lib/quantity";
import { StockItemPicker, type StockItem } from "./stock-item-picker";

type Line = { item: StockItem; quantity: string; cost: string };

const PESOS = /^\d{1,6}(\.\d{1,2})?$/;
const costProblem = (cost: string) => (!cost.trim() || PESOS.test(cost.trim().replace(/,/g, "")) ? null : "Like 32.50");

/**
 * Receive a delivery: scan or search each item, enter what arrived (and what
 * it cost), save once. pos-api records one RESTOCK per line, all or nothing.
 * Rendered with a fresh `key` each time it opens.
 */
export function ReceiveDeliverySheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { canViewCost } = useCatalogAccess();
  const receive = useReceiveDelivery();
  const [lines, setLines] = useState<Line[]>([]);
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [confirmingClose, setConfirmingClose] = useState(false);

  function add(item: StockItem) {
    const existing = lines.find((l) => l.item.variantId === item.variantId);
    if (existing) {
      // Scanning a piece again counts it up; weighed items get their amount typed.
      if (item.unit.precision === 0 && !quantityError(existing.quantity, item.unit)) {
        update(item.variantId, { quantity: fromMilli(toMilli(existing.quantity) + 1000, 0) });
      } else {
        toast.info(`${item.productName} is already on the list.`);
      }
      return;
    }
    setLines([
      ...lines,
      { item, quantity: item.unit.precision === 0 ? "1" : "", cost: item.cost === null ? "" : centavosToPesos(item.cost) },
    ]);
  }

  const update = (variantId: string, patch: Partial<Line>) =>
    setLines((current) => current.map((l) => (l.item.variantId === variantId ? { ...l, ...patch } : l)));

  const problems = lines.map((l) => quantityError(l.quantity, l.item.unit, { allowZero: false }) ?? (canViewCost ? costProblem(l.cost) : null));
  const valid = lines.length > 0 && problems.every((p) => !p);
  const totalCost = lines.reduce((sum, l, i) => {
    const cents = pesosToCentavos(l.cost);
    return problems[i] || cents === null ? sum : sum + Math.round((toMilli(l.quantity) * cents) / 1000);
  }, 0);

  function save() {
    if (!valid) return;
    receive.mutate(
      {
        reference: reference.trim() || null,
        note: note.trim() || null,
        lines: lines.map((l) => ({
          variantId: l.item.variantId,
          quantity: l.quantity.trim(),
          unitCost: canViewCost ? pesosToCentavos(l.cost) : null,
        })),
      },
      {
        onSuccess: () => {
          toast.success(`Received ${lines.length} ${lines.length === 1 ? "item" : "items"}. Stock is updated.`);
          onOpenChange(false);
        },
        onError: (error) => toast.error(error instanceof ApiError ? error.message : "Couldn't save the delivery."),
      },
    );
  }

  /** Closing with unsaved lines asks first. */
  const requestClose = (next: boolean) => {
    if (!next && lines.length > 0 && !receive.isSuccess) setConfirmingClose(true);
    else onOpenChange(next);
  };

  return (
    <>
      <Sheet open={open} onOpenChange={requestClose}>
        <SheetContent className="data-[side=right]:w-full data-[side=right]:sm:max-w-3xl">
          <SheetHeader className="border-b">
            <SheetTitle>Receive a delivery</SheetTitle>
            <SheetDescription>Scan or search each item that arrived, enter how much, then save once.</SheetDescription>
          </SheetHeader>

          <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-6">
            <StockItemPicker onPick={add} />

            {lines.length === 0 ? (
              <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                Nothing yet. Scan the first item, or search for it above.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-xl border">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                      <TableHead className="text-xs text-muted-foreground">Item</TableHead>
                      <TableHead className="text-xs text-muted-foreground">Received</TableHead>
                      {canViewCost && <TableHead className="text-xs text-muted-foreground">Cost per unit</TableHead>}
                      <TableHead className="text-right text-xs text-muted-foreground">On hand → after</TableHead>
                      <TableHead className="w-0" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lines.map((line, i) => {
                      const { item } = line;
                      const qtyProblem = quantityError(line.quantity, item.unit, { allowZero: false });
                      const after = qtyProblem ? null : fromMilli(toMilli(item.onHand) + toMilli(line.quantity), item.unit.precision);
                      return (
                        <TableRow key={item.variantId}>
                          <TableCell className="py-2">
                            <div className="flex min-w-0 flex-col">
                              <span className="truncate font-medium">{item.productName}</span>
                              {item.variantName && <span className="text-xs text-muted-foreground">{item.variantName}</span>}
                            </div>
                          </TableCell>
                          <TableCell className="py-2">
                            <InputGroup className="w-32">
                              <InputGroupInput
                                aria-label={`Received of ${item.productName}`}
                                inputMode={item.unit.precision ? "decimal" : "numeric"}
                                autoFocus={i === lines.length - 1 && item.unit.precision > 0}
                                value={line.quantity}
                                aria-invalid={!!line.quantity && !!qtyProblem}
                                onChange={(e) => update(item.variantId, { quantity: e.target.value })}
                              />
                              <InputGroupAddon align="inline-end">
                                <InputGroupText>{item.unit.symbol}</InputGroupText>
                              </InputGroupAddon>
                            </InputGroup>
                            {line.quantity && qtyProblem && <p className="mt-1 text-xs text-destructive">{qtyProblem}</p>}
                          </TableCell>
                          {canViewCost && (
                            <TableCell className="py-2">
                              <InputGroup className="w-32">
                                <InputGroupAddon>
                                  <InputGroupText>₱</InputGroupText>
                                </InputGroupAddon>
                                <InputGroupInput
                                  aria-label={`Cost per ${item.unit.symbol} of ${item.productName}`}
                                  inputMode="decimal"
                                  placeholder="0.00"
                                  value={line.cost}
                                  aria-invalid={!!costProblem(line.cost)}
                                  onChange={(e) => update(item.variantId, { cost: e.target.value })}
                                />
                              </InputGroup>
                            </TableCell>
                          )}
                          <TableCell className="py-2 text-right text-sm tabular-nums">
                            <span className="text-muted-foreground">{formatQuantity(item.onHand, item.unit)}</span>
                            {after && <span className="font-medium"> → {formatQuantity(after, item.unit)}</span>}
                          </TableCell>
                          <TableCell className="py-2">
                            <Button
                              size="icon-sm"
                              variant="ghost"
                              aria-label={`Remove ${item.productName}`}
                              onClick={() => setLines(lines.filter((l) => l !== line))}
                            >
                              <Trash2 />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-[minmax(0,12rem)_1fr]">
              <Field>
                <FieldLabel htmlFor="delivery-reference">Reference</FieldLabel>
                <Input
                  id="delivery-reference"
                  placeholder="DR or invoice no."
                  maxLength={60}
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="delivery-note">Note</FieldLabel>
                <Input
                  id="delivery-note"
                  placeholder="Supplier, anything missing…"
                  maxLength={200}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </Field>
            </div>
          </div>

          <SheetFooter className="flex-row items-center justify-between border-t">
            <span className="text-sm text-muted-foreground">
              {lines.length} {lines.length === 1 ? "item" : "items"}
              {canViewCost && totalCost > 0 && <> · cost {formatCentavos(totalCost)}</>}
            </span>
            <Button disabled={!valid || receive.isPending} onClick={save}>
              <PackagePlus data-icon="inline-start" />
              {receive.isPending ? "Saving…" : "Save delivery"}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <AlertDialog open={confirmingClose} onOpenChange={setConfirmingClose}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard this delivery?</AlertDialogTitle>
            <AlertDialogDescription>
              The {lines.length} {lines.length === 1 ? "item" : "items"} you entered haven&apos;t been saved.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep entering</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                setConfirmingClose(false);
                onOpenChange(false);
              }}
            >
              Discard
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
