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
import { Input } from "@/components/ui/input";
import { Field, FieldError, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { centavosToPesos, pesosToCentavos } from "@/features/products/lib/format";
import { modifiersText, SPECIAL_LABELS, type CartLine, type OrderDiscount, type SpecialDiscount, type SpecialDiscountType } from "../types";

const PESOS = /^\d{1,7}(\.\d{1,2})?$/;
const QUICK_PERCENTS = [5, 10, 20];
const QUICK_REASONS = ["Promo", "Loyal customer", "Damaged"];

/** One-tap answers under a field; typing still works for anything else. */
function QuickPicks({
  label,
  options,
  current,
  onPick,
}: {
  label: string;
  options: { value: string; label: string }[];
  current: string;
  onPick: (value: string) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((option) => (
        <Button
          key={option.value}
          type="button"
          size="sm"
          variant={current === option.value ? "secondary" : "outline"}
          aria-pressed={current === option.value}
          className="pointer-coarse:h-10"
          onClick={() => onPick(option.value)}
        >
          {option.label}
        </Button>
      ))}
    </div>
  );
}

function pesoProblem(value: string, max: number) {
  if (!PESOS.test(value.trim().replace(/,/g, ""))) return "Enter an amount like 20 or 20.50.";
  if ((pesosToCentavos(value) ?? 0) > max) return "That's more than the amount.";
  return null;
}

/** A peso amount off one item. Zero removes it. */
export function LineDiscountDialog({
  line,
  gross,
  onSave,
  onOpenChange,
}: {
  line: CartLine | null;
  /** The line before discounts, centavos. */
  gross: number;
  onSave: (amount: number) => void;
  onOpenChange: (open: boolean) => void;
}) {
  const [amount, setAmount] = useState(line?.lineDiscount ? centavosToPesos(line.lineDiscount) : "");
  const problem = amount.trim() ? pesoProblem(amount, gross) : null;

  return (
    <Dialog open={!!line} onOpenChange={onOpenChange}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>Discount on {line?.productName}</DialogTitle>
          <DialogDescription>An amount off this item only.</DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            if (problem) return;
            onSave(pesosToCentavos(amount) ?? 0);
          }}
        >
          <DialogBody>
            <Field data-invalid={!!problem}>
              <FieldLabel htmlFor="line-discount">Amount off</FieldLabel>
              <InputGroup>
                <InputGroupAddon>
                  <InputGroupText>₱</InputGroupText>
                </InputGroupAddon>
                <InputGroupInput
                  id="line-discount"
                  inputMode="decimal"
                  autoFocus
                  placeholder="0.00"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                />
              </InputGroup>
              {problem && <FieldError>{problem}</FieldError>}
            </Field>
          </DialogBody>
          <DialogFooter>
            {!!line?.lineDiscount && (
              <Button type="button" variant="ghost" className="sm:mr-auto" onClick={() => onSave(0)}>
                Remove discount
              </Button>
            )}
            <Button type="submit">Apply</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** An amount or percentage off the whole sale, with a reason for the record. */
export function OrderDiscountDialog({
  open,
  current,
  eligible,
  onSave,
  onOpenChange,
}: {
  open: boolean;
  current: OrderDiscount | null;
  /** What the sale comes to before this discount, centavos. */
  eligible: number;
  onSave: (discount: OrderDiscount | null) => void;
  onOpenChange: (open: boolean) => void;
}) {
  const [type, setType] = useState<OrderDiscount["type"]>(current?.type ?? "PERCENT");
  const [value, setValue] = useState(
    current ? (current.type === "AMOUNT" ? centavosToPesos(current.value) : String(current.value)) : "",
  );
  const [reason, setReason] = useState(current?.reason ?? "");
  const [submitted, setSubmitted] = useState(false);

  const valueProblem =
    type === "AMOUNT"
      ? pesoProblem(value, eligible)
      : /^\d{1,3}$/.test(value.trim()) && Number(value) >= 1 && Number(value) <= 100
        ? null
        : "Enter a percentage from 1 to 100.";
  const reasonProblem = reason.trim() ? null : "Say why, for the record.";

  function save(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (valueProblem || reasonProblem) return;
    onSave({
      type,
      value: type === "AMOUNT" ? (pesosToCentavos(value) ?? 0) : Number(value),
      reason: reason.trim(),
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>Discount on the sale</DialogTitle>
          <DialogDescription>Comes off the whole sale. The reason is kept with the receipt.</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} noValidate className="contents">
          <DialogBody>
            <ToggleGroup
              variant="outline"
              spacing={0}
              value={[type]}
              onValueChange={(next) => next[0] && setType(next[0] as OrderDiscount["type"])}
              aria-label="Discount type"
            >
              <ToggleGroupItem value="PERCENT" className="px-3">
                Percent
              </ToggleGroupItem>
              <ToggleGroupItem value="AMOUNT" className="px-3">
                Amount
              </ToggleGroupItem>
            </ToggleGroup>
            <Field data-invalid={submitted && !!valueProblem}>
              <FieldLabel htmlFor="order-discount">{type === "PERCENT" ? "Percent off" : "Amount off"}</FieldLabel>
              <InputGroup>
                {type === "AMOUNT" && (
                  <InputGroupAddon>
                    <InputGroupText>₱</InputGroupText>
                  </InputGroupAddon>
                )}
                <InputGroupInput
                  id="order-discount"
                  inputMode="decimal"
                  autoFocus
                  value={value}
                  onChange={(event) => setValue(event.target.value)}
                />
                {type === "PERCENT" && (
                  <InputGroupAddon align="inline-end">
                    <InputGroupText>%</InputGroupText>
                  </InputGroupAddon>
                )}
              </InputGroup>
              {type === "PERCENT" && (
                <QuickPicks
                  label="Common percentages"
                  options={QUICK_PERCENTS.map((p) => ({ value: String(p), label: `${p}%` }))}
                  current={value.trim()}
                  onPick={setValue}
                />
              )}
              {submitted && valueProblem && <FieldError>{valueProblem}</FieldError>}
            </Field>
            <Field data-invalid={submitted && !!reasonProblem}>
              <FieldLabel htmlFor="order-discount-reason">Reason</FieldLabel>
              <Input
                id="order-discount-reason"
                placeholder="Promo, loyal customer, damaged box…"
                maxLength={200}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
              <QuickPicks
                label="Common reasons"
                options={QUICK_REASONS.map((r) => ({ value: r, label: r }))}
                current={reason.trim()}
                onPick={setReason}
              />
              {submitted && reasonProblem && <FieldError>{reasonProblem}</FieldError>}
            </Field>
          </DialogBody>
          <DialogFooter>
            {current && (
              <Button type="button" variant="ghost" className="sm:mr-auto" onClick={() => onSave(null)}>
                Remove discount
              </Button>
            )}
            <Button type="submit">Apply</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Senior Citizen / PWD: 20% off (VAT-exempt when the store is VAT
 * registered) on the items for that person, with their ID recorded.
 */
export function SpecialDiscountDialog({
  open,
  lines,
  current,
  onSave,
  onOpenChange,
}: {
  open: boolean;
  lines: CartLine[];
  current: SpecialDiscount | null;
  /** The keys of the lines that get it. */
  onSave: (discount: SpecialDiscount | null, keys: string[]) => void;
  onOpenChange: (open: boolean) => void;
}) {
  const [type, setType] = useState<SpecialDiscountType>(current?.type ?? "SENIOR");
  const [idNumber, setIdNumber] = useState(current?.idNumber ?? "");
  const [name, setName] = useState(current?.name ?? "");
  const [selected, setSelected] = useState<string[]>(
    current ? lines.filter((l) => l.special).map((l) => l.key) : lines.map((l) => l.key),
  );
  const [submitted, setSubmitted] = useState(false);
  const problems = {
    idNumber: idNumber.trim() ? null : "Enter the ID number.",
    name: name.trim() ? null : "Enter the name on the ID.",
    items: selected.length > 0 ? null : "Choose at least one item.",
  };

  function save(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (problems.idNumber || problems.name || problems.items) return;
    onSave({ type, idNumber: idNumber.trim(), name: name.trim() }, selected);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Senior Citizen / PWD discount</DialogTitle>
          <DialogDescription>
            20% off the items for the cardholder&apos;s own use. It replaces any other discount on those items, and the
            sale can&apos;t also have a discount on the whole sale.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={save} noValidate className="contents">
          <DialogBody>
            <ToggleGroup
              variant="outline"
              spacing={0}
              value={[type]}
              onValueChange={(next) => next[0] && setType(next[0] as SpecialDiscountType)}
              aria-label="Discount type"
            >
              {(Object.keys(SPECIAL_LABELS) as SpecialDiscountType[]).map((t) => (
                <ToggleGroupItem key={t} value={t} className="px-3">
                  {SPECIAL_LABELS[t]}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={submitted && !!problems.idNumber}>
                <FieldLabel htmlFor="special-id">ID number</FieldLabel>
                <Input id="special-id" autoFocus maxLength={40} value={idNumber} onChange={(e) => setIdNumber(e.target.value)} />
                {submitted && problems.idNumber && <FieldError>{problems.idNumber}</FieldError>}
              </Field>
              <Field data-invalid={submitted && !!problems.name}>
                <FieldLabel htmlFor="special-name">Name on the ID</FieldLabel>
                <Input id="special-name" maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
                {submitted && problems.name && <FieldError>{problems.name}</FieldError>}
              </Field>
            </div>
            <FieldSet>
              <FieldLegend variant="label">Items for the cardholder</FieldLegend>
              {lines.map((line) => {
                const id = `special-${line.key}`;
                return (
                  <Field key={line.key} orientation="horizontal">
                    <Checkbox
                      id={id}
                      checked={selected.includes(line.key)}
                      onCheckedChange={(checked) =>
                        setSelected(checked ? [...selected, line.key] : selected.filter((v) => v !== line.key))
                      }
                    />
                    <FieldLabel htmlFor={id} className="font-normal">
                      {line.productName}
                      {line.variantName && <span className="text-muted-foreground"> · {line.variantName}</span>}
                      {line.modifiers.length > 0 && (
                        <span className="text-muted-foreground"> · {modifiersText(line.modifiers)}</span>
                      )}
                    </FieldLabel>
                  </Field>
                );
              })}
              {submitted && problems.items && <FieldError>{problems.items}</FieldError>}
            </FieldSet>
          </DialogBody>
          <DialogFooter>
            {current && (
              <Button type="button" variant="ghost" className="sm:mr-auto" onClick={() => onSave(null, [])}>
                Remove discount
              </Button>
            )}
            <Button type="submit">Apply</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
