import type { CartState } from "../hooks/use-cart";

/**
 * The register's cart in this browser's storage, so a refresh or a crash
 * doesn't lose the sale. It belongs to the device, like the printer settings.
 * Bump the version when CartLine changes shape: older carts are dropped.
 */
const KEY = "cafton.register.cart";
const VERSION = 1;

export function loadCart(): CartState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    if (saved?.version !== VERSION || !Array.isArray(saved.cart?.lines)) return null;
    const cart = saved.cart as CartState;
    const valid = cart.lines.every(
      (l) => typeof l?.variantId === "string" && typeof l.productId === "string" && typeof l.quantity === "string",
    );
    return valid && cart.lines.length > 0 ? cart : null;
  } catch {
    // Blocked storage (private window, site settings) or a corrupt value: start empty.
    return null;
  }
}

export function saveCart(cart: CartState) {
  try {
    if (cart.lines.length === 0) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, JSON.stringify({ version: VERSION, cart }));
  } catch {
    // Can't persist (blocked or full); the cart still works until the page reloads.
  }
}
