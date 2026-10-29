"use client";

import { BadgePercent, IdCard, Minus, MoreHorizontal, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { formatCentavos, formatQuantity } from "@/features/products/lib/format";
import { fromMilli, quantityError, toMilli } from "@/features/products/lib/quantity";
import type { Cart } from "../hooks/use-cart";
import type { CartTotals } from "../lib/pricing";
import { SPECIAL_LABELS, type CartLine } from "../types";

/** Why this line can't be charged as it is, or null. */
export const lineProblem = (line: CartLine) => quantityError(line.quantity, line.unit, { allowZero: false });

export function CartPanel({
  cart,
  totals,
  vatRegistered,
  onLineDiscount,
  onOrderDiscount,
  onSpecialDiscount,
  onCharge,
  className,
}: {
  cart: Cart;
  totals: CartTotals;
  vatRegistered: boolean;
  onLineDiscount: (line: CartLine) => void;
  onOrderDiscount: () => void;
  onSpecialDiscount: () => void;
  onCharge: () => void;
  className?: string;
}) {
  const hasSpecial = cart.lines.some((l) => l.special);
  const invalid = cart.lines.some(lineProblem) || !!totals.problem;

  if (cart.lines.length === 0) {
    return (
      <div className={cn("flex flex-col items-center justify-center gap-2 p-8 text-center text-muted-foreground", className)}>
        <ShoppingCart className="size-8" />
        <p className="text-sm">Scan or tap an item to start a sale.</p>
      </div>
    );
  }

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      <ul className="flex-1 divide-y overflow-y-auto">
        {cart.lines.map((line, index) => (
          <CartRow
            key={line.variantId}
            line={line}
            lineTotal={totals.lines[index]?.lineTotal ?? 0}
            cart={cart}
            onDiscount={() => onLineDiscount(line)}
          />
        ))}
      </ul>

      <div className="flex flex-col gap-3 border-t p-4">
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={onOrderDiscount}
            disabled={hasSpecial}
            title={hasSpecial ? "Not with a Senior/PWD discount" : undefined}
          >
            <BadgePercent data-icon="inline-start" />
            {cart.orderDiscount ? "Edit discount" : "Discount"}
          </Button>
          <Button variant="outline" size="sm" className="flex-1" onClick={onSpecialDiscount}>
            <IdCard data-icon="inline-start" />
            Senior/PWD
          </Button>
          <Button variant="ghost" size="sm" aria-label="Clear the sale" onClick={cart.clear}>
            <Trash2 />
          </Button>
        </div>

        <dl className="flex flex-col gap-1 text-sm">
          <Row label="Subtotal" value={totals.subtotal} />
          {totals.lessVat > 0 && <Row label="Less VAT (Senior/PWD)" value={-totals.lessVat} />}
          {totals.discountTotal > 0 && (
            <Row
              label={
                cart.orderDiscount
                  ? `Discounts · ${cart.orderDiscount.reason}`
                  : cart.specialDiscount
                    ? `${SPECIAL_LABELS[cart.specialDiscount.type]} discount`
                    : "Discounts"
              }
              value={-totals.discountTotal}
            />
          )}
          {vatRegistered && (
            <div className="mt-1 grid grid-cols-3 gap-2 text-xs text-muted-foreground">
              <span>VATable {formatCentavos(totals.vatableSales)}</span>
              <span>VAT {formatCentavos(totals.vatAmount)}</span>
              <span>Exempt {formatCentavos(totals.vatExemptSales)}</span>
            </div>
          )}
          <Separator className="my-1" />
          <div className="flex items-baseline justify-between">
            <dt className="font-medium">Total</dt>
            <dd className="text-2xl font-semibold tabular-nums">{formatCentavos(totals.total)}</dd>
          </div>
        </dl>

        {totals.problem && <p className="text-sm text-destructive">{totals.problem}</p>}
        <Button size="lg" className="h-12 text-base" disabled={invalid} onClick={onCharge}>
          Charge {formatCentavos(totals.total)}
        </Button>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="truncate text-muted-foreground">{label}</dt>
      <dd className="tabular-nums">{value < 0 ? `−${formatCentavos(-value)}` : formatCentavos(value)}</dd>
    </div>
  );
}

function CartRow({
  line,
  lineTotal,
  cart,
  onDiscount,
}: {
  line: CartLine;
  lineTotal: number;
  cart: Cart;
  onDiscount: () => void;
}) {
  const problem = lineProblem(line);
  const counted = line.unit.precision === 0;
  const short = !problem && line.onHand !== null && toMilli(line.quantity) > toMilli(line.onHand);
  const step = (delta: number) => {
    const next = Math.max(1000, toMilli(line.quantity) + delta * 1000);
    cart.setQuantity(line.variantId, fromMilli(next, 0));
  };

  return (
    <li className="flex flex-col gap-2 px-4 py-3">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium">
            {line.productName}
            {line.variantName && <span className="text-muted-foreground"> · {line.variantName}</span>}
          </div>
          <div className="text-xs tabular-nums text-muted-foreground">
            {formatCentavos(line.unitPrice)} / {line.unit.symbol}
          </div>
        </div>
        <div className="text-right text-sm font-medium tabular-nums">{formatCentavos(lineTotal)}</div>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="ghost" size="icon-sm" aria-label={`Options for ${line.productName}`} />}
          >
            <MoreHorizontal />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            <DropdownMenuGroup>
              <DropdownMenuItem onClick={onDiscount} disabled={line.special}>
                <BadgePercent />
                Discount
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onClick={() => cart.remove(line.variantId)}>
                <Trash2 />
                Remove
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {counted ? (
          <div className="flex items-center gap-1">
            <Button size="icon-sm" variant="outline" aria-label="One less" onClick={() => step(-1)}>
              <Minus />
            </Button>
            <InputGroup className="h-7 w-16">
              <InputGroupInput
                aria-label={`Quantity of ${line.productName}`}
                inputMode="numeric"
                className="text-center"
                value={line.quantity}
                aria-invalid={!!problem}
                onChange={(event) => cart.setQuantity(line.variantId, event.target.value)}
              />
            </InputGroup>
            <Button size="icon-sm" variant="outline" aria-label="One more" onClick={() => step(1)}>
              <Plus />
            </Button>
          </div>
        ) : (
          <InputGroup className="h-7 w-32">
            <InputGroupInput
              aria-label={`Amount of ${line.productName}`}
              inputMode="decimal"
              value={line.quantity}
              aria-invalid={!!problem}
              onChange={(event) => cart.setQuantity(line.variantId, event.target.value)}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupText>{line.unit.symbol}</InputGroupText>
            </InputGroupAddon>
          </InputGroup>
        )}
        {line.special && <Badge variant="secondary">Senior/PWD</Badge>}
        {line.lineDiscount > 0 && <Badge variant="secondary">−{formatCentavos(line.lineDiscount)}</Badge>}
      </div>

      {problem && <p className="text-xs text-destructive">{problem}</p>}
      {short && (
        <p className="text-xs text-destructive">Only {formatQuantity(line.onHand!, line.unit)} in stock.</p>
      )}
    </li>
  );
}
