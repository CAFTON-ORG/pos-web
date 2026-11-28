"use client";

import { useSyncExternalStore } from "react";
import { businessKey, onBusinessChange } from "@/lib/current-business";
import type { CartState } from "../hooks/use-cart";
import { CART_VERSION, isCartState, normalizeCart } from "./cart-storage";

/**
 * Sales put aside to serve the next customer (they went back for an item, or
 * to get cash), kept in this device's storage next to the current cart, per
 * business.
 */
export type HeldSale = { id: string; label: string | null; heldAt: string; cart: CartState };

export const MAX_HELD = 10;
const KEY = () => businessKey("cafton.register.held");
const EMPTY: HeldSale[] = [];
const listeners = new Set<() => void>();
let cached: { raw: string | null; sales: HeldSale[] } | null = null;

function read(): HeldSale[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY());
  } catch {
    // Blocked storage: nothing held.
  }
  // Same string, same array: useSyncExternalStore needs a stable snapshot.
  if (cached?.raw === raw) return cached.sales;
  let sales = EMPTY;
  try {
    const saved = raw ? JSON.parse(raw) : null;
    if (saved?.version === CART_VERSION && Array.isArray(saved.sales)) {
      sales = saved.sales
        .filter((s: HeldSale) => typeof s?.id === "string" && typeof s.heldAt === "string" && isCartState(s.cart))
        .map((s: HeldSale) => ({ ...s, cart: normalizeCart(s.cart) }));
    }
  } catch {
    // Corrupt: start over.
  }
  cached = { raw, sales };
  return sales;
}

function write(sales: HeldSale[]) {
  const raw = JSON.stringify({ version: CART_VERSION, sales });
  try {
    if (sales.length === 0) localStorage.removeItem(KEY());
    else localStorage.setItem(KEY(), raw);
  } catch {
    // Can't persist: keep them for this page's lifetime at least.
    cached = { raw, sales };
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab on this device holding or resuming a sale.
  const onStorage = (event: StorageEvent) => event.key === KEY() && listener();
  window.addEventListener("storage", onStorage);
  // Another business: its own held sales.
  const offBusiness = onBusinessChange(listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
    offBusiness();
  };
}

/** Oldest first, the order customers come back in. */
export function useHeldSales(): HeldSale[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

/** Puts a sale aside. False when MAX_HELD are already held. */
export function holdSale(cart: CartState, label: string | null): boolean {
  const sales = read();
  if (sales.length >= MAX_HELD) return false;
  write([...sales, { id: crypto.randomUUID(), label, heldAt: new Date().toISOString(), cart }]);
  return true;
}

/** Takes a held sale out of the list (to resume it, or to drop it). */
export function releaseHeld(id: string) {
  write(read().filter((s) => s.id !== id));
}

/** Puts a dropped sale back where it was (Undo). */
export function restoreHeld(sale: HeldSale) {
  const sales = read();
  if (sales.some((s) => s.id === sale.id)) return;
  write([...sales, sale].sort((a, b) => a.heldAt.localeCompare(b.heldAt)));
}

/** Held before today: probably forgotten, so it's pointed out. */
export const heldBeforeToday = (sale: HeldSale) => new Date(sale.heldAt).toDateString() !== new Date().toDateString();
