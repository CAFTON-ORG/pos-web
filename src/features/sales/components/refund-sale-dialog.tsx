"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ApiError } from "@/lib/api/client";
import { formatCentavos } from "@/features/products/lib/format";
import { quantityError, toMilli } from "@/features/products/lib/quantity";
import { formatReceiptNo, PAYMENT_LABELS, type PaymentMethod, type Sale, type SaleItem } from "@/features/register/types";
import { useRefundSale } from "../hooks/use-sales";
import { refundableQuantity, refundAmount, unitOf } from "../lib/refund";

const methodItems = (Object.keys(PAYMENT_LABELS) as PaymentMethod[]).map((m) => ({ value: m, label: PAYMENT_LABELS[m] }));

function itemProblem(item: SaleItem, quantity: string) {
  if (!quantity.trim()) return null;
  const unit = unitOf(item);
  const problem = quantityError(quantity, unit);
  if (problem) return problem;
  if (toMilli(quantity) > toMilli(refundableQuantity(item))) {
    return `Only ${refundableQuantity(item)} ${unit.symbol} can still be refunded.`;
  }
  return null;
}

/**
 * Admin only: give back some or all of a sale's items. Each item refunds its
 * share of what was actually paid for it; the stock goes back.
 */
export function RefundSaleDialog({
  sale,
  onRefunded,
  onOpenChange,
}: {
  sale: Sale | null;
  onRefunded: (sale: Sale, amount: number) => void;
  onOpenChange: (open: boolean) => void;
}) {
  const refund = useRefundSale();
  const items = (sale?.items ?? []).filter((item) => toMilli(refundableQuantity(item)) > 0);
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [reason, setReason] = useState("");
  // Most refunds go back the way they were paid; cash unless the sale was all one other method.
  const [method, setMethod] = useState<PaymentMethod>(
    sale && sale.payments.length === 1 ? sale.payments[0].method : "CASH",
  );
  const [submitted, setSubmitted] = useState(false);

  const chosen = items
    .map((item) => ({ item, quantity: (quantities[item.id] ?? "").trim() }))
    .filter(({ item, quantity }) => quantity && toMilli(quantity) > 0 && !itemProblem(item, quantity));
  const total = chosen.reduce((sum, { item, quantity }) => sum + refundAmount(item, quantity), 0);
  const invalid = items.some((item) => !!itemProblem(item, quantities[item.id] ?? ""));
  const reasonProblem = reason.trim() ? null : "Say why, for the record.";

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!sale || invalid || chosen.length === 0 || reasonProblem) return;
    refund.mutate(
      {
        id: sale.id,
        input: {
          items: chosen.map(({ item, quantity }) => ({ saleItemId: item.id, quantity })),
          reason: reason.trim(),
          method,
        },
      },
      {
        onSuccess: (updated) => onRefunded(updated, total),
        onError: (error) => toast.error(error instanceof ApiError ? error.message : "Couldn't refund the items."),
      },
    );
  }

  return (
    <Dialog open={!!sale} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Refund on receipt #{sale && formatReceiptNo(sale.receiptNo)}</DialogTitle>
          <DialogDescription>
            Enter how much of each item comes back. It goes back into stock, and the customer gets back what they paid
            for it after discounts.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Items</span>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setQuantities(Object.fromEntries(items.map((i) => [i.id, refundableQuantity(i)])))}
            >
              Refund all
            </Button>
          </div>
          <ul className="flex max-h-72 flex-col divide-y overflow-y-auto rounded-md border">
            {items.map((item) => {
              const unit = unitOf(item);
              const quantity = quantities[item.id] ?? "";
              const problem = itemProblem(item, quantity);
              const refunded = toMilli(item.refundedQuantity) > 0;
              return (
                <li key={item.id} className="flex flex-col gap-1 p-3">
                  <div className="flex items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">
                        {item.productName}
                        {item.variantName !== "Regular" && (
                          <span className="text-muted-foreground"> · {item.variantName}</span>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Bought {item.quantity} {unit.symbol} for {formatCentavos(item.lineTotal)}
                        {refunded && ` · ${item.refundedQuantity} already refunded`}
                      </div>
                    </div>
                    <InputGroup className="w-28">
                      <InputGroupInput
                        aria-label={`Refund how much ${item.productName}`}
                        inputMode={unit.precision ? "decimal" : "numeric"}
                        placeholder="0"
                        value={quantity}
                        aria-invalid={!!problem}
                        onChange={(event) => setQuantities({ ...quantities, [item.id]: event.target.value })}
                      />
                      <InputGroupAddon align="inline-end">
                        <InputGroupText>/ {refundableQuantity(item)}</InputGroupText>
                      </InputGroupAddon>
                    </InputGroup>
                  </div>
                  {problem && <p className="text-xs text-destructive">{problem}</p>}
                </li>
              );
            })}
          </ul>
          {submitted && chosen.length === 0 && !invalid && (
            <p className="text-sm text-destructive">Enter how much of at least one item comes back.</p>
          )}

          <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
            <Field data-invalid={submitted && !!reasonProblem}>
              <FieldLabel htmlFor="refund-reason">Reason</FieldLabel>
              <Input
                id="refund-reason"
                maxLength={200}
                placeholder="Damaged, wrong size, expired…"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
              {submitted && reasonProblem && <FieldError>{reasonProblem}</FieldError>}
            </Field>
            <Field>
              <FieldLabel>Give back as</FieldLabel>
              <Select items={methodItems} value={method} onValueChange={(v) => v && setMethod(v as PaymentMethod)}>
                <SelectTrigger className="w-32" aria-label="Refund method">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {methodItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
          </div>

          <DialogFooter className="items-center sm:justify-between">
            <div className="text-sm">
              Refund <span className="text-lg font-semibold tabular-nums">{formatCentavos(total)}</span>
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={refund.isPending || invalid}>
                {refund.isPending ? "Refunding…" : "Refund"}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
