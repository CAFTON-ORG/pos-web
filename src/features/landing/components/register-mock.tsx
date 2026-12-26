"use client";

import { useState } from "react";
import Image from "next/image";
import { Minus, Plus, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { cn } from "@/lib/utils";
import { SAMPLE_PRODUCTS, SAMPLE_SALE, peso, saleLines } from "../lib/sample-cafe";

/** The app's sidebar as the owner of the sample café sees it, with the Register open. */
const SIDEBAR = [
  { label: "Dashboard" },
  { label: "Sales" },
  { label: "Register", sub: true, current: true },
  { label: "Sales Transactions", sub: true },
  { label: "Sales Returns", sub: true },
  { label: "Sales Reports", sub: true },
  { label: "Purchasing" },
  { label: "Storage / Inventory" },
  { label: "Customers" },
  { label: "Suppliers" },
  { label: "Business Reports" },
];

const CATEGORIES = ["All", "Coffee", "Cold drinks", "Pastries", "Sandwiches", "Tea"];

/**
 * The Register, drawn rather than pictured, for the hero: the sample café's
 * products as photo tiles, and its current sale (₱480, as in the
 * screenshots). It works: a tile adds the product to the sale, and − and +
 * change a line, so a visitor can try the counter before signing up. Nothing
 * is saved and nothing leaves the page.
 *
 * Laid out like the app at each size: the sidebar, the products and the cart
 * from lg; the products (six) beside the cart on a tablet; on a phone the
 * products (four) over a bar with the sale's count and total, as the app
 * folds the cart on a phone.
 */
export function RegisterMock() {
  const [sale, setSale] = useState<Record<string, number>>(SAMPLE_SALE);
  const lines = saleLines(sale);
  const total = peso(lines.reduce((sum, line) => sum + line.sum, 0));
  const count = `${lines.length} ${lines.length === 1 ? "item" : "items"}`;

  function change(id: string, by: number) {
    setSale((current) => {
      const next = { ...current, [id]: (current[id] ?? 0) + by };
      if (next[id] < 1) delete next[id];
      return next;
    });
  }

  return (
    <div
      role="group"
      aria-label="Try the Register: tap a product to add it to the sale"
      className="relative grid overflow-hidden rounded-[14px] border border-foreground/15 bg-landing-app text-left text-[13px] max-sm:grid-cols-1 sm:max-lg:grid-cols-[minmax(0,1fr)_270px] lg:grid-cols-[168px_minmax(0,1fr)_248px]"
    >
      <aside
        aria-hidden
        className="hidden flex-col gap-1 border-r border-foreground/8 px-3.5 py-5 text-muted-foreground lg:flex"
      >
        <div className="flex items-center gap-2.5 px-2 pb-3.5 text-foreground">
          <span className="grid size-[34px] flex-none place-items-center rounded-[10px] border border-border bg-secondary">
            <Store className="size-4" strokeWidth={1.7} />
          </span>
          <span className="leading-tight">
            <span className="block font-medium">Coffee Shop</span>
            <span className="text-xs text-muted-foreground">Owner</span>
          </span>
        </div>
        {SIDEBAR.map((item) => (
          <span
            key={item.label}
            className={cn(
              "rounded-lg py-[7px] whitespace-nowrap",
              item.sub ? "ml-1 px-2" : "px-2.5",
              item.current && "bg-primary text-primary-foreground",
            )}
          >
            {item.label}
          </span>
        ))}
      </aside>

      <div className="min-w-0 p-[22px]">
        <p className="font-heading text-[22px] font-medium">Register</p>
        <p className="text-muted-foreground">Scan or tap items, then charge.</p>
        <div
          aria-hidden
          className="mt-3.5 mb-3 flex items-center justify-between gap-2.5 rounded-full border border-input px-3.5 py-[9px] text-muted-foreground"
        >
          <span className="truncate">Scan a barcode, or search by name or SKU</span>
          <Kbd>F2</Kbd>
        </div>
        <div aria-hidden className="mb-3.5 flex gap-1.5 overflow-hidden text-xs whitespace-nowrap">
          {CATEGORIES.map((category, index) => (
            <span
              key={category}
              className={cn(
                "rounded-full px-3 py-1",
                index === 0 ? "bg-foreground px-[13px] text-background" : "bg-muted",
              )}
            >
              {category}
            </span>
          ))}
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {SAMPLE_PRODUCTS.map((product, index) => (
            // Six tiles on a tablet and four on a phone, as many as fit the app's grid there.
            <li key={product.id} className={cn(index >= 4 && "max-sm:hidden", index >= 6 && "sm:max-lg:hidden")}>
              <Button
                variant="ghost"
                disabled={product.out}
                aria-label={
                  product.out ? `${product.name}, out of stock` : `Add ${product.name}, ${peso(product.price)}`
                }
                onClick={() => change(product.id, 1)}
                className="block h-auto w-full rounded-xl border border-foreground/8 bg-card p-2 text-left font-normal whitespace-normal hover:border-ring hover:bg-card disabled:opacity-60"
              >
                <Image
                  src={product.photo}
                  alt=""
                  width={320}
                  height={320}
                  sizes="(min-width: 64rem) 140px, (min-width: 40rem) 30vw, 40vw"
                  className="aspect-square w-full rounded-lg object-cover"
                />
                <span className="block px-1 pt-2 pb-0.5 leading-[1.4]">
                  <span className="block truncate">{product.name}</span>
                  <span className="text-muted-foreground">{product.out ? "Out of stock" : peso(product.price)}</span>
                </span>
              </Button>
            </li>
          ))}
        </ul>
        {/* On a phone the cart folds into one bar, as it does in the app. */}
        <p
          aria-hidden
          className="mt-3.5 flex justify-between rounded-[14px] bg-primary px-4 py-[13px] text-sm font-medium text-primary-foreground sm:hidden"
        >
          <span>{count}</span>
          <span>{total}</span>
        </p>
      </div>

      <div className="flex flex-col border-l border-foreground/8 bg-landing-app-side px-[18px] py-[22px] max-sm:hidden">
        <div className="flex justify-between pb-3">
          <p className="text-[15px] font-medium">Current sale</p>
          <span className="text-muted-foreground">{count}</span>
        </div>
        <ul aria-label="Current sale">
          {lines.slice(0, 4).map(({ product, qty, sum }) => (
            <li key={product.id} className="border-t border-foreground/8 py-[11px]">
              <div className="flex justify-between gap-2">
                <span>{product.name}</span>
                <span>{peso(sum)}</span>
              </div>
              <div className="mt-[7px] flex items-center gap-3">
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label={`Remove one ${product.name}`}
                  onClick={() => change(product.id, -1)}
                  className="rounded-full border-input bg-transparent hover:bg-primary hover:text-primary-foreground"
                >
                  <Minus />
                </Button>
                <span aria-label={`Quantity ${qty}`}>{qty}</span>
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label={`Add one ${product.name}`}
                  onClick={() => change(product.id, 1)}
                  className="rounded-full border-input bg-transparent hover:bg-primary hover:text-primary-foreground"
                >
                  <Plus />
                </Button>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-auto grid gap-2.5 pt-[18px]">
          <p aria-hidden className="flex justify-between rounded-[9px] bg-muted px-3 py-2">
            <span>Discount</span>
            <Kbd>F4</Kbd>
          </p>
          <p aria-hidden className="flex justify-between rounded-[9px] bg-muted px-3 py-2">
            <span>Senior/PWD</span>
            <Kbd>F8</Kbd>
          </p>
          <p className="flex items-baseline justify-between pt-1.5" aria-live="polite">
            <span className="text-muted-foreground">Total</span>
            <span className="text-[26px] font-medium">{total}</span>
          </p>
          <p
            aria-hidden
            className="flex items-center justify-between rounded-[10px] bg-primary px-4 py-3 text-sm font-medium text-primary-foreground"
          >
            <span>Charge {total}</span>
            <Kbd className="bg-shade/25 text-primary-foreground">F12</Kbd>
          </p>
        </div>
      </div>
    </div>
  );
}
