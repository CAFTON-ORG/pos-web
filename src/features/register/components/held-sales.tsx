"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldLabel } from "@/components/ui/field";
import { formatCentavos } from "@/features/products/lib/format";
import { heldBeforeToday, type HeldSale } from "../lib/held-sales";
import { priceCart } from "../lib/pricing";
import { itemCount } from "./cart-panel";

const time = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const day = (iso: string) => new Date(iso).toLocaleDateString([], { month: "short", day: "numeric" });

/** Puts the current sale aside, with an optional name to find it by. Enter holds it. */
export function HoldDialog({
  open,
  onHold,
  onOpenChange,
}: {
  open: boolean;
  onHold: (label: string | null) => void;
  onOpenChange: (open: boolean) => void;
}) {
  const [label, setLabel] = useState("");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>Hold this sale</DialogTitle>
          <DialogDescription>Ring up the next customer, then resume it from Held sales.</DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            onHold(label.trim() || null);
          }}
        >
          <DialogBody>
            <Field>
              <FieldLabel htmlFor="hold-label">Name it (optional)</FieldLabel>
              <Input
                id="hold-label"
                autoFocus
                maxLength={40}
                placeholder="Blue shirt, table 3…"
                value={label}
                onChange={(event) => setLabel(event.target.value)}
              />
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button type="submit">Hold sale</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** The held sales on this device: resume one, or drop it. */
export function HeldSalesDialog({
  open,
  sales,
  vatRegistered,
  cartHasItems,
  onResume,
  onDrop,
  onOpenChange,
}: {
  open: boolean;
  sales: HeldSale[];
  vatRegistered: boolean;
  /** A sale is in progress: resuming another holds it first. */
  cartHasItems: boolean;
  onResume: (sale: HeldSale) => void;
  onDrop: (sale: HeldSale) => void;
  onOpenChange: (open: boolean) => void;
}) {
  // The sale waiting for "hold the current one first?" to be answered.
  const [confirming, setConfirming] = useState<string | null>(null);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Held sales</DialogTitle>
          <DialogDescription>
            {sales.length === 0 ? "Nothing is on hold." : "Kept on this device until resumed or dropped."}
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <ul className="-mx-2 flex flex-col divide-y">
            {sales.map((sale) => {
              const { total } = priceCart(sale.cart.lines, sale.cart.orderDiscount, vatRegistered);
              const old = heldBeforeToday(sale);
              return (
                <li key={sale.id} className="flex flex-col gap-2 px-2 py-3">
                  <div className="flex items-center gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium">{sale.label ?? `Held at ${time(sale.heldAt)}`}</span>
                        {old && <Badge variant="destructive">Since {day(sale.heldAt)}</Badge>}
                      </div>
                      <div className="text-xs text-muted-foreground tabular-nums">
                        {itemCount(sale.cart.lines.length)} · {formatCentavos(total)}
                        {sale.label && ` · ${time(sale.heldAt)}`}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      className="pointer-coarse:h-10"
                      onClick={() => (cartHasItems ? setConfirming(sale.id) : onResume(sale))}
                    >
                      Resume
                    </Button>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      className="text-muted-foreground pointer-coarse:size-10"
                      aria-label={`Drop ${sale.label ?? "this held sale"}`}
                      onClick={() => onDrop(sale)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                  {confirming === sale.id && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted p-2 text-sm">
                      <span>The sale you&apos;re on now will be held first.</span>
                      <div className="flex gap-2">
                        <Button size="sm" variant="ghost" onClick={() => setConfirming(null)}>
                          Cancel
                        </Button>
                        <Button size="sm" onClick={() => onResume(sale)}>
                          Hold it and resume
                        </Button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
