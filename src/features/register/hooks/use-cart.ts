"use client";

import { useReducer } from "react";
import { fromMilli, toMilli } from "@/features/products/lib/quantity";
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
  | { type: "clear" };

const empty: CartState = { lines: [], orderDiscount: null, specialDiscount: null };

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
    case "remove": {
      const lines = state.lines.filter((l) => l.variantId !== action.variantId);
      // The Senior/PWD details go with the last item they applied to.
      const specialDiscount = lines.some((l) => l.special) ? state.specialDiscount : null;
      return { ...state, lines, specialDiscount };
    }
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
  }
}

/** The register's cart: what's being sold, and the discounts on it. Lives only in this tab. */
export function useCart() {
  const [state, dispatch] = useReducer(reducer, empty);

  return {
    ...state,
    add: (line: Omit<CartLine, "lineDiscount" | "special">) => dispatch({ type: "add", line }),
    setQuantity: (variantId: string, quantity: string) => dispatch({ type: "setQuantity", variantId, quantity }),
    remove: (variantId: string) => dispatch({ type: "remove", variantId }),
    setLineDiscount: (variantId: string, amount: number) => dispatch({ type: "setLineDiscount", variantId, amount }),
    setOrderDiscount: (discount: OrderDiscount | null) => dispatch({ type: "setOrderDiscount", discount }),
    setSpecial: (discount: SpecialDiscount | null, variantIds: string[]) =>
      dispatch({ type: "setSpecial", discount, variantIds }),
    clear: () => dispatch({ type: "clear" }),
  };
}

export type Cart = ReturnType<typeof useCart>;
