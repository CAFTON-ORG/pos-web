import type { CartState } from "../hooks/use-cart";

/**
 * The register's cart in this browser's storage, so a refresh or a crash
 * doesn't lose the sale. It belongs to the device, like the printer settings.
 * Bump the version when CartLine changes shape: older carts are dropped.
 */
const KEY = "cafton.register.cart";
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

export function loadCart(): CartState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    return saved?.version === CART_VERSION && isCartState(saved.cart) ? saved.cart : null;
  } catch {
    // Blocked storage (private window, site settings) or a corrupt value: start empty.
    return null;
  }
}

export function saveCart(cart: CartState) {
  try {
    if (cart.lines.length === 0) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, JSON.stringify({ version: CART_VERSION, cart }));
  } catch {
    // Can't persist (blocked or full); the cart still works until the page reloads.
  }
}
