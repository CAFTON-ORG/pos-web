"use client";

import { useEffect, useMemo, useReducer, useRef } from "react";
import { fromMilli, toMilli } from "@/features/products/lib/quantity";
import type { Product } from "@/features/products/types";
import { loadCart, saveCart } from "../lib/cart-storage";
import { applyCatalog } from "../lib/cart-stock";
import type { CartLine, OrderDiscount, SpecialDiscount } from "../types";

export type CartState = {
  lines: CartLine[];
  orderDiscount: OrderDiscount | null;
  specialDiscount: SpecialDiscount | null;
};

type Action =
  | { type: "add"; line: Omit<CartLine, "lineDiscount" | "special"> }
  | { type: "setQuantity"; variantId: string; quantity: string }
  | { type: "remove"; variantId: string }
  | { type: "setLineDiscount"; variantId: string; amount: number }
  | { type: "setOrderDiscount"; discount: OrderDiscount | null }
  | { type: "setSpecial"; discount: SpecialDiscount | null; variantIds: string[] }
  | { type: "clear" }
  | { type: "restore"; state: CartState }
  | { type: "sync"; fresh: Map<string, Product | null> };

const empty: CartState = { lines: [], orderDiscount: null, specialDiscount: null };

/** Drops the Senior/PWD details once no line carries them. */
const withLines = (state: CartState, lines: CartLine[]): CartState => ({
  ...state,
  lines,
  specialDiscount: lines.some((l) => l.special) ? state.specialDiscount : null,
});

function reducer(state: CartState, action: Action): CartState {
  switch (action.type) {
    case "add": {
      // The same item again adds to its line, so a scanned item counts up.
      const existing = state.lines.find((l) => l.variantId === action.line.variantId);
      if (!existing) return { ...state, lines: [...state.lines, { ...action.line, lineDiscount: 0, special: false }] };
      const quantity = fromMilli(toMilli(existing.quantity) + toMilli(action.line.quantity), existing.unit.precision);
      return {
        ...state,
        lines: state.lines.map((l) => (l === existing ? { ...l, quantity } : l)),
      };
    }
    case "setQuantity":
      return {
        ...state,
        lines: state.lines.map((l) => (l.variantId === action.variantId ? { ...l, quantity: action.quantity } : l)),
      };
    case "remove":
      return withLines(state, state.lines.filter((l) => l.variantId !== action.variantId));
    case "setLineDiscount":
      return {
        ...state,
        lines: state.lines.map((l) => (l.variantId === action.variantId ? { ...l, lineDiscount: action.amount } : l)),
      };
    case "setOrderDiscount":
      return { ...state, orderDiscount: action.discount };
    case "setSpecial": {
      // Senior/PWD items can't carry another discount, so marking one clears it.
      const marked = new Set(action.discount ? action.variantIds : []);
      return {
        ...state,
        specialDiscount: marked.size > 0 ? action.discount : null,
        lines: state.lines.map((l) => ({
          ...l,
          special: marked.has(l.variantId),
          lineDiscount: marked.has(l.variantId) ? 0 : l.lineDiscount,
        })),
      };
    }
    case "clear":
      return empty;
    case "restore":
      // Only into an empty cart: an Undo must never overwrite a sale that has started since.
      return state.lines.length === 0 ? action.state : state;
    case "sync": {
      const { lines, changed } = applyCatalog(state.lines, action.fresh);
      return changed ? withLines(state, lines) : state;
    }
  }
}

/**
 * The register's cart: what's being sold, and the discounts on it. Kept in
 * this browser's storage, so a refresh or crash brings the sale back.
 */
export function useCart() {
  const [state, dispatch] = useReducer(reducer, empty);
  const loaded = useRef(false);

  // Restored after mount rather than as the initial state: the server render
  // has no storage, and the first client render has to match it.
  useEffect(() => {
    if (!loaded.current) {
      loaded.current = true;
      const saved = loadCart();
      if (saved) {
        dispatch({ type: "restore", state: saved });
        return;
      }
    }
    saveCart(state);
  }, [state]);

  // Stable across renders, so effects can depend on them.
  const actions = useMemo(
    () => ({
      add: (line: Omit<CartLine, "lineDiscount" | "special">) => dispatch({ type: "add", line }),
      setQuantity: (variantId: string, quantity: string) => dispatch({ type: "setQuantity", variantId, quantity }),
      remove: (variantId: string) => dispatch({ type: "remove", variantId }),
      setLineDiscount: (variantId: string, amount: number) => dispatch({ type: "setLineDiscount", variantId, amount }),
      setOrderDiscount: (discount: OrderDiscount | null) => dispatch({ type: "setOrderDiscount", discount }),
      setSpecial: (discount: SpecialDiscount | null, variantIds: string[]) =>
        dispatch({ type: "setSpecial", discount, variantIds }),
      clear: () => dispatch({ type: "clear" }),
      /** Puts a cleared cart back (Undo). Does nothing once a new sale has started. */
      restore: (saved: CartState) => dispatch({ type: "restore", state: saved }),
      /** Applies the catalog's current stock and prices; drops items that can't be sold anymore. */
      sync: (fresh: Map<string, Product | null>) => dispatch({ type: "sync", fresh }),
    }),
    [],
  );

  return { ...state, ...actions };
}

export type Cart = ReturnType<typeof useCart>;
