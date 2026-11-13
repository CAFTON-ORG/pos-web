"use client";

import { useEffect, useRef } from "react";
import { BadgePercent, IdCard, Minus, MoreHorizontal, Plus, ShoppingCart, Trash2, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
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
import { fromMilli, isQuantity, quantityError, toMilli } from "@/features/products/lib/quantity";
import { lineShort } from "../lib/cart-stock";
import type { Cart } from "../hooks/use-cart";
import type { CartTotals } from "../lib/pricing";
import { modifiersText, SPECIAL_LABELS, type CartLine } from "../types";

/** Why this line can't be charged as it is, or null. */
export const lineProblem = (line: CartLine) => quantityError(line.quantity, line.unit, { allowZero: false });

/** The cart can't be charged as it stands: a quantity to fix, a pricing problem, or (when the store doesn't sell below zero) a short line. */
export const cartBlocked = (cart: Cart, totals: CartTotals, allowNegativeStock: boolean) =>
  cart.lines.length === 0 ||
  cart.lines.some(lineProblem) ||
  !!totals.problem ||
  (!allowNegativeStock && cart.lines.some((l) => !lineProblem(l) && lineShort(l)));

/** "1 item", "3 items". Counts lines, not pieces: 1.5 kg of rice is one item. */
export const itemCount = (n: number) => (n === 1 ? "1 item" : `${n} items`);

/** The line just added or counted up, to point it out. `key` changes on every add, even of the same item. */
export type CartFlash = { lineKey: string; key: number };

/** A keyboard shortcut's key, shown only where there's a keyboard to press it on. */
export function Shortcut({ keys }: { keys: string }) {
  return <Kbd className="ml-auto hidden pointer-fine:inline-flex">{keys}</Kbd>;
}

export function CartPanel({
  cart,
  totals,
  vatRegistered,
  allowNegativeStock,
  checkingStock,
  flash,
  onLineDiscount,
  onRemoveLine,
  onOrderDiscount,
  onSpecialDiscount,
  onCustomer,
  onCharge,
  className,
}: {
  cart: Cart;
  totals: CartTotals;
  vatRegistered: boolean;
  /** The store sells past zero, so a short line is only a warning. */
  allowNegativeStock: boolean;
  /** Stock is being looked up again before the payment dialog opens. */
  checkingStock: boolean;
  flash: CartFlash | null;
  onLineDiscount: (line: CartLine) => void;
  onRemoveLine: (line: CartLine) => void;
  onOrderDiscount: () => void;
  onSpecialDiscount: () => void;
  /** Find, add or remove the sale's customer. */
  onCustomer: () => void;
  onCharge: () => void;
  className?: string;
}) {
  const hasSpecial = cart.lines.some((l) => l.special);
  // pos-api won't sell what isn't on hand, so catch it here, before the customer pays.
  const short = allowNegativeStock ? 0 : cart.lines.filter((l) => !lineProblem(l) && lineShort(l)).length;
  const invalid = cartBlocked(cart, totals, allowNegativeStock);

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
            key={line.key}
            line={line}
            lineTotal={totals.lines[index]?.lineTotal ?? 0}
            cart={cart}
            allowNegativeStock={allowNegativeStock}
            flashKey={flash?.lineKey === line.key ? flash.key : null}
            onDiscount={() => onLineDiscount(line)}
            onRemove={() => onRemoveLine(line)}
          />
        ))}
      </ul>

      <div className="flex flex-col gap-3 border-t p-4">
        <Button
          variant={cart.customer ? "secondary" : "outline"}
          size="sm"
          className="justify-start pointer-coarse:h-10"
          onClick={onCustomer}
          aria-label={cart.customer ? `Customer: ${cart.customer.name}. Change` : "Attach a customer"}
        >
          <UserRound data-icon="inline-start" />
          {cart.customer ? (
            <span className="min-w-0 truncate">
              {cart.customer.name}
              {cart.customer.phone && (
                <span className="font-normal text-muted-foreground"> · {cart.customer.phone}</span>
              )}
            </span>
          ) : (
            "Customer"
          )}
          <Shortcut keys="F6" />
        </Button>
        <div className="flex flex-col gap-1.5">
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="flex-1 pointer-coarse:h-10"
              onClick={onOrderDiscount}
              disabled={hasSpecial}
            >
              <BadgePercent data-icon="inline-start" />
              {cart.orderDiscount ? "Edit discount" : "Discount"}
              <Shortcut keys="F4" />
            </Button>
            <Button variant="outline" size="sm" className="flex-1 pointer-coarse:h-10" onClick={onSpecialDiscount}>
              <IdCard data-icon="inline-start" />
              {cart.specialDiscount ? "Senior/PWD · Edit" : "Senior/PWD"}
              <Shortcut keys="F8" />
            </Button>
          </div>
          {/* Said here, not in a tooltip: touch screens never show those. */}
          {hasSpecial && (
            <p className="text-xs text-muted-foreground">No discount on the whole sale with Senior/PWD.</p>
          )}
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
                    ? `${SPECIAL_LABELS[cart.specialDiscount.type]} · ${cart.specialDiscount.name}`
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
        {short > 0 && (
          <p className="text-sm text-destructive">
            {short === 1 ? "1 item is" : `${short} items are`} short on stock. Lower the quantity or remove it to charge.
          </p>
        )}
        <Button size="lg" className="h-12 text-base" disabled={invalid || checkingStock} onClick={onCharge}>
          {checkingStock ? (
            <>
              <Spinner data-icon="inline-start" />
              Checking stock…
            </>
          ) : (
            <>
              Charge {formatCentavos(totals.total)}
              <Shortcut keys="F12" />
            </>
          )}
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
  allowNegativeStock,
  flashKey,
  onDiscount,
  onRemove,
}: {
  line: CartLine;
  lineTotal: number;
  cart: Cart;
  allowNegativeStock: boolean;
  /** Set when this line was just added or counted up. */
  flashKey: number | null;
  onDiscount: () => void;
  onRemove: () => void;
}) {
  const problem = lineProblem(line);
  const counted = line.unit.precision === 0;
  const short = !problem && lineShort(line);
  const atOne = !isQuantity(line.quantity) || toMilli(line.quantity) <= 1000;
  const step = (delta: number) => {
    const next = Math.max(1000, toMilli(line.quantity) + delta * 1000);
    cart.setQuantity(line.key, fromMilli(next, 0));
  };

  // New lines go to the bottom of the list: bring this one into view when it changes.
  const row = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (flashKey !== null) row.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [flashKey]);

  return (
    <li ref={row} className="relative flex flex-col gap-2 px-4 py-3">
      {flashKey !== null && (
        // Re-keyed on every add, so the fade replays even for the same line.
        <span
          key={flashKey}
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-primary/15 animate-out fade-out fill-mode-forwards duration-1000"
        />
      )}
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium">
            {line.productName}
            {line.variantName && <span className="text-muted-foreground"> · {line.variantName}</span>}
          </div>
          {line.modifiers.length > 0 && (
            <div className="truncate text-xs text-muted-foreground">{modifiersText(line.modifiers)}</div>
          )}
          <div className="text-xs tabular-nums text-muted-foreground">
            {formatCentavos(line.unitPrice)} / {line.unit.symbol}
          </div>
        </div>
        <div className="text-right text-sm font-medium tabular-nums">{formatCentavos(lineTotal)}</div>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                className="pointer-coarse:size-10"
                aria-label={`Options for ${line.productName}`}
              />
            }
          >
            <MoreHorizontal />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            <DropdownMenuGroup>
              <DropdownMenuItem onClick={onDiscount} disabled={line.special}>
                <BadgePercent />
                Discount
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onClick={onRemove}>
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
            {/* At one, "one less" would do nothing: it removes the line instead. */}
            {atOne ? (
              <Button
                size="icon-sm"
                variant="outline"
                className="text-destructive pointer-coarse:size-10"
                aria-label={`Remove ${line.productName}`}
                onClick={onRemove}
              >
                <Trash2 />
              </Button>
            ) : (
              <Button
                size="icon-sm"
                variant="outline"
                className="pointer-coarse:size-10"
                aria-label="One less"
                onClick={() => step(-1)}
              >
                <Minus />
              </Button>
            )}
            <InputGroup className="h-7 w-16 pointer-coarse:h-10">
              <InputGroupInput
                aria-label={`Quantity of ${line.productName}`}
                inputMode="numeric"
                className="text-center"
                value={line.quantity}
                aria-invalid={!!problem}
                onChange={(event) => cart.setQuantity(line.key, event.target.value)}
              />
            </InputGroup>
            <Button
              size="icon-sm"
              variant="outline"
              className="pointer-coarse:size-10"
              aria-label="One more"
              onClick={() => step(1)}
            >
              <Plus />
            </Button>
          </div>
        ) : (
          <InputGroup className="h-7 w-32 pointer-coarse:h-10">
            <InputGroupInput
              aria-label={`Amount of ${line.productName}`}
              inputMode="decimal"
              value={line.quantity}
              aria-invalid={!!problem}
              onChange={(event) => cart.setQuantity(line.key, event.target.value)}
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
        <p className={cn("text-xs", allowNegativeStock ? "text-muted-foreground" : "text-destructive")}>
          Only {formatQuantity(line.onHand!, line.unit)} in stock
          {allowNegativeStock ? ": the rest takes stock below zero." : "."}
        </p>
      )}
    </li>
  );
}
