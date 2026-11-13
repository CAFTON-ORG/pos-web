/**
 * The Register's keyboard shortcuts, for Settings' reference list. Kept in step
 * with the key handler in register-view.tsx and the payment dialog's Enter.
 */
export const REGISTER_SHORTCUTS: { keys: string; action: string }[] = [
  { keys: "F2", action: "Go to the scan box" },
  { keys: "Esc", action: "Back to the scan box (or close a dialog)" },
  { keys: "F4", action: "Discount the whole sale" },
  { keys: "F6", action: "Find or add the customer" },
  { keys: "F8", action: "Senior/PWD discount" },
  { keys: "F12", action: "Charge" },
  { keys: "Enter", action: "In Charge, with nothing typed: pay the exact amount in cash" },
  { keys: "Space / Arrows", action: "In an item's options: pick, or move between choices (Enter adds it)" },
  { keys: "Enter", action: "In Customer: take the only match" },
  { keys: "F10", action: "Full screen on or off" },
];
