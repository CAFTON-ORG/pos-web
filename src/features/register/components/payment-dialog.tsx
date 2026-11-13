"use client";

import { useEffect, useRef, useState } from "react";
import { CircleCheck, Plus, Printer, X } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { formatCentavos, pesosToCentavos } from "@/features/products/lib/format";
import type { StoreProfile } from "@/features/products/types";
import { Receipt } from "@/features/receipts/components/receipt";
import { tallyPayments } from "../lib/pricing";
import { formatReceiptNo, PAYMENT_LABELS, type PaymentMethod, type Sale } from "../types";

type Row = { method: PaymentMethod; amount: string; reference: string };
/** A payment as it's sent to pos-api: amount in centavos. */
export type Payment = { method: PaymentMethod; amount: number; reference: string | null };

const PESOS = /^\d{1,7}(\.\d{1,2})?$/;
const methodItems = (Object.keys(PAYMENT_LABELS) as PaymentMethod[]).map((m) => ({ value: m, label: PAYMENT_LABELS[m] }));

/** Exact, then the next round amounts a customer is likely to hand over. */
function quickCash(total: number) {
  const amounts = new Set<number>([total]);
  for (const step of [2000, 5000, 10000, 50000, 100000]) {
    const next = Math.ceil(total / step) * step;
    if (next > total) amounts.add(next);
  }
  return [...amounts].sort((a, b) => a - b).slice(0, 5);
}

/**
 * Takes payment for the cart and rings up the sale. Rendered with a fresh
 * `key` per attempt, so its request id (which makes a double-submitted or
 * retried charge go through only once) belongs to this checkout alone.
 */
export function PaymentDialog({
  open,
  total,
  initialPayments,
  store,
  paperWidth,
  autoPrint,
  printWarning,
  onCharge,
  onPrint,
  onOpenPrinter,
  onDone,
  onOpenChange,
}: {
  open: boolean;
  /** The cart's total, centavos. pos-api prices the sale itself. */
  total: number;
  /** What was entered on an attempt pos-api turned down, so the cashier doesn't type it again. */
  initialPayments?: Payment[] | null;
  /** For the receipt preview after the sale; null while the store's details load. */
  store: StoreProfile | null;
  paperWidth: 58 | 80;
  /** Print the receipt as soon as the sale completes (this device's setting). */
  autoPrint: boolean;
  /** Why the receipt won't print by itself, said before charging rather than after. */
  printWarning: string | null;
  onCharge: (requestId: string, payments: Payment[]) => Promise<Sale>;
  onPrint: (sale: Sale) => void;
  onOpenPrinter: () => void;
  /** After a completed sale, to start the next one. */
  onDone: () => void;
  onOpenChange: (open: boolean) => void;
}) {
  const [requestId] = useState(() => crypto.randomUUID());
  const [rows, setRows] = useState<Row[]>(() =>
    initialPayments?.length
      ? initialPayments.map((p) => ({ method: p.method, amount: (p.amount / 100).toFixed(2), reference: p.reference ?? "" }))
      : [{ method: "CASH", amount: "", reference: "" }],
  );
  const [charging, setCharging] = useState(false);
  const [sale, setSale] = useState<Sale | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const autoPrinted = useRef(false);

  useEffect(() => {
    if (!sale || !autoPrint || autoPrinted.current) return;
    autoPrinted.current = true;
    onPrint(sale);
  }, [sale, autoPrint, onPrint]);

  const parsed = rows.map((row) => ({
    method: row.method,
    amount: PESOS.test(row.amount.trim().replace(/,/g, "")) ? (pesosToCentavos(row.amount) ?? 0) : 0,
  }));
  const tally = tallyPayments(total, parsed);
  const valid = rows.every((row, i) => !row.amount.trim() || parsed[i].amount > 0);
  const canCharge = !charging && valid && tally.owed === 0 && !tally.nonCashOver;

  const update = (index: number, patch: Partial<Row>) =>
    setRows(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  // One cash payment with nothing typed: Enter means "exact amount".
  const exactOnEnter = rows.length === 1 && rows[0].method === "CASH" && !rows[0].amount.trim();

  function charge(event: React.FormEvent) {
    event.preventDefault();
    if (!canCharge) return;
    void submit(
      rows
        .map((row, i) => ({ method: row.method, amount: parsed[i].amount, reference: row.reference.trim() || null }))
        .filter((p) => p.amount > 0),
    );
  }

  async function submit(payments: Payment[]) {
    if (charging) return;
    setCharging(true);
    try {
      setSale(await onCharge(requestId, payments));
    } catch {
      // onCharge shows the error; the cashier can fix the cart or try again with the same request id.
    } finally {
      setCharging(false);
    }
  }

  if (sale) {
    return (
      <Dialog open={open} onOpenChange={(next) => !next && onDone()}>
        <DialogContent size="sm">
          <DialogHeader className="items-center text-center">
            <CircleCheck className="size-10 text-primary" />
            <DialogTitle>Sale complete</DialogTitle>
            <DialogDescription>Receipt #{formatReceiptNo(sale.receiptNo)}</DialogDescription>
          </DialogHeader>
          <DialogBody className="gap-6">
            <div className="rounded-lg bg-muted p-4 text-center">
              <div className="text-sm text-muted-foreground">Change</div>
              <div className="text-4xl font-semibold tabular-nums">{formatCentavos(sale.change)}</div>
              <div className="mt-1 text-sm text-muted-foreground">
                {formatCentavos(sale.amountPaid)} paid on {formatCentavos(sale.total)}
              </div>
            </div>
            {store && (
              // Folded away by default: the change is what matters now. Open it to check before handing it over.
              <div className="flex flex-col gap-2">
                <Button variant="ghost" size="sm" aria-expanded={showReceipt} onClick={() => setShowReceipt(!showReceipt)}>
                  {showReceipt ? "Hide receipt" : "View receipt"}
                </Button>
                {showReceipt && (
                  <div className="flex max-h-[40vh] justify-center overflow-y-auto rounded-lg bg-muted p-3">
                    <Receipt sale={sale} store={store} paperWidth={paperWidth} className="h-fit p-3 shadow-sm" />
                  </div>
                )}
              </div>
            )}
          </DialogBody>
          <DialogFooter className="gap-2 sm:flex-col">
            <Button autoFocus className="w-full" onClick={onDone}>
              New sale
            </Button>
            <Button variant="outline" className="w-full" onClick={() => onPrint(sale)}>
              <Printer data-icon="inline-start" />
              {autoPrint ? "Print again" : "Print receipt"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !charging && onOpenChange(next)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Take payment</DialogTitle>
          <DialogDescription>Cash can be more than what&apos;s due; the rest is change. GCash and card are exact.</DialogDescription>
        </DialogHeader>

        <form onSubmit={charge} noValidate className="contents">
          <DialogBody>
            <div className="grid grid-cols-3 gap-2 rounded-lg bg-muted p-3 text-center">
              <Total label="Due" value={total} />
              <Total label="Paid" value={tally.paid} />
              {tally.owed > 0 ? (
                <Total label="Still owed" value={tally.owed} tone="warn" />
              ) : (
                <Total label="Change" value={tally.change} tone="good" />
              )}
            </div>

            {rows.map((row, index) => (
              <div key={index} className="flex flex-col gap-2 rounded-lg border p-3">
                <div className="flex gap-2">
                  <Select
                    items={methodItems}
                    value={row.method}
                    onValueChange={(value) => value && update(index, { method: value as PaymentMethod })}
                  >
                    <SelectTrigger className="w-28" aria-label="Payment method">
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
                  <InputGroup>
                    <InputGroupAddon>
                      <InputGroupText>₱</InputGroupText>
                    </InputGroupAddon>
                    <InputGroupInput
                      aria-label={`${PAYMENT_LABELS[row.method]} amount`}
                      inputMode="decimal"
                      autoFocus={index === 0}
                      placeholder={exactOnEnter ? "Enter for exact" : "0.00"}
                      value={row.amount}
                      aria-invalid={!!row.amount.trim() && parsed[index].amount === 0}
                      onChange={(event) => update(index, { amount: event.target.value })}
                      onKeyDown={(event) => {
                        // The form can't submit itself here: Charge is disabled until an amount is in.
                        if (event.key === "Enter" && exactOnEnter) {
                          event.preventDefault();
                          void submit([{ method: "CASH", amount: total, reference: null }]);
                        }
                      }}
                    />
                  </InputGroup>
                  {rows.length > 1 && (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label="Remove this payment"
                      onClick={() => setRows(rows.filter((_, i) => i !== index))}
                    >
                      <X />
                    </Button>
                  )}
                </div>
                {row.method === "CASH" ? (
                  <div className="flex flex-wrap gap-1.5 empty:hidden">
                    {/* What this row still has to cover: due, less what the other rows pay. */}
                    {quickCash(Math.max(0, total - (tally.paid - parsed[index].amount)))
                      .filter((amount) => amount > 0)
                      .map((amount, i) => (
                      <Button
                        key={amount}
                        type="button"
                        size="sm"
                        // The first is the exact amount: the usual answer, so it stands out.
                        variant={i === 0 ? "default" : "outline"}
                        className="pointer-coarse:h-10"
                        onClick={() => update(index, { amount: (amount / 100).toFixed(2) })}
                      >
                        {i === 0 ? `Exact ${formatCentavos(amount)}` : formatCentavos(amount)}
                      </Button>
                    ))}
                  </div>
                ) : (
                  <Input
                    aria-label="Reference number"
                    placeholder="Reference no. (from the GCash or card slip)"
                    maxLength={60}
                    value={row.reference}
                    onChange={(event) => update(index, { reference: event.target.value })}
                  />
                )}
              </div>
            ))}

            {tally.nonCashOver && (
              <p className="text-sm text-destructive">GCash, card and other payments can&apos;t be more than what&apos;s due.</p>
            )}

            {printWarning && (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-dashed p-3 text-sm">
                <span className="text-muted-foreground">{printWarning}</span>
                <Button type="button" variant="outline" size="sm" onClick={onOpenPrinter}>
                  <Printer data-icon="inline-start" />
                  Printer
                </Button>
              </div>
            )}
          </DialogBody>

          <DialogFooter className="sm:justify-between">
            {rows.length < 5 ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() =>
                  setRows([
                    ...rows,
                    { method: "GCASH", amount: tally.owed > 0 ? (tally.owed / 100).toFixed(2) : "", reference: "" },
                  ])
                }
              >
                <Plus data-icon="inline-start" />
                Add payment
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit" size="lg" disabled={!canCharge}>
              {charging ? "Charging…" : `Charge ${formatCentavos(total)}`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Total({ label, value, tone }: { label: string; value: number; tone?: "warn" | "good" }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div
        className={cn(
          "text-lg font-semibold tabular-nums",
          tone === "warn" && "text-destructive",
          tone === "good" && "text-primary",
        )}
      >
        {formatCentavos(value)}
      </div>
    </div>
  );
}
