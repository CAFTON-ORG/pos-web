"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Boxes,
  ChartColumn,
  ChevronUp,
  CircleCheck,
  LayoutDashboard,
  Menu,
  Minus,
  Package,
  Percent,
  Plus,
  ReceiptText,
  ScanBarcode,
  Search,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { CaftonLogo } from "@/components/shared/cafton-logo";
import { formatCentavos } from "@/features/products/lib/format";
import { Receipt } from "@/features/receipts/components/receipt";
import { saleFromCart } from "@/features/receipts/lib/sample-sale";
import { priceCart, type CartTotals } from "@/features/register/lib/pricing";
import type { CartLine, CartModifier, Sale, SpecialDiscount } from "@/features/register/types";
import { HoldToConfirm } from "@/features/sales/components/action-parts";
import { useAppearanceValue } from "@/lib/appearance-store";
import { DURATION, EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";
import {
  CATEGORIES,
  DISCOUNTS,
  EXTRA_SHOT,
  MILK,
  ORDER_DISCOUNT,
  PAYMENTS,
  PRODUCTS,
  STARTING_LINES,
  categoryOf,
  hasMilk,
  hasShot,
  toCartLine,
  type CategoryId,
  type SampleDiscount,
  type SamplePayment,
  type SampleProduct,
} from "../lib/sample-register";
import { RECEIPT_STORE } from "../lib/sample-cafe";

/**
 * Where the layout changes, in rem: Tailwind's @2xl and @4xl, used below. In
 * rem like the app's own breakpoints, so a larger text size switches to the
 * narrower layout sooner, as the app does on a real screen.
 */
export const REGISTER_BREAKPOINTS = { tablet: 42, desktop: 56 } as const;
export type RegisterLayout = "phone" | "tablet" | "desktop";

/** Which layout the Register shows at this width (px) when 1 rem is `rem` px. */
export function registerLayout(width: number, rem: number): RegisterLayout {
  if (width < REGISTER_BREAKPOINTS.tablet * rem) return "phone";
  return width < REGISTER_BREAKPOINTS.desktop * rem ? "tablet" : "desktop";
}

const NAV = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Register", icon: ScanBarcode, current: true },
  { label: "Sales", icon: ReceiptText },
  { label: "Products", icon: Package },
  { label: "Inventory", icon: Boxes },
  { label: "Reports", icon: ChartColumn },
];

/** The Senior Citizen the demo's discount is for: the Register asks for an ID and a name. */
const EXAMPLE_SENIOR: SpecialDiscount = { type: "SENIOR", idNumber: "(example)", name: "Example customer" };

const paymentLabel = (id: SamplePayment) => PAYMENTS.find((p) => p.id === id)!.label;
const describe = (line: Pick<CartLine, "productName" | "modifiers">) =>
  [line.productName, ...line.modifiers.map((m) => m.name.toLowerCase())].join(", ");

/*
 * Touch sizes: on the phone layout every control is at least 40 px (h-10);
 * from @2xl, the Register's own desktop sizes.
 */
const PHONE_TAP = "h-10 @2xl/register:h-7";

/**
 * A working Register with an example café (#138, #150), drawn from the same
 * shadcn parts as the real one and priced by its own cart model
 * (`CartLine`, `priceCart`), so every appearance setting restyles it and its
 * totals are the app's. Nothing is sent anywhere.
 *
 * - Drinks ask for their choices (milk, an extra shot), each combination a
 *   line of its own; pastries and meals go straight in.
 * - A discount: 10% off the order, or Senior Citizen / PWD on every item
 *   (VAT removed, then 20% off).
 * - Charge shows the receipt the app would print (58 or 80 mm), then **Hold
 *   to void** and **New sale**.
 *
 * It lays itself out by its own width (container queries), the way the app
 * does by the screen's, so the device try-on (#140) can resize it:
 * under @2xl a top bar, the products and the cart as a bar that opens over
 * them; from @2xl the sidebar as icons and the cart beside the products;
 * from @4xl the full sidebar.
 */
export function RegisterMock({ className }: { className?: string }) {
  const sidebarSide = useAppearanceValue("sidebarSide");
  const [category, setCategory] = useState<CategoryId | "all">("all");
  const [lines, setLines] = useState<CartLine[]>(STARTING_LINES);
  const [payment, setPayment] = useState<SamplePayment>("CASH");
  const [discount, setDiscount] = useState<SampleDiscount>("none");
  const [done, setDone] = useState<Sale | null>(null);
  const [receiptNo, setReceiptNo] = useState(124);
  const [cartOpen, setCartOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [picking, setPicking] = useState<SampleProduct | null>(null);
  /** What just happened, for screen readers. */
  const [said, setSaid] = useState("");

  const priced = lines.map((line) => ({ ...line, special: discount === "senior" }));
  const order = discount === "order" ? ORDER_DISCOUNT : null;
  const totals = priceCart(priced, order, true);
  const count = lines.reduce((sum, line) => sum + Number(line.quantity), 0);

  function add(product: SampleProduct, modifiers: CartModifier[]) {
    const line = toCartLine(product, modifiers, 1);
    setDone(null);
    setLines((current) =>
      current.some((l) => l.key === line.key)
        ? current.map((l) => (l.key === line.key ? { ...l, quantity: String(Number(l.quantity) + 1) } : l))
        : [...current, line],
    );
    setSaid(`Added ${describe(line)}.`);
  }
  function tap(product: SampleProduct) {
    if (product.options) setPicking(product);
    else add(product, []);
  }
  function change(key: string, by: number) {
    setLines((current) =>
      current.flatMap((l) => {
        if (l.key !== key) return [l];
        const quantity = Number(l.quantity) + by;
        return quantity > 0 ? [{ ...l, quantity: String(quantity) }] : [];
      }),
    );
  }
  function charge() {
    const sale = saleFromCart(priced, {
      vat: true,
      order,
      special: discount === "senior" ? EXAMPLE_SENIOR : null,
      payment,
      receiptNo,
    });
    setDone(sale);
    setLines([]);
    setReceiptNo((n) => n + 1);
    setSaid(`Paid ${formatCentavos(sale.total)} by ${paymentLabel(payment)}. An example: nothing was charged.`);
  }
  function voidSale() {
    setDone(
      (sale) =>
        sale && {
          ...sale,
          status: "VOIDED",
          voided: { at: new Date().toISOString(), by: "Cashier", reason: "Example" },
        },
    );
    setSaid("Sale voided. An example: nothing was refunded.");
  }
  function newSale() {
    setDone(null);
    setLines(STARTING_LINES);
    setDiscount("none");
    setPayment("CASH");
    setSaid("New sale started with the example cart.");
  }

  const cartPanel = (
    <CartPanel
      lines={lines}
      totals={totals}
      discount={discount}
      onDiscount={setDiscount}
      payment={payment}
      onPayment={setPayment}
      onChange={change}
      onCharge={charge}
      done={done}
      onVoid={voidSale}
      onNewSale={newSale}
    />
  );

  return (
    <div
      role="group"
      aria-label="Register demo with example products. Nothing is charged."
      className={cn(
        "@container/register relative flex h-full overflow-hidden bg-background text-foreground",
        sidebarSide === "right" && "flex-row-reverse",
        className,
      )}
    >
      <p aria-live="polite" className="sr-only">
        {said}
      </p>
      <MockSidebar side={sidebarSide} />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <div className="flex h-14 shrink-0 items-center gap-3 border-b px-3 @2xl/register:px-4">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Menu"
            aria-expanded={navOpen}
            onClick={() => setNavOpen(true)}
            className={cn("size-10 @2xl/register:hidden", sidebarSide === "right" && "order-last")}
          >
            <Menu />
          </Button>
          <h3 className="text-base font-semibold">Register</h3>
          <div className="ml-auto flex min-w-0 items-center gap-2">
            <span className="hidden h-8 w-56 items-center gap-2 rounded-2xl border border-field-border bg-field px-3 text-sm text-muted-foreground @3xl/register:flex">
              <Search className="size-4 shrink-0" />
              <span className="truncate">Search or scan a barcode</span>
            </span>
            <Badge variant="secondary">Example: nothing is charged</Badge>
          </div>
        </div>

        <div className="flex min-h-0 flex-1">
          {/* Products */}
          <div className="flex min-w-0 flex-1 flex-col">
            <ToggleGroup
              variant="outline"
              size="sm"
              spacing={1}
              aria-label="Category"
              value={[category]}
              onValueChange={(value) => value[0] && setCategory(value[0] as CategoryId | "all")}
              // One row that scrolls sideways when it doesn't fit, fading at the edges to say so.
              className="w-full shrink-0 flex-nowrap overflow-x-auto px-3 py-3 [mask-image:linear-gradient(to_right,transparent,black_12px,black_calc(100%-24px),transparent)] [scrollbar-width:none] @2xl/register:px-4"
            >
              <ToggleGroupItem value="all" className={PHONE_TAP}>
                All
              </ToggleGroupItem>
              {CATEGORIES.map((c) => (
                <ToggleGroupItem key={c.id} value={c.id} className={PHONE_TAP}>
                  {c.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            {/* As many columns as fit the space the products have (not the whole Register's width,
                which the sidebar and cart share): two on a phone, up to five on a wide desktop. */}
            <ul className="grid min-h-0 flex-1 auto-rows-min grid-cols-[repeat(auto-fill,minmax(min(8.5rem,calc(50%-0.25rem)),1fr))] gap-2 overflow-y-auto px-3 pb-20 @2xl/register:px-4 @2xl/register:pb-4">
              {PRODUCTS.filter((p) => category === "all" || p.category === category).map((product) => {
                const Icon = categoryOf(product).icon;
                const quantity = lines
                  .filter((l) => l.productId === product.id)
                  .reduce((sum, l) => sum + Number(l.quantity), 0);
                return (
                  <li key={product.id}>
                    <Button
                      variant="outline"
                      onClick={() => tap(product)}
                      aria-label={`${product.options ? "Choose options for" : "Add"} ${product.name}, ${formatCentavos(product.price)}${quantity ? `, ${quantity} in cart` : ""}`}
                      className="relative h-auto w-full flex-col items-stretch gap-2 p-2 text-left whitespace-normal"
                    >
                      <span className="flex aspect-[4/3] items-center justify-center rounded-xl bg-muted text-muted-foreground">
                        <Icon className="size-7" />
                      </span>
                      <span className="line-clamp-2 min-h-[2lh] text-sm leading-snug font-medium">{product.name}</span>
                      <span className="text-sm text-muted-foreground tabular-nums">
                        {formatCentavos(product.price)}
                        {product.options && <span className="text-xs"> · options</span>}
                      </span>
                      {quantity > 0 && (
                        <span className="absolute top-3 right-3 flex size-6 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground tabular-nums">
                          {quantity}
                        </span>
                      )}
                    </Button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* The cart beside the products, from @2xl */}
          <div className="hidden w-64 shrink-0 border-l @2xl/register:flex @4xl/register:w-72">{cartPanel}</div>
        </div>
      </div>

      {/* Phones: the cart as a bar, opening over the products */}
      <div className="absolute inset-x-0 bottom-0 p-3 @2xl/register:hidden">
        <Button size="lg" className="h-12 w-full justify-between px-4" onClick={() => setCartOpen(true)}>
          <span>{done ? "Sale complete" : `${count} ${count === 1 ? "item" : "items"}`} · View cart</span>
          <span className="flex items-center gap-1 tabular-nums">
            {formatCentavos(done ? done.total : totals.total)}
            <ChevronUp />
          </span>
        </Button>
      </div>

      {/* Phones: the menu as a drawer from the sidebar's side, as in the app. */}
      <AnimatePresence>
        {navOpen && (
          <motion.div
            key="nav"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: DURATION.fast }}
            onClick={() => setNavOpen(false)}
            onKeyDown={(event) => event.key === "Escape" && setNavOpen(false)}
            className={cn(
              "absolute inset-0 z-20 flex bg-foreground/20 @2xl/register:hidden",
              sidebarSide === "right" && "justify-end",
            )}
          >
            <motion.div
              initial={{ x: sidebarSide === "left" ? "-100%" : "100%" }}
              animate={{ x: 0 }}
              exit={{ x: sidebarSide === "left" ? "-100%" : "100%" }}
              transition={{ duration: DURATION.base, ease: EASE }}
              className="relative h-full shadow-2xl"
            >
              <MockSidebar side={sidebarSide} drawer />
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close menu"
                autoFocus
                className="absolute top-2 right-2 size-10"
              >
                <X />
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Phones: the cart sheet */}
      <AnimatePresence>
        {cartOpen && (
          <motion.div
            key="cart"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: DURATION.base, ease: EASE }}
            className="absolute inset-x-0 bottom-0 z-10 flex h-[90%] flex-col rounded-t-3xl border-t bg-popover shadow-2xl @2xl/register:hidden"
          >
            <div className="flex items-center justify-between px-4 pt-2">
              <span className="text-sm font-medium">Cart</span>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close cart"
                onClick={() => setCartOpen(false)}
                className="size-10"
              >
                <X />
              </Button>
            </div>
            {cartPanel}
          </motion.div>
        )}
      </AnimatePresence>

      {/* A drink's choices, over the products */}
      <AnimatePresence>
        {picking && (
          <OptionsPicker
            key={picking.id}
            product={picking}
            onClose={() => setPicking(null)}
            onAdd={(modifiers) => {
              add(picking, modifiers);
              setPicking(null);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/** The milk and extras a drink offers, as the Register's add-item dialog asks for them. */
function OptionsPicker({
  product,
  onAdd,
  onClose,
}: {
  product: SampleProduct;
  onAdd: (modifiers: CartModifier[]) => void;
  onClose: () => void;
}) {
  const [milk, setMilk] = useState(MILK[0].id);
  const [shot, setShot] = useState(false);
  const chosen = [
    ...(hasMilk(product) ? MILK.filter((m) => m.id === milk) : []),
    ...(hasShot(product) && shot ? [EXTRA_SHOT] : []),
  ];
  const price = product.price + chosen.reduce((sum, m) => sum + m.priceDelta, 0);
  const extra = (delta: number) => (delta ? ` +${formatCentavos(delta)}` : "");

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: DURATION.fast }}
      onKeyDown={(event) => event.key === "Escape" && onClose()}
      className="absolute inset-0 z-30 flex items-end justify-center bg-foreground/20 @2xl/register:items-center"
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="mock-options-title"
        initial={{ y: 24 }}
        animate={{ y: 0 }}
        transition={{ duration: DURATION.base, ease: EASE }}
        className="flex w-full flex-col gap-4 rounded-t-3xl border bg-popover p-4 shadow-2xl @2xl/register:w-80 @2xl/register:rounded-3xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p id="mock-options-title" className="font-semibold">
              {product.name}
            </p>
            <p className="text-sm text-muted-foreground tabular-nums">{formatCentavos(product.price)}</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Close"
            onClick={onClose}
            className="size-10 @2xl/register:size-8"
          >
            <X />
          </Button>
        </div>
        {hasMilk(product) && (
          <div className="flex flex-col gap-2">
            <p id="mock-milk" className="text-sm font-medium">
              Milk
            </p>
            <RadioGroup aria-labelledby="mock-milk" value={milk} onValueChange={(value) => setMilk(String(value))}>
              {MILK.map((m) => (
                <label key={m.id} className="flex min-h-10 cursor-pointer items-center gap-3 text-sm">
                  <RadioGroupItem value={m.id} autoFocus={m.id === milk} />
                  <span className="flex-1">{m.name}</span>
                  <span className="text-muted-foreground tabular-nums">{extra(m.priceDelta)}</span>
                </label>
              ))}
            </RadioGroup>
          </div>
        )}
        {hasShot(product) && (
          <label className="flex min-h-10 cursor-pointer items-center gap-3 text-sm">
            <Checkbox checked={shot} onCheckedChange={(checked) => setShot(checked === true)} />
            <span className="flex-1">{EXTRA_SHOT.name}</span>
            <span className="text-muted-foreground tabular-nums">{extra(EXTRA_SHOT.priceDelta)}</span>
          </label>
        )}
        <Button size="lg" className="h-11 w-full text-base" onClick={() => onAdd(chosen)}>
          Add to order · {formatCentavos(price)}
        </Button>
      </motion.div>
    </motion.div>
  );
}

/**
 * The app's sidebar in miniature: icons from @2xl, with labels from @4xl. As a
 * `drawer` (phones), the full menu, opened from the menu button.
 */
function MockSidebar({ side, drawer = false }: { side: "left" | "right"; drawer?: boolean }) {
  const labels = drawer ? "inline" : "hidden @4xl/register:inline";
  return (
    <nav
      aria-label="App menu (example)"
      className={cn(
        "shrink-0 flex-col gap-1 bg-sidebar p-2 text-sidebar-foreground",
        drawer ? "flex h-full w-56" : "hidden @2xl/register:flex @4xl/register:w-48",
        side === "left" ? "border-r border-sidebar-border" : "border-l border-sidebar-border",
      )}
    >
      <span className="mb-2 flex h-10 items-center px-1">
        <CaftonLogo size={28} withWordmark wordmarkClassName={cn("text-sm", labels)} />
      </span>
      {NAV.map(({ label, icon: Icon, current }) => (
        <span
          key={label}
          aria-current={current ? "page" : undefined}
          title={label}
          className={cn(
            "flex h-9 items-center gap-2.5 rounded-xl px-2.5 text-sm",
            current ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground" : "text-sidebar-foreground/70",
          )}
        >
          <Icon className="size-4 shrink-0" />
          <span className={labels}>{label}</span>
        </span>
      ))}
    </nav>
  );
}

function CartPanel({
  lines,
  totals,
  discount,
  onDiscount,
  payment,
  onPayment,
  onChange,
  onCharge,
  done,
  onVoid,
  onNewSale,
}: {
  lines: CartLine[];
  totals: CartTotals;
  discount: SampleDiscount;
  onDiscount: (discount: SampleDiscount) => void;
  payment: SamplePayment;
  onPayment: (payment: SamplePayment) => void;
  onChange: (key: string, by: number) => void;
  onCharge: () => void;
  done: Sale | null;
  onVoid: () => void;
  onNewSale: () => void;
}) {
  if (done) return <Finished sale={done} onVoid={onVoid} onNewSale={onNewSale} />;

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col">
      <ul className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-3">
        <AnimatePresence initial={false}>
          {lines.map((line, i) => (
            <motion.li
              key={line.key}
              layout="position"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: DURATION.fast, ease: EASE }}
              // Two rows, so the name keeps the cart's whole width even in the narrow tablet cart:
              // name and line total, then the choices, the unit price and the quantity buttons.
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 rounded-xl px-1 py-1.5"
            >
              <span className="truncate text-sm font-medium">{line.productName}</span>
              <span className="text-right text-sm font-medium tabular-nums">
                {formatCentavos(totals.lines[i]?.lineTotal ?? 0)}
              </span>
              <span className="min-w-0 text-xs text-muted-foreground">
                {line.modifiers.length > 0 && (
                  <span className="block truncate">{line.modifiers.map((m) => m.name).join(", ")}</span>
                )}
                <span className="tabular-nums">{formatCentavos(line.unitPrice)} each</span>
              </span>
              <span className="flex items-center gap-0.5">
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`One less ${describe(line)}`}
                  onClick={() => onChange(line.key, -1)}
                  className="size-10 @2xl/register:size-6"
                >
                  <Minus />
                </Button>
                <span className="w-5 text-center text-sm tabular-nums">{line.quantity}</span>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`One more ${describe(line)}`}
                  onClick={() => onChange(line.key, 1)}
                  className="size-10 @2xl/register:size-6"
                >
                  <Plus />
                </Button>
              </span>
            </motion.li>
          ))}
        </AnimatePresence>
        {lines.length === 0 && (
          <li className="flex flex-1 items-center justify-center p-6 text-center text-sm text-muted-foreground">
            Tap a product to add it.
          </li>
        )}
      </ul>

      <div className="flex flex-col gap-3 border-t p-3">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="outline"
                size="sm"
                className={cn("w-full justify-between", PHONE_TAP)}
                disabled={lines.length === 0}
              />
            }
          >
            <span className="flex items-center gap-2">
              <Percent />
              {discount === "none" ? "Add a discount" : DISCOUNTS[discount].label}
            </span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-56">
            <DropdownMenuRadioGroup value={discount} onValueChange={(value) => onDiscount(value as SampleDiscount)}>
              {(Object.keys(DISCOUNTS) as SampleDiscount[]).map((d) => (
                <DropdownMenuRadioItem key={d} value={d}>
                  {DISCOUNTS[d].label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        {discount === "senior" && (
          <p className="-mt-1 text-xs text-muted-foreground">On every item: VAT removed, then 20% off.</p>
        )}

        <dl className="flex flex-col gap-1 text-sm">
          <Row label="Subtotal" value={totals.subtotal} />
          {totals.lessVat > 0 && <Row label="Less VAT" value={-totals.lessVat} />}
          {totals.discountTotal > 0 && <Row label="Discount" value={-totals.discountTotal} />}
          {totals.vatAmount > 0 && <Row label="VAT (12%), included" value={totals.vatAmount} quiet />}
          {totals.vatExemptSales > 0 && <Row label="VAT-exempt sales" value={totals.vatExemptSales} quiet />}
          <div className="flex justify-between text-base font-semibold">
            <dt>Total</dt>
            <dd className="tabular-nums" aria-live="polite">
              {formatCentavos(totals.total)}
            </dd>
          </div>
        </dl>
        <ToggleGroup
          variant="outline"
          size="sm"
          spacing={0}
          aria-label="Payment"
          value={[payment]}
          onValueChange={(value) => value[0] && onPayment(value[0] as SamplePayment)}
          className="w-full *:flex-1"
        >
          {PAYMENTS.map((p) => (
            <ToggleGroupItem key={p.id} value={p.id} className={PHONE_TAP}>
              {p.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <Button size="lg" className="h-11 w-full text-base" disabled={totals.total === 0} onClick={onCharge}>
          Charge {formatCentavos(totals.total)}
        </Button>
      </div>
    </div>
  );
}

function Row({ label, value, quiet = false }: { label: string; value: number; quiet?: boolean }) {
  return (
    <div className={cn("flex justify-between", quiet ? "text-xs text-muted-foreground" : "text-muted-foreground")}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{value < 0 ? `−${formatCentavos(-value)}` : formatCentavos(value)}</dd>
    </div>
  );
}

/** After Charge: what was paid, the receipt the app would print, then void or start again. */
function Finished({ sale, onVoid, onNewSale }: { sale: Sale; onVoid: () => void; onNewSale: () => void }) {
  const [paper, setPaper] = useState<"58" | "80">("58");
  const voided = sale.status === "VOIDED";
  const paid = sale.payments[0];
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col">
      <div className="flex flex-col items-center gap-1 p-3 text-center">
        <motion.span initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
          <CircleCheck className={cn("size-8", voided ? "text-muted-foreground" : "text-success")} />
        </motion.span>
        <p className="text-sm font-medium">
          {voided
            ? `Voided ${formatCentavos(sale.total)}`
            : `Paid ${formatCentavos(sale.total)} by ${paid ? paymentLabel(paid.method as SamplePayment) : "cash"}`}
        </p>
        {!voided && sale.change > 0 && (
          <p className="text-xs text-muted-foreground tabular-nums">
            {formatCentavos(sale.amountPaid)} received · {formatCentavos(sale.change)} change
          </p>
        )}
        <p className="text-xs text-muted-foreground">An example: nothing was {voided ? "refunded" : "charged"}.</p>
      </div>
      <ToggleGroup
        variant="outline"
        size="sm"
        spacing={0}
        aria-label="Paper width"
        value={[paper]}
        onValueChange={(value) => value[0] && setPaper(value[0] as "58" | "80")}
        className="mx-3 w-auto *:flex-1"
      >
        <ToggleGroupItem value="58" className={PHONE_TAP}>
          58 mm
        </ToggleGroupItem>
        <ToggleGroupItem value="80" className={PHONE_TAP}>
          80 mm
        </ToggleGroupItem>
      </ToggleGroup>
      <div className="m-3 flex min-h-0 flex-1 justify-center overflow-auto rounded-xl bg-muted/50 p-3">
        <Receipt
          sale={sale}
          store={RECEIPT_STORE}
          paperWidth={paper === "58" ? 58 : 80}
          sample
          className="h-fit shrink-0 shadow-sm"
        />
      </div>
      <div className="flex flex-col gap-2 border-t p-3">
        {!voided && (
          <HoldToConfirm onConfirm={onVoid} className="h-11 w-full">
            Hold to void
          </HoldToConfirm>
        )}
        <Button variant="outline" className="h-11 w-full" onClick={onNewSale}>
          New sale
        </Button>
      </div>
    </div>
  );
}
