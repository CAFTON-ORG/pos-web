"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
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
import { useRestock } from "../hooks/use-product-mutations";
import { centavosToPesos, formatQuantity, pesosToCentavos } from "../lib/format";
import { fromMilli, quantityError, toMilli } from "../lib/quantity";
import type { InventoryRow } from "../types";

const PESOS = /^\d{1,6}(\.\d{1,2})?$/;

/** Add stock that arrived. Needs INVENTORY_RESTOCK; the unit cost field needs COST_VIEW. */
export function RestockDialog({ row, onOpenChange }: { row: InventoryRow | null; onOpenChange: (open: boolean) => void }) {
  const { canViewCost } = useCatalogAccess();
  const restock = useRestock();
  const [quantity, setQuantity] = useState("");
  const [unitCost, setUnitCost] = useState(centavosToPesos(row?.cost));
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);

  if (!row) return null;
  const unit = row.variant.unit;

  const quantityProblem = quantityError(quantity, unit, { allowZero: false });
  const costProblem = unitCost.trim() && !PESOS.test(unitCost.trim()) ? "Enter a cost like 118 or 118.50." : null;
  const after = quantityProblem ? null : fromMilli(toMilli(row.quantity) + toMilli(quantity), unit.precision);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (quantityProblem || costProblem || !row) return;

    restock.mutate(
      {
        variantId: row.variant.id,
        input: {
          quantity: quantity.trim(),
          unitCost: canViewCost ? pesosToCentavos(unitCost) : null,
          reason: reason.trim() || null,
        },
      },
      {
        onSuccess: () => {
          toast.success(`Added ${formatQuantity(quantity.trim(), unit)} to ${row.product.name}.`);
          onOpenChange(false);
        },
        onError: (error) => toast.error(error instanceof ApiError ? error.message : "Couldn't record the restock."),
      },
    );
  }

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Restock {row.product.name}</DialogTitle>
          <DialogDescription>
            {row.variant.name} · {formatQuantity(row.quantity, unit)} on hand at {row.location.name}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} noValidate className="contents">
          <DialogBody className="gap-6">
            <FieldGroup>
              <Field data-invalid={submitted && !!quantityProblem}>
                <FieldLabel htmlFor="restock-quantity">Quantity received</FieldLabel>
                <InputGroup>
                  <InputGroupInput
                    id="restock-quantity"
                    autoFocus
                    inputMode="decimal"
                    placeholder={unit.precision ? "0.000".slice(0, 2 + unit.precision) : "0"}
                    value={quantity}
                    onChange={(event) => setQuantity(event.target.value)}
                    aria-invalid={submitted && !!quantityProblem}
                  />
                  <InputGroupAddon align="inline-end">
                    <InputGroupText>{unit.symbol}</InputGroupText>
                  </InputGroupAddon>
                </InputGroup>
                {submitted && quantityProblem ? (
                  <FieldError>{quantityProblem}</FieldError>
                ) : (
                  after && <FieldDescription>After this restock: {formatQuantity(after, unit)}</FieldDescription>
                )}
              </Field>

              {canViewCost && (
                <Field data-invalid={submitted && !!costProblem}>
                  <FieldLabel htmlFor="restock-cost">Cost per {unit.symbol}</FieldLabel>
                  <InputGroup>
                    <InputGroupAddon>
                      <InputGroupText>₱</InputGroupText>
                    </InputGroupAddon>
                    <InputGroupInput
                      id="restock-cost"
                      inputMode="decimal"
                      placeholder="Optional"
                      value={unitCost}
                      onChange={(event) => setUnitCost(event.target.value)}
                      aria-invalid={submitted && !!costProblem}
                    />
                  </InputGroup>
                  {submitted && costProblem ? (
                    <FieldError>{costProblem}</FieldError>
                  ) : (
                    <FieldDescription>Becomes this item&apos;s cost price. Past costs stay in the history.</FieldDescription>
                  )}
                </Field>
              )}

              <Field>
                <FieldLabel htmlFor="restock-reason">Reference</FieldLabel>
                <Input
                  id="restock-reason"
                  placeholder="Supplier, invoice or delivery number"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                />
              </Field>
            </FieldGroup>
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={restock.isPending}>
              {restock.isPending ? "Saving…" : "Add stock"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
