"use client";

import { useRequirePermission } from "@/features/auth/hooks/use-require-permission";
import { LedgerView } from "./ledger-view";

/** Storage / Inventory → Stock Movements: every stock change, across items and locations. Needs INVENTORY_VIEW. */
export function MovementsView() {
  const { allowed } = useRequirePermission("INVENTORY_VIEW");
  if (!allowed) return null;
  return (
    <LedgerView
      kind="movements"
      title="Stock Movements"
      description="Every delivery, sale, return, transfer and correction, and where it came from."
    />
  );
}
