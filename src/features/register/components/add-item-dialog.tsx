"use client";

import { useState } from "react";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { formatCentavos, formatQuantity } from "@/features/products/lib/format";
import { quantityError } from "@/features/products/lib/quantity";
import type { Product, ProductModifierGroup, ProductVariant } from "@/features/products/types";
import type { CartModifier } from "../types";
import { isOut, sellable } from "./item-browser";

/** The groups that actually offer something: an empty group can't be chosen from. */
export const modifierGroupsOf = (product: Product) =>
  (product.modifierGroups ?? []).filter((g) => g.modifiers.length > 0);

/** How many of a group must be picked: at most what it offers. */
const minOf = (g: ProductModifierGroup) => Math.min(g.minSelect, g.modifiers.length);

/** "Choose 1", "Choose up to 2", "Choose 1 to 3", "Optional". */
function groupRule(g: ProductModifierGroup) {
  const min = minOf(g);
  if (min === 0) return g.maxSelect === 1 ? "Optional" : `Optional, up to ${g.maxSelect}`;
  if (min === g.maxSelect) return `Choose ${min}`;
  return `Choose ${min} to ${g.maxSelect}`;
}

/** What a group's choices say is wrong, or null. */
function groupProblem(g: ProductModifierGroup, picked: string[]) {
  const min = minOf(g);
  if (picked.length < min) return min === 1 ? `Choose a ${g.name.toLowerCase()}.` : `Choose at least ${min}.`;
  if (picked.length > g.maxSelect) return `Choose at most ${g.maxSelect}.`;
  return null;
}

/** "+₱25.00", or nothing for a free choice. */
const delta = (centavos: number) => (centavos > 0 ? `+${formatCentavos(centavos)}` : "");

/**
 * Asked when a tap isn't enough: the product has several variants to choose
 * from, modifiers to pick (milk, extra shots), or is sold by weight or length
 * and needs an amount. No motion: the Register answers instantly (#47).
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
  onAdd: (variant: ProductVariant, quantity: string, modifiers: CartModifier[]) => void;
  onOpenChange: (open: boolean) => void;
}) {
  const variants = product ? sellable(product) : [];
  const groups = product ? modifierGroupsOf(product) : [];
  const unavailable = (v: ProductVariant) => !allowNegativeStock && isOut(v);
  const [variantId, setVariantId] = useState(
    initialVariant?.id ?? (variants.length === 1 && !unavailable(variants[0]) ? variants[0].id : null),
  );
  const variant = variants.find((v) => v.id === variantId) ?? null;
  const [quantity, setQuantity] = useState("1");
  // A required pick-one group starts on its free first choice (regular milk), so Enter adds the usual.
  const [picked, setPicked] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(
      groups.map((g) => [
        g.id,
        g.maxSelect === 1 && minOf(g) === 1 && g.modifiers[0].priceDelta === 0 ? [g.modifiers[0].id] : [],
      ]),
    ),
  );
  const [submitted, setSubmitted] = useState(false);
  const problem = variant ? quantityError(quantity, variant.unit, { allowZero: false }) : null;
  const groupProblems = Object.fromEntries(groups.map((g) => [g.id, groupProblem(g, picked[g.id] ?? [])]));
  const chosen: CartModifier[] = groups.flatMap((g) =>
    g.modifiers
      .filter((m) => picked[g.id]?.includes(m.id))
      .map((m) => ({ id: m.id, groupName: g.name, name: m.name, priceDelta: m.priceDelta })),
  );
  const unitPrice = variant ? chosen.reduce((sum, m) => sum + m.priceDelta, variant.price) : 0;
  // What to ask, said once at the top.
  const asks = [
    variants.length > 1 && "which one",
    groups.length > 0 && "the options",
    variant && variant.unit.precision > 0 && `the amount in ${variant.unit.symbol}`,
  ].filter(Boolean) as string[];

  function add(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!variant || problem || Object.values(groupProblems).some(Boolean)) return;
    onAdd(variant, quantity.trim(), chosen);
  }

  const toggle = (g: ProductModifierGroup, id: string, on: boolean) =>
    setPicked((p) => {
      const current = p[g.id] ?? [];
      return { ...p, [g.id]: on ? [...current, id] : current.filter((x) => x !== id) };
    });

  // Focus goes where the first answer is needed: the quantity for weighed items, else the first choice.
  const focusQuantity = groups.length === 0 || (variant?.unit.precision ?? 0) > 0;

  return (
    <Dialog open={!!product} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{product?.name}</DialogTitle>
          <DialogDescription>
            {asks.length === 0 ? "How many?" : `Choose ${asks.join(", ").replace(/, ([^,]*)$/, " and $1")}.`}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={add} noValidate className="contents">
          <DialogBody>
            {variants.length > 1 && (
              // Choice cards: each option is a radio inside its label, so the whole card picks it.
              <RadioGroup
                aria-label="Options"
                value={variantId}
                onValueChange={(id) => {
                  const next = variants.find((v) => v.id === id);
                  if (!next) return;
                  setVariantId(next.id);
                  if (next.unit.precision === 0) setQuantity("1");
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

            {groups.map((g, groupIndex) => {
              const ids = picked[g.id] ?? [];
              const error = submitted ? groupProblems[g.id] : null;
              const autoFocus = !focusQuantity && groupIndex === 0;
              return (
                <FieldSet key={g.id} data-invalid={!!error || undefined}>
                  <FieldLegend variant="label" className="flex w-full items-baseline justify-between gap-2">
                    {g.name}
                    <span className="text-xs font-normal text-muted-foreground">{groupRule(g)}</span>
                  </FieldLegend>
                  {g.maxSelect === 1 && minOf(g) === 1 ? (
                    <RadioGroup
                      aria-label={g.name}
                      value={ids[0] ?? null}
                      onValueChange={(id) => setPicked((p) => ({ ...p, [g.id]: [String(id)] }))}
                      className="grid-cols-2 gap-2"
                    >
                      {g.modifiers.map((m, i) => (
                        <FieldLabel key={m.id} htmlFor={`modifier-${m.id}`}>
                          <Field orientation="horizontal">
                            <FieldContent>
                              <FieldTitle>{m.name}</FieldTitle>
                              {m.priceDelta > 0 && (
                                <FieldDescription className="tabular-nums">{delta(m.priceDelta)}</FieldDescription>
                              )}
                            </FieldContent>
                            <RadioGroupItem value={m.id} id={`modifier-${m.id}`} autoFocus={autoFocus && i === 0} />
                          </Field>
                        </FieldLabel>
                      ))}
                    </RadioGroup>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      {g.modifiers.map((m, i) => {
                        const on = ids.includes(m.id);
                        // At the maximum, only what's picked can change.
                        const full = !on && ids.length >= g.maxSelect;
                        return (
                          <FieldLabel key={m.id} htmlFor={`modifier-${m.id}`}>
                            <Field orientation="horizontal" data-disabled={full || undefined}>
                              <FieldContent>
                                <FieldTitle>{m.name}</FieldTitle>
                                {m.priceDelta > 0 && (
                                  <FieldDescription className="tabular-nums">{delta(m.priceDelta)}</FieldDescription>
                                )}
                              </FieldContent>
                              <Checkbox
                                id={`modifier-${m.id}`}
                                checked={on}
                                disabled={full}
                                autoFocus={autoFocus && i === 0}
                                onCheckedChange={(checked) => toggle(g, m.id, !!checked)}
                              />
                            </Field>
                          </FieldLabel>
                        );
                      })}
                    </div>
                  )}
                  {error && <FieldError>{error}</FieldError>}
                </FieldSet>
              );
            })}

            {variant && (
              <Field data-invalid={submitted && !!problem}>
                <FieldLabel htmlFor="add-quantity">Quantity</FieldLabel>
                <InputGroup>
                  <InputGroupInput
                    id="add-quantity"
                    inputMode="decimal"
                    autoFocus={focusQuantity}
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
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!variant}>
              Add to sale
              {variant && chosen.length > 0 && (
                <span className="font-normal tabular-nums opacity-80">
                  · {formatCentavos(unitPrice)}/{variant.unit.symbol}
                </span>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
