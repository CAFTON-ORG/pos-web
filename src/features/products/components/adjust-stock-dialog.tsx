"use client";

import { useState } from "react";
import { toast } from "sonner";
import { TriangleAlert } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ApiError } from "@/lib/api/client";
import { useCatalogAccess } from "../hooks/use-catalog-access";
import { useAdjustStock } from "../hooks/use-product-mutations";
import { formatQuantity, formatSignedQuantity } from "../lib/format";
import { fromMilli, quantityError, toMilli } from "../lib/quantity";
import type { AdjustmentInput, InventoryRow, StockReasonCode } from "../types";
import { ReasonCodeSelect } from "./reason-code-select";

type Mode = "COUNT" | "ADJUSTMENT" | "WASTE";
type Direction = "add" | "remove";

const MODES: { value: Mode; label: string; hint: string }[] = [
  { value: "COUNT", label: "Count", hint: "Enter what you counted. The difference is recorded." },
  { value: "ADJUSTMENT", label: "Adjust", hint: "Add or remove stock for a reason other than a delivery." },
  { value: "WASTE", label: "Waste", hint: "Remove damaged, expired or spoiled stock." },
];

/** Stocktakes, corrections and waste. Needs INVENTORY_ADJUST; going below
 * zero needs an admin override unless the business allows negative stock. */
export function AdjustStockDialog({
  row,
  onOpenChange,
}: {
  row: InventoryRow | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { isAdmin, allowNegativeStock } = useCatalogAccess();
  const adjust = useAdjustStock();
  const [mode, setMode] = useState<Mode>("COUNT");
  const [direction, setDirection] = useState<Direction>("remove");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [reasonCode, setReasonCode] = useState<StockReasonCode | null>(null);
  const [override, setOverride] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (!row) return null;
  const unit = row.variant.unit;
  const current = toMilli(row.quantity);

  const amountProblem = quantityError(amount, unit, { allowZero: mode === "COUNT" });
  const reasonProblem = reason.trim() ? null : "Add a note, so the history makes sense later.";
  const codeProblem = reasonCode ? null : "Pick a reason.";

  let delta: number | null = null;
  if (!amountProblem) {
    const value = toMilli(amount);
    delta = mode === "COUNT" ? value - current : mode === "WASTE" || direction === "remove" ? -value : value;
  }
  const after = delta === null ? null : current + delta;
  const blocked = after !== null && after < 0 && !allowNegativeStock;
  const canOverride = blocked && isAdmin;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (amountProblem || reasonProblem || codeProblem || delta === null || !row) return;
    if (delta === 0) {
      toast.info("That count matches what's on hand. Nothing to record.");
      return;
    }
    if (blocked && !(canOverride && override)) return;

    const input: AdjustmentInput =
      mode === "COUNT"
        ? { type: "COUNT", countedQty: amount.trim(), reason: reason.trim(), reasonCode, override }
        : {
            type: mode,
            quantity: fromMilli(delta, unit.precision),
            reason: reason.trim(),
            reasonCode,
            override,
          };

    adjust.mutate(
      { variantId: row.variant.id, input },
      {
        onSuccess: () => {
          toast.success(`${row.product.name} is now ${formatQuantity(fromMilli(after!, unit.precision), unit)}.`);
          onOpenChange(false);
        },
        onError: (error) => toast.error(error instanceof ApiError ? error.message : "Couldn't save the change."),
      },
    );
  }

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Adjust {row.product.name}</DialogTitle>
          <DialogDescription>
            {row.variant.name} · {formatQuantity(row.quantity, unit)} on hand at {row.location.name}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} noValidate className="contents">
          <DialogBody className="gap-6">
            <FieldGroup>
              <Field>
                <FieldLabel>What happened</FieldLabel>
                <ToggleGroup
                  variant="outline"
                  spacing={0}
                  value={[mode]}
                  onValueChange={(value) => value[0] && setMode(value[0] as Mode)}
                  aria-label="Kind of change"
                >
                  {MODES.map((option) => (
                    <ToggleGroupItem key={option.value} value={option.value} className="px-3">
                      {option.label}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
                <FieldDescription>{MODES.find((m) => m.value === mode)!.hint}</FieldDescription>
              </Field>

              {mode === "ADJUSTMENT" && (
                <Field>
                  <FieldLabel>Direction</FieldLabel>
                  <ToggleGroup
                    variant="outline"
                    spacing={0}
                    value={[direction]}
                    onValueChange={(value) => value[0] && setDirection(value[0] as Direction)}
                    aria-label="Add or remove"
                  >
                    <ToggleGroupItem value="add" className="px-3">
                      Add
                    </ToggleGroupItem>
                    <ToggleGroupItem value="remove" className="px-3">
                      Remove
                    </ToggleGroupItem>
                  </ToggleGroup>
                </Field>
              )}

              <Field data-invalid={submitted && !!amountProblem}>
                <FieldLabel htmlFor="adjust-amount">{mode === "COUNT" ? "Counted quantity" : "Quantity"}</FieldLabel>
                <InputGroup>
                  <InputGroupInput
                    id="adjust-amount"
                    autoFocus
                    inputMode="decimal"
                    placeholder={unit.precision ? "0.000".slice(0, 2 + unit.precision) : "0"}
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    aria-invalid={submitted && !!amountProblem}
                  />
                  <InputGroupAddon align="inline-end">
                    <InputGroupText>{unit.symbol}</InputGroupText>
                  </InputGroupAddon>
                </InputGroup>
                {submitted && amountProblem ? (
                  <FieldError>{amountProblem}</FieldError>
                ) : (
                  delta !== null &&
                  after !== null && (
                    <FieldDescription className="tabular-nums">
                      {delta === 0
                        ? "Matches what's on hand."
                        : `${formatSignedQuantity(fromMilli(delta, unit.precision), unit)} → ${formatQuantity(fromMilli(after, unit.precision), unit)} on hand`}
                    </FieldDescription>
                  )
                )}
              </Field>

              <Field data-invalid={submitted && !!codeProblem}>
                <FieldLabel htmlFor="adjust-reason-code">Reason</FieldLabel>
                <ReasonCodeSelect
                  id="adjust-reason-code"
                  value={reasonCode}
                  onChange={setReasonCode}
                  invalid={submitted && !!codeProblem}
                />
                {submitted && codeProblem && <FieldError>{codeProblem}</FieldError>}
              </Field>

              <Field data-invalid={submitted && !!reasonProblem}>
                <FieldLabel htmlFor="adjust-reason">Note</FieldLabel>
                <Input
                  id="adjust-reason"
                  placeholder={mode === "COUNT" ? "Weekly stocktake" : mode === "WASTE" ? "Expired" : "Found in back room"}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  aria-invalid={submitted && !!reasonProblem}
                />
                {submitted && reasonProblem && <FieldError>{reasonProblem}</FieldError>}
              </Field>
            </FieldGroup>

            {blocked && (
              <Alert variant="destructive">
                <TriangleAlert />
                <AlertTitle>
                  Only {formatQuantity(fromMilli(Math.max(0, current), unit.precision), unit)} left
                </AlertTitle>
                <AlertDescription>
                  {canOverride ? (
                    <Field orientation="horizontal" className="mt-2">
                      <Checkbox id="adjust-override" checked={override} onCheckedChange={(checked) => setOverride(!!checked)} />
                      <FieldLabel htmlFor="adjust-override" className="font-normal">
                        Override and let stock go below zero. Your name is recorded on this change.
                      </FieldLabel>
                    </Field>
                  ) : (
                    "Stock can't go below zero. Check the count, or ask an admin to override."
                  )}
                </AlertDescription>
              </Alert>
            )}
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={adjust.isPending || (blocked && !(canOverride && override))}>
              {adjust.isPending ? "Saving…" : "Save change"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
