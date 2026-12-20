/**
 * The business name typed on the landing page's sign-up form, carried past
 * creating the account to "Set up your business", where it fills in the
 * name. Kept for this tab only (sessionStorage), and used once.
 */
const KEY = "cafton.pending-business-name";

export function rememberBusinessName(name: string) {
  const trimmed = name.trim().slice(0, 100);
  if (!trimmed) return;
  try {
    sessionStorage.setItem(KEY, trimmed);
  } catch {
    // Storage blocked: the name is simply typed again.
  }
}

/** The remembered name, if any. It stays until `forgetBusinessName`, so a reload keeps it. */
export function rememberedBusinessName(): string | null {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function forgetBusinessName() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Nothing to forget.
  }
}
