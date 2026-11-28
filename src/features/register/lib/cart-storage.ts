import { businessKey } from "@/lib/current-business";
import { lineKey, type CartState } from "../hooks/use-cart";

/**
 * The register's cart in this browser's storage, so a refresh or a crash
 * doesn't lose the sale. It belongs to the device, like the printer settings,
 * and to the business: each business on this device has its own cart.
 * Bump the version when CartLine changes shape: older carts are dropped.
 * Additions that have a safe default (a line's modifiers, the customer) are
 * filled in by `normalizeCart` instead, so carts in progress survive an update.
 */
const KEY = () => businessKey("cafton.register.cart");
export const CART_VERSION = 1;

/** A saved cart that's safe to load: the shape this version writes, with at least one line. */
export function isCartState(value: unknown): value is CartState {
  const cart = value as CartState | null;
  return (
    Array.isArray(cart?.lines) &&
    cart.lines.length > 0 &&
    cart.lines.every(
      (l) => typeof l?.variantId === "string" && typeof l.productId === "string" && typeof l.quantity === "string",
    )
  );
}

/** Fills in what carts saved before modifiers and customers didn't have. */
export function normalizeCart(cart: CartState): CartState {
  return {
    ...cart,
    customer: cart.customer ?? null,
    lines: cart.lines.map((l) => {
      const modifiers = Array.isArray(l.modifiers) ? l.modifiers : [];
      return { ...l, modifiers, key: typeof l.key === "string" ? l.key : lineKey(l.variantId, modifiers) };
    }),
  };
}

export function loadCart(): CartState | null {
  try {
    const raw = localStorage.getItem(KEY());
    if (!raw) return null;
    const saved = JSON.parse(raw);
    return saved?.version === CART_VERSION && isCartState(saved.cart) ? normalizeCart(saved.cart) : null;
  } catch {
    // Blocked storage (private window, site settings) or a corrupt value: start empty.
    return null;
  }
}

export function saveCart(cart: CartState) {
  try {
    if (cart.lines.length === 0) localStorage.removeItem(KEY());
    else localStorage.setItem(KEY(), JSON.stringify({ version: CART_VERSION, cart }));
  } catch {
    // Can't persist (blocked or full); the cart still works until the page reloads.
  }
}
