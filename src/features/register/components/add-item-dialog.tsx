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
import { Field, FieldContent, FieldDescription, FieldError, FieldLabel, FieldTitle } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { formatCentavos, formatQuantity } from "@/features/products/lib/format";
import { quantityError } from "@/features/products/lib/quantity";
import type { Product, ProductVariant } from "@/features/products/types";
import { isOut, sellable } from "./item-browser";

/**
 * Asked when a tap isn't enough: the product has several variants to choose
 * from, or is sold by weight or length and needs an amount.
 */
export function AddItemDialog({
  product,
  initialVariant,
  allowNegativeStock,
  onAdd,
  onOpenChange,
}: {
  product: Product | null;
  initialVariant?: ProductVariant | null;
  /** The store sells past zero, so out-of-stock options can still be picked. */
  allowNegativeStock: boolean;
  onAdd: (variant: ProductVariant, quantity: string) => void;
  onOpenChange: (open: boolean) => void;
}) {
  const variants = product ? sellable(product) : [];
  const unavailable = (v: ProductVariant) => !allowNegativeStock && isOut(v);
  const [variantId, setVariantId] = useState(
    initialVariant?.id ?? (variants.length === 1 && !unavailable(variants[0]) ? variants[0].id : null),
  );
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
            // Choice cards: each option is a radio inside its label, so the whole card picks it.
            <RadioGroup
              aria-label="Options"
              value={variantId}
              onValueChange={(id) => {
                const picked = variants.find((v) => v.id === id);
                if (!picked) return;
                setVariantId(picked.id);
                if (picked.unit.precision === 0) setQuantity("1");
              }}
              className="grid-cols-2 gap-2"
            >
              {variants.map((v) => (
                <FieldLabel key={v.id} htmlFor={`variant-${v.id}`}>
                  <Field orientation="horizontal" data-disabled={unavailable(v) || undefined}>
                    <FieldContent>
                      <FieldTitle>{v.name}</FieldTitle>
                      <FieldDescription className="tabular-nums">
                        {formatCentavos(v.price)} / {v.unit.symbol}
                        {v.stock && (
                          <span className="block text-xs">
                            {isOut(v) ? "Out of stock" : `${formatQuantity(v.stock.quantity, v.unit)} left`}
                          </span>
                        )}
                      </FieldDescription>
                    </FieldContent>
                    <RadioGroupItem value={v.id} id={`variant-${v.id}`} disabled={unavailable(v)} />
                  </Field>
                </FieldLabel>
              ))}
            </RadioGroup>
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
