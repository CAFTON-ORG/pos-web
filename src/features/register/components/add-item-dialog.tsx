"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { cn } from "@/lib/utils";
import { formatCentavos, formatQuantity } from "@/features/products/lib/format";
import { quantityError } from "@/features/products/lib/quantity";
import type { Product, ProductVariant } from "@/features/products/types";
import { sellable } from "./item-browser";

/**
 * Asked when a tap isn't enough: the product has several variants to choose
 * from, or is sold by weight or length and needs an amount.
 */
export function AddItemDialog({
  product,
  initialVariant,
  onAdd,
  onOpenChange,
}: {
  product: Product | null;
  initialVariant?: ProductVariant | null;
  onAdd: (variant: ProductVariant, quantity: string) => void;
  onOpenChange: (open: boolean) => void;
}) {
  const variants = product ? sellable(product) : [];
  const [variantId, setVariantId] = useState(initialVariant?.id ?? (variants.length === 1 ? variants[0].id : null));
  const variant = variants.find((v) => v.id === variantId) ?? null;
  const [quantity, setQuantity] = useState("1");
  const [submitted, setSubmitted] = useState(false);
  const problem = variant ? quantityError(quantity, variant.unit, { allowZero: false }) : null;

  function add(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!variant || problem) return;
    onAdd(variant, quantity.trim());
  }

  return (
    <Dialog open={!!product} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{product?.name}</DialogTitle>
          <DialogDescription>
            {variants.length > 1 ? "Choose which one" : "How much?"}
            {variant && variant.unit.precision > 0 ? `, and the amount in ${variant.unit.symbol}.` : "."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={add} noValidate className="flex flex-col gap-4">
          {variants.length > 1 && (
            <div role="radiogroup" aria-label="Options" className="grid grid-cols-2 gap-2">
              {variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  role="radio"
                  aria-checked={v.id === variantId}
                  onClick={() => {
                    setVariantId(v.id);
                    if (v.unit.precision === 0) setQuantity("1");
                  }}
                  className={cn(
                    "flex flex-col items-start rounded-lg border p-3 text-left text-sm transition-colors hover:bg-accent/50",
                    v.id === variantId && "border-primary bg-primary/5",
                  )}
                >
                  <span className="font-medium">{v.name}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {formatCentavos(v.price)} / {v.unit.symbol}
                  </span>
                  {v.stock && (
                    <span className="text-xs text-muted-foreground">{formatQuantity(v.stock.quantity, v.unit)} left</span>
                  )}
                </button>
              ))}
            </div>
          )}

          {variant && (
            <Field data-invalid={submitted && !!problem}>
              <FieldLabel htmlFor="add-quantity">Quantity</FieldLabel>
              <InputGroup>
                <InputGroupInput
                  id="add-quantity"
                  inputMode="decimal"
                  autoFocus
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  aria-invalid={submitted && !!problem}
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupText>{variant.unit.symbol}</InputGroupText>
                </InputGroupAddon>
              </InputGroup>
              {submitted && problem && <FieldError>{problem}</FieldError>}
            </Field>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!variant}>
              Add to sale
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
