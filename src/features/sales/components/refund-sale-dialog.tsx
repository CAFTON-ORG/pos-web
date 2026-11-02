"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CircleAlert, Minus, Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { AnimatedNumber } from "@/components/shared/motion/animated-number";
import { ApiError } from "@/lib/api/client";
import { DURATION } from "@/lib/motion";
import { formatCentavos } from "@/features/products/lib/format";
import { fromMilli, quantityError, toMilli } from "@/features/products/lib/quantity";
import { formatReceiptNo, PAYMENT_LABELS, type PaymentMethod, type Sale, type SaleItem } from "@/features/register/types";
import { useRefundSale } from "../hooks/use-sales";
import { refundableQuantity, refundAmount, unitOf } from "../lib/refund";
import { GiveBack, ReasonPicker } from "./action-parts";

const methodItems = (Object.keys(PAYMENT_LABELS) as PaymentMethod[]).map((m) => ({ value: m, label: PAYMENT_LABELS[m] }));

const REFUND_REASONS = ["Wrong item", "Changed mind", "Damaged / spoiled", "Overcharged"];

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

/** One step up or down, kept between 0 and what's left to refund. */
function stepped(item: SaleItem, quantity: string, delta: number) {
  const unit = unitOf(item);
  const current = quantityError(quantity || "0", unit) ? 0 : toMilli(quantity || "0");
  const max = toMilli(refundableQuantity(item));
  const next = Math.min(max, Math.max(0, current + delta * 1000));
  return next === 0 ? "" : fromMilli(next, unit.precision);
}

/**
 * Admin only: give back some or all of a sale's items. Each item refunds its
 * share of what was actually paid for it; the stock goes back. Ends on a
 * "Give back ₱…" screen with the updated receipt to print.
 */
export function RefundSaleDialog({
  sale,
  onOpenChange,
  onPrint,
}: {
  sale: Sale | null;
  onOpenChange: (open: boolean) => void;
  onPrint: (sale: Sale) => void;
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
  const [failure, setFailure] = useState<string | null>(null);
  const [done, setDone] = useState<{ sale: Sale; amount: number } | null>(null);

  const chosen = items
    .map((item) => ({ item, quantity: (quantities[item.id] ?? "").trim() }))
    .filter(({ item, quantity }) => quantity && toMilli(quantity) > 0 && !itemProblem(item, quantity));
  const total = chosen.reduce((sum, { item, quantity }) => sum + refundAmount(item, quantity), 0);
  const invalid = items.some((item) => !!itemProblem(item, quantities[item.id] ?? ""));
  const reasonProblem = reason.trim() ? null : "Pick a reason, for the record.";
  const allChosen = items.length > 0 && items.every((i) => quantities[i.id] === refundableQuantity(i));

  const setQuantity = (id: string, value: string) => setQuantities((q) => ({ ...q, [id]: value }));

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    setFailure(null);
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
        onSuccess: (updated) => setDone({ sale: updated, amount: total }),
        onError: (error) => setFailure(error instanceof ApiError ? error.message : "Couldn't refund the items."),
      },
    );
  }

  return (
    <Dialog open={!!sale} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <AnimatePresence mode="wait" initial={false}>
          {done ? (
            <motion.div
              key="done"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: DURATION.base }}
            >
              <DialogHeader className="sr-only">
                <DialogTitle>Refunded</DialogTitle>
                <DialogDescription>Give the customer back {formatCentavos(done.amount)}.</DialogDescription>
              </DialogHeader>
              <GiveBack
                title={`Refunded on receipt #${formatReceiptNo(done.sale.receiptNo)}`}
                amount={done.amount}
                detail={`As ${PAYMENT_LABELS[method]}. The items are back in stock.`}
                onPrint={() => onPrint(done.sale)}
                onDone={() => onOpenChange(false)}
              />
            </motion.div>
          ) : (
            <motion.div key="form" exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: DURATION.fast }}>
              <DialogHeader>
                <DialogTitle>Refund on receipt #{sale && formatReceiptNo(sale.receiptNo)}</DialogTitle>
                <DialogDescription>
                  Choose what comes back. It goes back into stock, and the customer gets back what they paid for it
                  after discounts.
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={submit} noValidate className="mt-4 flex flex-col gap-4">
                {failure && (
                  <Alert variant="destructive">
                    <CircleAlert />
                    <AlertTitle>Couldn&apos;t refund</AlertTitle>
                    <AlertDescription>{failure}</AlertDescription>
                  </Alert>
                )}

                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Items</span>
                  <Button
                    type="button"
                    size="sm"
                    variant={allChosen ? "secondary" : "outline"}
                    onClick={() =>
                      setQuantities(
                        allChosen ? {} : Object.fromEntries(items.map((i) => [i.id, refundableQuantity(i)])),
                      )
                    }
                  >
                    {allChosen ? "Clear all" : "Refund everything"}
                  </Button>
                </div>

                <ul className="flex max-h-72 flex-col divide-y overflow-y-auto rounded-2xl border">
                  {items.map((item) => {
                    const unit = unitOf(item);
                    const quantity = quantities[item.id] ?? "";
                    const problem = itemProblem(item, quantity);
                    const refunded = toMilli(item.refundedQuantity) > 0;
                    const left = refundableQuantity(item);
                    const amount = !problem && quantity ? refundAmount(item, quantity) : 0;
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
                          <div className="flex items-center gap-1">
                            <Button
                              type="button"
                              variant="outline"
                              size="icon-sm"
                              aria-label={`One less ${item.productName}`}
                              disabled={!quantity}
                              onClick={() => setQuantity(item.id, stepped(item, quantity, -1))}
                            >
                              <Minus />
                            </Button>
                            <InputGroup className="w-24">
                              <InputGroupInput
                                aria-label={`Refund how much ${item.productName}`}
                                inputMode={unit.precision ? "decimal" : "numeric"}
                                placeholder="0"
                                value={quantity}
                                aria-invalid={!!problem}
                                onChange={(event) => setQuantity(item.id, event.target.value)}
                                className="text-center tabular-nums"
                              />
                              <InputGroupAddon align="inline-end">
                                <InputGroupText>/ {left}</InputGroupText>
                              </InputGroupAddon>
                            </InputGroup>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon-sm"
                              aria-label={`One more ${item.productName}`}
                              disabled={quantity === left}
                              onClick={() => setQuantity(item.id, stepped(item, quantity, 1))}
                            >
                              <Plus />
                            </Button>
                          </div>
                        </div>
                        <div className="flex justify-between text-xs">
                          {problem ? <p className="text-destructive">{problem}</p> : <span />}
                          {amount > 0 && (
                            <motion.span
                              key={quantity}
                              initial={{ opacity: 0.4, scale: 0.92 }}
                              animate={{ opacity: 1, scale: 1 }}
                              className="text-muted-foreground tabular-nums"
                            >
                              {formatCentavos(amount)}
                            </motion.span>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
                {submitted && chosen.length === 0 && !invalid && (
                  <p className="text-sm text-destructive">Choose at least one item to refund.</p>
                )}

                <Field data-invalid={submitted && !!reasonProblem}>
                  <FieldLabel htmlFor="refund-reason">Reason</FieldLabel>
                  <ReasonPicker
                    id="refund-reason"
                    presets={REFUND_REASONS}
                    value={reason}
                    onChange={setReason}
                    invalid={submitted && !!reasonProblem}
                  />
                  {submitted && reasonProblem && <FieldError>{reasonProblem}</FieldError>}
                </Field>

                <Field>
                  <FieldLabel>Give back as</FieldLabel>
                  <Select items={methodItems} value={method} onValueChange={(v) => v && setMethod(v as PaymentMethod)}>
                    <SelectTrigger className="w-40" aria-label="Refund method">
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

                <DialogFooter className="items-center sm:justify-between">
                  <div className="text-sm">
                    Give back{" "}
                    <AnimatedNumber value={total} format={formatCentavos} duration={0.4} className="text-lg font-semibold" />
                  </div>
                  <div className="flex gap-2">
                    <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={refund.isPending || invalid}>
                      {refund.isPending && <Spinner data-icon="inline-start" />}
                      {refund.isPending ? "Refunding…" : "Refund"}
                    </Button>
                  </div>
                </DialogFooter>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
}
