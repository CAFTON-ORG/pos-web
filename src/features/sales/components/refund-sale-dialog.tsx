"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CircleAlert, Minus, Plus } from "lucide-react";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { AnimatedNumber } from "@/components/shared/motion/animated-number";
import { ApiError } from "@/lib/api/client";
import { DURATION } from "@/lib/motion";
import { formatCentavos } from "@/features/products/lib/format";
import { fromMilli, quantityError, toMilli } from "@/features/products/lib/quantity";
import {
  DISPOSITION_DESCRIPTIONS,
  DISPOSITION_LABELS,
  formatReceiptNo,
  modifiersText,
  PAYMENT_LABELS,
  REFUND_REASON_LABELS,
  type PaymentMethod,
  type RefundReason,
  type ReturnDisposition,
  type Sale,
  type SaleItem,
} from "@/features/register/types";
import { useStoreSettings } from "@/features/products/hooks/use-store-settings";
import { useRefundSale } from "../hooks/use-sales";
import { refundableQuantity, refundAmount, unitOf } from "../lib/refund";
import { GiveBack } from "./action-parts";

const methodItems = (Object.keys(PAYMENT_LABELS) as PaymentMethod[]).map((m) => ({ value: m, label: PAYMENT_LABELS[m] }));
const REASONS = Object.keys(REFUND_REASON_LABELS) as RefundReason[];
const dispositionItems = (Object.keys(DISPOSITION_LABELS) as ReturnDisposition[]).map((d) => ({
  value: d,
  label: DISPOSITION_LABELS[d],
}));

/** What a return did to stock, for the closing screen: "2 back in stock, 1 written off". */
function stockOutcome(lines: { quantity: string; disposition: ReturnDisposition }[]) {
  const count = (d: ReturnDisposition) =>
    lines.filter((l) => l.disposition === d).reduce((sum, l) => sum + toMilli(l.quantity), 0) / 1000;
  const parts = [
    count("RESTOCK") && `${count("RESTOCK")} back in stock`,
    count("DAMAGED") && `${count("DAMAGED")} written off as damaged`,
    count("NOT_RETURNED") && `${count("NOT_RETURNED")} kept by the customer`,
  ].filter(Boolean);
  return parts.length ? `${parts.join(", ")}.` : "";
}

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
 * Admin only: a sales return. Give back some or all of a sale's items, say
 * why, and per item whether it goes back on the shelf (Restock), came back
 * unsellable (Damaged: written off, stock doesn't rise) or stays with the
 * customer. Each item refunds its share of what was actually paid for it.
 * Lines start on Restock, unless the store asks every time (Settings): then
 * each returned line needs its choice.
 * Ends on a "Give back ₱…" screen with the updated receipt to print. Opened
 * from a sale's sheet and from Sales Returns.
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
  const { data: settings } = useStoreSettings();
  const startsOn: ReturnDisposition | undefined =
    settings?.preferences.defaultReturnDisposition === "ASK" ? undefined : "RESTOCK";
  const items = (sale?.items ?? []).filter((item) => toMilli(refundableQuantity(item)) > 0);
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [dispositions, setDispositions] = useState<Record<string, ReturnDisposition>>({});
  const [reasonCode, setReasonCode] = useState<RefundReason | null>(null);
  const [note, setNote] = useState("");
  // Most refunds go back the way they were paid; cash unless the sale was all one other method.
  const [method, setMethod] = useState<PaymentMethod>(
    sale && sale.payments.length === 1 ? sale.payments[0].method : "CASH",
  );
  const [submitted, setSubmitted] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [done, setDone] = useState<{ sale: Sale; amount: number; outcome: string } | null>(null);

  const chosen = items
    .map((item) => ({
      item,
      quantity: (quantities[item.id] ?? "").trim(),
      disposition: dispositions[item.id] ?? startsOn,
    }))
    .filter(({ item, quantity }) => quantity && toMilli(quantity) > 0 && !itemProblem(item, quantity));
  const undecided = chosen.some((c) => !c.disposition);
  const total = chosen.reduce((sum, { item, quantity }) => sum + refundAmount(item, quantity), 0);
  const invalid = items.some((item) => !!itemProblem(item, quantities[item.id] ?? ""));
  const reasonProblem = !reasonCode
    ? "Pick a reason, for the record."
    : reasonCode === "OTHER" && !note.trim()
      ? "Say why in the note."
      : null;
  const allChosen = items.length > 0 && items.every((i) => quantities[i.id] === refundableQuantity(i));

  const setQuantity = (id: string, value: string) => setQuantities((q) => ({ ...q, [id]: value }));

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    setFailure(null);
    if (!sale || invalid || chosen.length === 0 || reasonProblem || undecided) return;
    const lines = chosen.map((c) => ({ ...c, disposition: c.disposition! }));
    refund.mutate(
      {
        id: sale.id,
        input: {
          items: lines.map(({ item, quantity, disposition }) => ({ saleItemId: item.id, quantity, disposition })),
          reasonCode: reasonCode!,
          reason: note.trim() || null,
          method,
        },
      },
      {
        onSuccess: (updated) => setDone({ sale: updated, amount: total, outcome: stockOutcome(lines) }),
        onError: (error) => setFailure(error instanceof ApiError ? error.message : "Couldn't refund the items."),
      },
    );
  }

  return (
    <Dialog open={!!sale} onOpenChange={onOpenChange}>
      <DialogContent size="xl">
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
                detail={`As ${PAYMENT_LABELS[method]}. ${done.outcome}`}
                onPrint={() => onPrint(done.sale)}
                onDone={() => onOpenChange(false)}
              />
            </motion.div>
          ) : (
            <motion.div
              key="form"
              className="flex min-h-0 flex-1 flex-col"
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: DURATION.fast }}
            >
              <DialogHeader>
                <DialogTitle>Refund on receipt #{sale && formatReceiptNo(sale.receiptNo)}</DialogTitle>
                <DialogDescription>
                  Choose what comes back and whether it can be sold again. The customer gets back what they paid for
                  it after discounts.
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={submit} noValidate className="contents">
                <DialogBody>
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
                              {item.modifiers && item.modifiers.length > 0 && (
                                <div className="truncate text-xs text-muted-foreground">{modifiersText(item.modifiers)}</div>
                              )}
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
                          {quantity && !problem && (
                            <div className="flex items-center justify-between gap-2">
                              {(dispositions[item.id] ?? startsOn) ? (
                                <span className="text-xs text-muted-foreground">
                                  {DISPOSITION_DESCRIPTIONS[(dispositions[item.id] ?? startsOn)!]}
                                </span>
                              ) : (
                                <span
                                  className={submitted ? "text-xs text-destructive" : "text-xs text-muted-foreground"}
                                >
                                  What happens to it?
                                </span>
                              )}
                              <Select
                                items={dispositionItems}
                                value={dispositions[item.id] ?? startsOn ?? null}
                                onValueChange={(v) =>
                                  v && setDispositions((d) => ({ ...d, [item.id]: v as ReturnDisposition }))
                                }
                              >
                                <SelectTrigger size="sm" className="w-36" aria-label={`What happens to ${item.productName}`}>
                                  <SelectValue placeholder="Choose…" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectGroup>
                                    {dispositionItems.map((d) => (
                                      <SelectItem key={d.value} value={d.value}>
                                        {d.label}
                                      </SelectItem>
                                    ))}
                                  </SelectGroup>
                                </SelectContent>
                              </Select>
                            </div>
                          )}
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
                    <FieldLabel>Reason</FieldLabel>
                    <ToggleGroup
                      variant="outline"
                      spacing={1}
                      className="flex-wrap"
                      value={reasonCode ? [reasonCode] : []}
                      onValueChange={(v) => setReasonCode((v[0] as RefundReason) ?? null)}
                      aria-label="Reason"
                    >
                      {REASONS.map((r) => (
                        <ToggleGroupItem key={r} value={r} className="px-3">
                          {REFUND_REASON_LABELS[r]}
                        </ToggleGroupItem>
                      ))}
                    </ToggleGroup>
                    <Input
                      id="refund-note"
                      aria-label="Note"
                      maxLength={200}
                      placeholder={reasonCode === "OTHER" ? "What happened?" : "Note (optional)"}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      aria-invalid={submitted && reasonCode === "OTHER" && !note.trim()}
                    />
                    {submitted && reasonProblem && <FieldError>{reasonProblem}</FieldError>}
                    <FieldDescription>Restocked items show up on Stock Movements as returns.</FieldDescription>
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
                </DialogBody>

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
