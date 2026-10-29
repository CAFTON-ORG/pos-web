"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { Printer, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { PageHeader } from "@/components/shared/page-header";
import { ApiError } from "@/lib/api/client";
import { useStoreSettings } from "@/features/products/hooks/use-store-settings";
import { formatCentavos } from "@/features/products/lib/format";
import type { Product, ProductVariant } from "@/features/products/types";
import { useReceiptPrinter } from "@/features/receipts/hooks/use-receipt-printer";
import { usePrinterPrefs } from "@/features/receipts/lib/printer-prefs";
import { PrinterSettingsDialog } from "@/features/receipts/components/printer-settings-dialog";
import { useCart } from "../hooks/use-cart";
import { useCheckout } from "../hooks/use-checkout";
import { priceCart } from "../lib/pricing";
import type { CartLine, PaymentMethod } from "../types";
import { AddItemDialog } from "./add-item-dialog";
import { CartPanel } from "./cart-panel";
import { LineDiscountDialog, OrderDiscountDialog, SpecialDiscountDialog } from "./discount-dialogs";
import { ItemBrowser, sellable } from "./item-browser";
import { PaymentDialog } from "./payment-dialog";

/** The cashier's screen: find items on the left, the sale on the right. */
export function RegisterView() {
  const cart = useCart();
  const { data: settings } = useStoreSettings();
  const vatRegistered = settings?.vatRegistered ?? false;
  const totals = priceCart(cart.lines, cart.orderDiscount, vatRegistered);
  const checkout = useCheckout();
  const printer = useReceiptPrinter();
  const { autoPrint } = usePrinterPrefs();
  const [printerOpen, setPrinterOpen] = useState(false);
  const scanInput = useRef<HTMLInputElement>(null);

  const [picking, setPicking] = useState<{ product: Product; variant?: ProductVariant } | null>(null);
  const [discountLine, setDiscountLine] = useState<CartLine | null>(null);
  const [orderDiscountOpen, setOrderDiscountOpen] = useState(false);
  const [specialOpen, setSpecialOpen] = useState(false);
  // A fresh payment dialog per attempt, so each checkout gets its own request id.
  const [paymentAttempt, setPaymentAttempt] = useState(0);
  const [paying, setPaying] = useState(false);
  const [saleSheetOpen, setSaleSheetOpen] = useState(false);

  // After anything that takes focus, go back to the scan box so the next scan lands there.
  const refocus = () => setTimeout(() => scanInput.current?.focus(), 0);

  function addVariant(product: Product, variant: ProductVariant, quantity: string) {
    const onlyOne = sellable(product).length === 1 && variant.name === "Regular";
    cart.add({
      variantId: variant.id,
      productName: product.name,
      variantName: onlyOne ? null : variant.name,
      imageUrl: product.imageUrl,
      unit: variant.unit,
      unitPrice: variant.price,
      quantity,
      onHand: variant.stock?.quantity ?? null,
    });
  }

  function pickProduct(product: Product) {
    const variants = sellable(product);
    if (variants.length === 1 && variants[0].unit.precision === 0) {
      addVariant(product, variants[0], "1");
      refocus();
    } else {
      setPicking({ product });
    }
  }

  function scanned(product: Product, variant: ProductVariant) {
    if (variant.unit.precision === 0) {
      addVariant(product, variant, "1");
      refocus();
    } else {
      setPicking({ product, variant });
    }
  }

  async function charge(
    requestId: string,
    payments: { method: PaymentMethod; amount: number; reference: string | null }[],
  ) {
    try {
      return await checkout.mutateAsync({
        clientRequestId: requestId,
        items: cart.lines.map((l) => ({
          variantId: l.variantId,
          quantity: l.quantity.trim(),
          lineDiscount: l.lineDiscount,
          special: l.special,
        })),
        orderDiscount: cart.orderDiscount,
        specialDiscount: cart.specialDiscount,
        payments,
      });
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "The sale didn't go through. Please try again.");
      throw error;
    }
  }

  function finishSale() {
    cart.clear();
    setPaying(false);
    setSaleSheetOpen(false);
    refocus();
  }

  const cartPanel = (
    <CartPanel
      cart={cart}
      totals={totals}
      vatRegistered={vatRegistered}
      onLineDiscount={setDiscountLine}
      onOrderDiscount={() => setOrderDiscountOpen(true)}
      onSpecialDiscount={() => setSpecialOpen(true)}
      onCharge={() => {
        setPaymentAttempt((n) => n + 1);
        setPaying(true);
      }}
      className="flex-1"
    />
  );
  const itemCount = cart.lines.length;

  return (
    <div className="flex flex-col pb-20 lg:h-[calc(100vh-3rem)] lg:pb-0">
      <PageHeader
        title="Register"
        description="Scan or tap items, then charge."
        action={
          <Button variant="outline" size="sm" onClick={() => setPrinterOpen(true)}>
            <Printer data-icon="inline-start" />
            Printer
          </Button>
        }
      />

      <div className="grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 lg:overflow-y-auto lg:pr-1">
          <ItemBrowser ref={scanInput} onPickProduct={pickProduct} onScanned={scanned} />
        </div>
        <aside className="hidden min-h-0 flex-col rounded-lg border bg-card lg:flex" aria-label="Current sale">
          <h2 className="border-b px-4 py-3 text-sm font-semibold">
            Current sale{itemCount > 0 && <span className="font-normal text-muted-foreground"> · {itemCount} items</span>}
          </h2>
          {cartPanel}
        </aside>
      </div>

      {/* Phones and tablets: the sale lives in a sheet behind this bar. */}
      <div className="fixed inset-x-0 bottom-0 z-10 border-t bg-background p-3 lg:hidden">
        <Button className="h-12 w-full justify-between text-base" onClick={() => setSaleSheetOpen(true)}>
          <span className="flex items-center gap-2">
            <ShoppingCart />
            {itemCount === 0 ? "No items yet" : `${itemCount} items`}
          </span>
          <span className="tabular-nums">{formatCentavos(totals.total)}</span>
        </Button>
      </div>
      <Sheet open={saleSheetOpen} onOpenChange={setSaleSheetOpen}>
        <SheetContent side="bottom" className="flex max-h-[90vh] flex-col">
          <SheetHeader className="border-b">
            <SheetTitle>Current sale</SheetTitle>
          </SheetHeader>
          {cartPanel}
        </SheetContent>
      </Sheet>

      <AddItemDialog
        key={picking ? `${picking.product.id}:${picking.variant?.id ?? ""}` : "closed"}
        product={picking?.product ?? null}
        initialVariant={picking?.variant}
        onAdd={(variant, quantity) => {
          addVariant(picking!.product, variant, quantity);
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
        key={discountLine?.variantId ?? "closed"}
        line={discountLine}
        // By id: every cart change makes new line objects, so the one held here may be stale.
        gross={
          discountLine
            ? (totals.lines[cart.lines.findIndex((l) => l.variantId === discountLine.variantId)]?.gross ?? 0)
            : 0
        }
        onSave={(amount) => {
          cart.setLineDiscount(discountLine!.variantId, amount);
          setDiscountLine(null);
        }}
        onOpenChange={(open) => !open && setDiscountLine(null)}
      />

      <OrderDiscountDialog
        key={orderDiscountOpen ? "open" : "closed"}
        open={orderDiscountOpen}
        current={cart.orderDiscount}
        eligible={totals.total + totals.orderDiscount}
        onSave={(discount) => {
          cart.setOrderDiscount(discount);
          setOrderDiscountOpen(false);
        }}
        onOpenChange={setOrderDiscountOpen}
      />

      <SpecialDiscountDialog
        key={specialOpen ? "open" : "closed"}
        open={specialOpen}
        lines={cart.lines}
        current={cart.specialDiscount}
        onSave={(discount, variantIds) => {
          if (discount && cart.orderDiscount) {
            cart.setOrderDiscount(null);
            toast.info("The discount on the whole sale was removed: it can't be combined with Senior/PWD.");
          }
          cart.setSpecial(discount, variantIds);
          setSpecialOpen(false);
        }}
        onOpenChange={setSpecialOpen}
      />

      <PaymentDialog
        key={paymentAttempt}
        open={paying}
        total={totals.total}
        autoPrint={autoPrint && printer.ready}
        onCharge={charge}
        onPrint={printer.print}
        onDone={finishSale}
        onOpenChange={(open) => {
          setPaying(open);
          if (!open) refocus();
        }}
      />

      <PrinterSettingsDialog open={printerOpen} onOpenChange={setPrinterOpen} />
      {printer.printArea}
    </div>
  );
}
