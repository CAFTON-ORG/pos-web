"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Expand,
  Hourglass,
  Maximize2,
  Minimize2,
  Pause,
  Printer,
  ShoppingCart,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { PageHeader } from "@/components/shared/page-header";
import { ApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { useMe } from "@/features/auth/hooks/use-me";
import { useStoreSettings } from "@/features/products/hooks/use-store-settings";
import { formatCentavos, formatQuantity } from "@/features/products/lib/format";
import { fromMilli, isQuantity, toMilli } from "@/features/products/lib/quantity";
import type { Product, ProductVariant } from "@/features/products/types";
import { useReceiptPrinter } from "@/features/receipts/hooks/use-receipt-printer";
import { usePrinterPrefs } from "@/features/receipts/lib/printer-prefs";
import { PrinterSettingsDialog } from "@/features/receipts/components/printer-settings-dialog";
import { sampleSale } from "@/features/receipts/lib/sample-sale";
import { lineKey, useCart } from "../hooks/use-cart";
import { useCartStock } from "../hooks/use-cart-stock";
import { useCheckout } from "../hooks/use-checkout";
import { lineLabel, lineShort } from "../lib/cart-stock";
import { priceCart } from "../lib/pricing";
import { beep, setScanSound, useScanSound } from "../lib/scan-sound";
import {
  enterBrowserFullScreen,
  setRegisterFullScreen,
  useBrowserFullScreen,
  useRegisterFullScreen,
  useWakeLock,
} from "../lib/full-screen";
import { holdSale, MAX_HELD, releaseHeld, restoreHeld, useHeldSales, type HeldSale } from "../lib/held-sales";
import { HeldSalesDialog, HoldDialog } from "./held-sales";
import { modifiersText, type CartLine, type CartModifier } from "../types";
import { AddItemDialog, modifierGroupsOf } from "./add-item-dialog";
import { CustomerDialog } from "./customer-dialog";
import { CartPanel, cartBlocked, itemCount, lineProblem, Shortcut, type CartFlash } from "./cart-panel";
import { LineDiscountDialog, OrderDiscountDialog, SpecialDiscountDialog } from "./discount-dialogs";
import { isOut, ItemBrowser, sellable } from "./item-browser";
import { PaymentDialog, type Payment } from "./payment-dialog";

/** The cashier's screen: find items on the left, the sale on the right. */
export function RegisterView() {
  const cart = useCart();
  const stock = useCartStock(cart);
  const { data: settings } = useStoreSettings();
  const vatRegistered = settings?.vatRegistered ?? false;
  const allowNegativeStock = settings?.allowNegativeStock ?? false;
  const totals = priceCart(cart.lines, cart.orderDiscount, vatRegistered);
  const checkout = useCheckout();
  const printer = useReceiptPrinter();
  const { autoPrint, paperWidth } = usePrinterPrefs();
  const [printerOpen, setPrinterOpen] = useState(false);
  const sound = useScanSound();
  const fullScreen = useRegisterFullScreen();
  const browserFullScreen = useBrowserFullScreen();
  useWakeLock(fullScreen);
  const { data: me } = useMe();
  const scanInput = useRef<HTMLInputElement>(null);
  // The line just added (highlighted in the cart) and what a screen reader hears about it.
  const [flash, setFlash] = useState<CartFlash | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const [picking, setPicking] = useState<{ product: Product; variant?: ProductVariant } | null>(null);
  const [discountLine, setDiscountLine] = useState<CartLine | null>(null);
  const [orderDiscountOpen, setOrderDiscountOpen] = useState(false);
  const [specialOpen, setSpecialOpen] = useState(false);
  const [customerOpen, setCustomerOpen] = useState(false);
  // A fresh payment dialog per attempt, so each checkout gets its own request id.
  const [paymentAttempt, setPaymentAttempt] = useState(0);
  const [paying, setPaying] = useState(false);
  const [checkingStock, setCheckingStock] = useState(false);
  // What was entered on an attempt pos-api turned down for stock, to fill in the next one.
  const [carriedPayments, setCarriedPayments] = useState<Payment[] | null>(null);
  const [saleSheetOpen, setSaleSheetOpen] = useState(false);
  const undoToast = useRef<string | number | null>(null);
  const held = useHeldSales();
  const [holdOpen, setHoldOpen] = useState(false);
  const [heldOpen, setHeldOpen] = useState(false);

  // After anything that takes focus, go back to the scan box so the next scan lands there.
  const refocus = () => setTimeout(() => scanInput.current?.focus(), 0);

  /** Adds to the cart, unless that's more than is on hand. Says why when it doesn't. */
  function addVariant(product: Product, variant: ProductVariant, quantity: string, modifiers: CartModifier[] = []) {
    const onlyOne = sellable(product).length === 1 && variant.name === "Regular";
    const label = lineLabel({ productName: product.name, variantName: onlyOne ? null : variant.name });
    // Every line of this item counts against its stock, whatever its modifiers.
    const inCart = cart.lines.filter((l) => l.variantId === variant.id);
    // The cart's copy is kept current (useCartStock); the grid's may be older.
    const onHand = inCart.length > 0 ? inCart[0].onHand : (variant.stock?.quantity ?? null);
    const wanted =
      toMilli(quantity) + inCart.reduce((sum, l) => sum + (isQuantity(l.quantity) ? toMilli(l.quantity) : 0), 0);
    if (!allowNegativeStock && onHand !== null && wanted > toMilli(onHand)) {
      toast.error(
        toMilli(onHand) <= 0
          ? `${label} is out of stock.`
          : `Only ${formatQuantity(onHand, variant.unit)} of ${label} in stock.`,
      );
      return false;
    }

    // A new sale has started: the cleared one can't be brought back over it.
    if (undoToast.current !== null) toast.dismiss(undoToast.current);
    undoToast.current = null;
    setFlash({ lineKey: lineKey(variant.id, modifiers), key: Date.now() });
    const inSale = fromMilli(wanted, variant.unit.precision);
    const withChoices = modifiers.length ? ` with ${modifiersText(modifiers)}` : "";
    setAnnouncement(
      `Added ${label}${withChoices}, ${variant.unit.precision === 0 ? inSale : `${inSale} ${variant.unit.symbol}`} in sale.`,
    );
    cart.add({
      variantId: variant.id,
      productId: product.id,
      productName: product.name,
      variantName: onlyOne ? null : variant.name,
      imageUrl: product.imageUrl,
      unit: variant.unit,
      unitPrice: modifiers.reduce((sum, m) => sum + m.priceDelta, variant.price),
      modifiers,
      quantity,
      onHand: variant.stock?.quantity ?? null,
    });
    return true;
  }

  function pickProduct(product: Product) {
    const variants = sellable(product);
    if (!allowNegativeStock && variants.every(isOut)) {
      toast.error(`${product.name} is out of stock.`);
      refocus();
    } else if (variants.length === 1 && variants[0].unit.precision === 0 && modifierGroupsOf(product).length === 0) {
      addVariant(product, variants[0], "1");
      refocus();
    } else {
      setPicking({ product });
    }
  }

  function scanned(product: Product, variant: ProductVariant) {
    if (variant.unit.precision === 0 && modifierGroupsOf(product).length === 0) {
      beep(addVariant(product, variant, "1") ? "ok" : "error");
      refocus();
    } else if (!allowNegativeStock && isOut(variant)) {
      beep("error");
      toast.error(`${lineLabel({ productName: product.name, variantName: variant.name })} is out of stock.`);
    } else {
      beep("ok");
      setPicking({ product, variant });
    }
  }

  /** Empties the cart, with an Undo for as long as no new sale has started. */
  /** The sale as it stands, to hold or bring back. */
  const current = () => ({
    lines: cart.lines,
    orderDiscount: cart.orderDiscount,
    specialDiscount: cart.specialDiscount,
    customer: cart.customer,
  });

  function clearSale(message: string) {
    const saved = current();
    cart.clear();
    setCarriedPayments(null);
    setFlash(null);
    undoToast.current = toast(message, {
      action: { label: "Undo", onClick: () => cart.restore(saved) },
      duration: 10_000,
    });
    refocus();
  }

  /** Clears the cart for the next customer without an Undo: the sale is kept, just elsewhere. */
  function emptyCart() {
    if (undoToast.current !== null) toast.dismiss(undoToast.current);
    undoToast.current = null;
    cart.clear();
    setCarriedPayments(null);
    setFlash(null);
  }

  function hold(label: string | null) {
    if (!holdSale(current(), label ?? cart.customer?.name ?? null)) {
      toast.error(`${MAX_HELD} sales are already on hold. Resume or drop one first.`);
      return;
    }
    emptyCart();
    setHoldOpen(false);
    setSaleSheetOpen(false);
    toast.success(label ? `"${label}" is on hold.` : "Sale on hold.");
    refocus();
  }

  /** Brings a held sale back; one in progress is held in its place. useCartStock re-checks its items. */
  function resume(sale: HeldSale) {
    releaseHeld(sale.id);
    if (cart.lines.length > 0) {
      holdSale(current(), cart.customer?.name ?? null);
    }
    emptyCart();
    cart.restore(sale.cart);
    setHeldOpen(false);
    toast.success(sale.label ? `Resumed "${sale.label}".` : "Held sale resumed.");
    refocus();
  }

  function drop(sale: HeldSale) {
    releaseHeld(sale.id);
    toast(sale.label ? `"${sale.label}" dropped.` : "Held sale dropped.", {
      action: { label: "Undo", onClick: () => restoreHeld(sale) },
      duration: 10_000,
    });
  }

  function removeLine(line: CartLine) {
    if (cart.lines.length === 1) clearSale(`${lineLabel(line)} removed. The sale is empty.`);
    else cart.remove(line.key);
  }

  /** Opens the payment dialog after looking stock up again: better to find a short item now than after paying. */
  async function startCharge() {
    if (!allowNegativeStock) {
      setCheckingStock(true);
      const lines = await stock.refresh();
      setCheckingStock(false);
      // Null: couldn't check (offline). pos-api checks again anyway.
      if (lines) {
        // Something was dropped: useCartStock says what. Let the cashier see the new total first.
        if (lines.length !== cart.lines.length) return;
        const short = lines.filter((l) => !lineProblem(l) && lineShort(l));
        if (short.length > 0) {
          toast.error(
            short.length === 1
              ? `Stock changed: only ${formatQuantity(short[0].onHand!, short[0].unit)} of ${lineLabel(short[0])} left.`
              : `Stock changed: ${short.length} items are short.`,
          );
          return;
        }
      }
    }
    setPaymentAttempt((n) => n + 1);
    setPaying(true);
  }

  async function charge(requestId: string, payments: Payment[]) {
    try {
      return await checkout.mutateAsync({
        clientRequestId: requestId,
        customerId: cart.customer?.id ?? null,
        items: cart.lines.map((l) => ({
          variantId: l.variantId,
          quantity: l.quantity.trim(),
          lineDiscount: l.lineDiscount,
          special: l.special,
          modifiers: l.modifiers.map((m) => m.id),
        })),
        orderDiscount: cart.orderDiscount,
        specialDiscount: cart.specialDiscount,
        payments,
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        // Sold out meanwhile (another register). Back to the cart to fix it, keeping what was entered.
        setCarriedPayments(payments);
        setPaying(false);
        void stock.refresh();
        toast.error(`${error.message} Fix the sale, then charge again.`);
      } else {
        toast.error(error instanceof ApiError ? error.message : "The sale didn't go through. Please try again.");
      }
      throw error;
    }
  }

  // Keyboard shortcuts for a scanner-and-keyboard counter. Dialogs handle their own keys (Esc closes them).
  const dialogOpen =
    !!picking ||
    !!discountLine ||
    orderDiscountOpen ||
    specialOpen ||
    customerOpen ||
    paying ||
    printerOpen ||
    holdOpen ||
    heldOpen;
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (dialogOpen || event.altKey || event.ctrlKey || event.metaKey) return;
      const hasLines = cart.lines.length > 0;
      const actions: Record<string, (() => void) | null> = {
        F2: () => scanInput.current?.focus(),
        F4: hasLines && !cart.lines.some((l) => l.special) ? () => setOrderDiscountOpen(true) : null,
        // Any time, even before the first item: customers often say who they are first.
        F6: () => setCustomerOpen(true),
        F8: hasLines ? () => setSpecialOpen(true) : null,
        F12:
          !cartBlocked(cart, totals, allowNegativeStock) && !checkingStock ? () => void startCharge() : null,
        // F11 is the browser's own full screen; this one also drops the side nav.
        F10: () => setRegisterFullScreen(!fullScreen),
        Escape: () => scanInput.current?.focus(),
      };
      if (!(event.key in actions)) return;
      // Claim the F-keys even when they do nothing right now (F12 would open the browser's dev tools).
      if (event.key !== "Escape") event.preventDefault();
      actions[event.key]?.();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  function finishSale() {
    cart.clear();
    setCarriedPayments(null);
    setPaying(false);
    setSaleSheetOpen(false);
    refocus();
  }

  const cartPanel = (
    <CartPanel
      cart={cart}
      totals={totals}
      vatRegistered={vatRegistered}
      allowNegativeStock={allowNegativeStock}
      checkingStock={checkingStock}
      flash={flash}
      onLineDiscount={setDiscountLine}
      onRemoveLine={removeLine}
      onOrderDiscount={() => setOrderDiscountOpen(true)}
      onSpecialDiscount={() => setSpecialOpen(true)}
      onCustomer={() => setCustomerOpen(true)}
      onCharge={() => void startCharge()}
      className="flex-1"
    />
  );
  const lineCount = cart.lines.length;
  const saleActions = (
    <div className="flex flex-wrap items-center justify-end gap-1">
      {held.length > 0 && (
        <Button variant="outline" size="sm" onClick={() => setHeldOpen(true)}>
          <Hourglass data-icon="inline-start" />
          Held · {held.length}
        </Button>
      )}
      {lineCount > 0 && (
        <>
          <Button variant="ghost" size="sm" onClick={() => setHoldOpen(true)}>
            <Pause data-icon="inline-start" />
            Hold
          </Button>
          <Button variant="ghost" size="sm" onClick={() => clearSale("Sale cleared.")}>
            <Trash2 data-icon="inline-start" />
            Clear
          </Button>
        </>
      )}
    </div>
  );

  const headerActions = (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        size="icon-sm"
        aria-pressed={sound}
        aria-label={sound ? "Scan sound on" : "Scan sound off"}
        title={sound ? "Scan sound on" : "Scan sound off"}
        onClick={() => setScanSound(!sound)}
      >
        {sound ? <Volume2 /> : <VolumeX />}
      </Button>
      {/* What the app knows: the roll width and whether receipts print by themselves. Whether a
          printer is plugged in is the browser's print dialog's business. */}
      <Button variant="outline" size="sm" onClick={() => setPrinterOpen(true)}>
        <Printer data-icon="inline-start" />
        Printer
        <span className="font-normal text-muted-foreground">
          · {paperWidth} mm{autoPrint ? ", auto" : ""}
        </span>
      </Button>
      {/* After a reload the mode is back but the browser's full screen isn't: that needs a tap. */}
      {fullScreen && browserFullScreen.supported && !browserFullScreen.active && (
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="Hide the browser's tabs and address bar"
          title="Hide the browser's tabs and address bar"
          onClick={enterBrowserFullScreen}
        >
          <Expand />
        </Button>
      )}
      <Button variant="outline" size="sm" onClick={() => setRegisterFullScreen(!fullScreen)}>
        {fullScreen ? <Minimize2 data-icon="inline-start" /> : <Maximize2 data-icon="inline-start" />}
        {fullScreen ? "Exit full screen" : "Full screen"}
        <Shortcut keys="F10" />
      </Button>
    </div>
  );

  return (
    <div
      className={cn(
        "flex flex-col pb-20 lg:pb-0",
        // Exactly the main panel's room for a page (the layout sets --page-height; full screen too).
        "lg:h-(--page-height)",
      )}
    >
      {fullScreen ? (
        // Full screen: one slim bar instead of the page header, and who's on the register, since the
        // side nav (which shows it) is gone.
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-baseline gap-2">
            <h1 className="truncate text-lg font-semibold">{settings?.store.name ?? "Register"}</h1>
            {me && <span className="truncate text-sm text-muted-foreground">{me.name}</span>}
          </div>
          {headerActions}
        </div>
      ) : (
        <PageHeader title="Register" description="Scan or tap items, then charge." action={headerActions} />
      )}
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <div className="grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 lg:overflow-y-auto lg:pr-1">
          <ItemBrowser
            ref={scanInput}
            allowNegativeStock={allowNegativeStock}
            onPickProduct={pickProduct}
            onScanned={scanned}
          />
        </div>
        <aside className="hidden min-h-0 flex-col rounded-lg border bg-card lg:flex" aria-label="Current sale">
          <div className="flex min-h-12 items-center justify-between gap-2 border-b py-1 pr-2 pl-4">
            <h2 className="text-sm font-semibold">
              Current sale
              {lineCount > 0 && <span className="font-normal text-muted-foreground"> · {itemCount(lineCount)}</span>}
            </h2>
            {saleActions}
          </div>
          {cartPanel}
        </aside>
      </div>

      {/* Phones and tablets: the sale lives in a sheet behind this bar. */}
      <div className="fixed inset-x-0 bottom-0 z-10 flex gap-2 border-t bg-background p-3 lg:hidden">
        {/* Empty, there's no sheet worth opening; held sales stay reachable beside it. */}
        <Button
          className="h-12 flex-1 justify-between text-base"
          disabled={lineCount === 0}
          onClick={() => setSaleSheetOpen(true)}
        >
          <span className="flex items-center gap-2">
            <ShoppingCart />
            {lineCount === 0 ? "No items yet" : itemCount(lineCount)}
          </span>
          <span className="tabular-nums">{formatCentavos(totals.total)}</span>
        </Button>
        {lineCount === 0 && held.length > 0 && (
          <Button variant="outline" className="h-12" onClick={() => setHeldOpen(true)}>
            <Hourglass data-icon="inline-start" />
            Held · {held.length}
          </Button>
        )}
      </div>
      <Sheet open={saleSheetOpen} onOpenChange={setSaleSheetOpen}>
        <SheetContent side="bottom" className="flex max-h-[90vh] flex-col">
          {/* Room on the right for the sheet's close button. */}
          <SheetHeader className="flex-row items-center justify-between border-b pr-14">
            <SheetTitle>Current sale</SheetTitle>
            {saleActions}
          </SheetHeader>
          {cartPanel}
        </SheetContent>
      </Sheet>

      <AddItemDialog
        key={picking ? `add-${picking.product.id}:${picking.variant?.id ?? ""}` : "add-closed"}
        product={picking?.product ?? null}
        initialVariant={picking?.variant}
        allowNegativeStock={allowNegativeStock}
        onAdd={(variant, quantity, modifiers) => {
          // More than is on hand: stay open so the amount can be lowered.
          if (!addVariant(picking!.product, variant, quantity, modifiers)) return;
          setPicking(null);
          refocus();
        }}
        onOpenChange={(open) => {
          if (!open) {
            setPicking(null);
            refocus();
          }
        }}
      />

      <LineDiscountDialog
        key={discountLine ? `line-discount-${discountLine.key}` : "line-discount-closed"}
        line={discountLine}
        // By id: every cart change makes new line objects, so the one held here may be stale.
        gross={discountLine ? (totals.lines[cart.lines.findIndex((l) => l.key === discountLine.key)]?.gross ?? 0) : 0}
        onSave={(amount) => {
          cart.setLineDiscount(discountLine!.key, amount);
          setDiscountLine(null);
          refocus();
        }}
        onOpenChange={(open) => {
          if (!open) {
            setDiscountLine(null);
            refocus();
          }
        }}
      />

      <OrderDiscountDialog
        key={orderDiscountOpen ? "order-discount-open" : "order-discount-closed"}
        open={orderDiscountOpen}
        current={cart.orderDiscount}
        eligible={totals.total + totals.orderDiscount}
        onSave={(discount) => {
          cart.setOrderDiscount(discount);
          setOrderDiscountOpen(false);
          refocus();
        }}
        onOpenChange={(open) => {
          setOrderDiscountOpen(open);
          if (!open) refocus();
        }}
      />

      <SpecialDiscountDialog
        key={specialOpen ? "special-open" : "special-closed"}
        open={specialOpen}
        lines={cart.lines}
        current={cart.specialDiscount}
        onSave={(discount, keys) => {
          if (discount && cart.orderDiscount) {
            cart.setOrderDiscount(null);
            toast.info("The discount on the whole sale was removed: it can't be combined with Senior/PWD.");
          }
          cart.setSpecial(discount, keys);
          setSpecialOpen(false);
          refocus();
        }}
        onOpenChange={(open) => {
          setSpecialOpen(open);
          if (!open) refocus();
        }}
      />

      <CustomerDialog
        key={customerOpen ? "customer-open" : "customer-closed"}
        open={customerOpen}
        current={cart.customer}
        onPick={(customer) => {
          cart.setCustomer(customer);
          setCustomerOpen(false);
          refocus();
        }}
        onOpenChange={(open) => {
          setCustomerOpen(open);
          if (!open) refocus();
        }}
      />

      <PaymentDialog
        key={paymentAttempt}
        open={paying}
        total={totals.total}
        initialPayments={carriedPayments}
        store={settings?.store ?? null}
        paperWidth={paperWidth}
        autoPrint={autoPrint && printer.ready}
        printWarning={
          // The receipt is built from the store's details: without them there's nothing to print yet.
          autoPrint && !printer.ready ? "The receipt won't print by itself: the store's details haven't loaded." : null
        }
        onCharge={charge}
        onPrint={printer.print}
        onOpenPrinter={() => setPrinterOpen(true)}
        onDone={finishSale}
        onOpenChange={(open) => {
          setPaying(open);
          if (!open) refocus();
        }}
      />

      <HoldDialog
        key={holdOpen ? "hold-open" : "hold-closed"}
        open={holdOpen}
        onHold={hold}
        onOpenChange={(open) => {
          setHoldOpen(open);
          if (!open) refocus();
        }}
      />

      <HeldSalesDialog
        key={heldOpen ? "held-open" : "held-closed"}
        open={heldOpen}
        sales={held}
        vatRegistered={vatRegistered}
        cartHasItems={lineCount > 0}
        onResume={resume}
        onDrop={drop}
        onOpenChange={(open) => {
          setHeldOpen(open);
          if (!open) refocus();
        }}
      />

      <PrinterSettingsDialog
        open={printerOpen}
        onTestPrint={() => printer.print(sampleSale(vatRegistered), { sample: true })}
        onOpenChange={setPrinterOpen}
      />
      {printer.printArea}
    </div>
  );
}
