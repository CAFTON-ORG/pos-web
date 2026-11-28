/**
 * The business this browser is working in, from who's signed in (set by the
 * dashboard layout once `me` loads). What's kept on the device for a business
 * — the Register's cart and held sales, the chosen location — is stored under
 * its own key per business (`businessKey`), so switching business never
 * carries a cart or a location over (pos-web#174).
 */
let current: string | null = null;
const listeners = new Set<() => void>();

export function getCurrentBusinessId(): string | null {
  return current;
}

/** What this device kept before businesses existed, under keys without a business. */
const LEGACY_KEYS = ["cafton.register.cart", "cafton.register.held", "cafton.location"];

export function setCurrentBusinessId(id: string | null) {
  if (id === current) return;
  current = id;
  if (id) adoptLegacy(id);
  for (const listener of listeners) listener();
}

/**
 * A cart, held sales or location saved before businesses existed belong to
 * the business this device then worked in: the first one it opens now. Moved
 * once, so they never show up in another business.
 */
function adoptLegacy(id: string) {
  try {
    for (const base of LEGACY_KEYS) {
      const legacy = localStorage.getItem(base);
      if (legacy === null) continue;
      if (localStorage.getItem(`${base}.${id}`) === null) localStorage.setItem(`${base}.${id}`, legacy);
      localStorage.removeItem(base);
    }
  } catch {
    // Blocked storage: nothing was kept anyway.
  }
}

/** Called when the business changes, so stores keyed by business re-read. */
export function onBusinessChange(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** A storage key for something kept per business on this device: `base` + the business. */
export function businessKey(base: string): string {
  return current ? `${base}.${current}` : base;
}
