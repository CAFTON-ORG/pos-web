"use client";

import { useMe } from "@/features/auth/hooks/use-me";
import type { Permission } from "../types";
import { useStoreSettings } from "./use-store-settings";

/** What the signed-in user may see and do on the products page. Hiding is for
 * tidiness only — pos-api checks every request on its own. */
export function useCatalogAccess() {
  const { data: me } = useMe();
  const { data: settings } = useStoreSettings();
  const isAdmin = me?.role === "ADMIN";
  // `/auth/me` sends the effective set, so an admin already has every permission here.
  const can = (permission: Permission) => !!me?.permissions.includes(permission);

  return {
    ready: !!me,
    isAdmin,
    canManageCatalog: isAdmin,
    canViewInventory: can("INVENTORY_VIEW"),
    canRestock: can("INVENTORY_RESTOCK"),
    canAdjust: can("INVENTORY_ADJUST"),
    canViewCost: can("COST_VIEW"),
    /** Store setting; off unless pos-api says otherwise. Below zero then needs an admin override. */
    allowNegativeStock: settings?.allowNegativeStock ?? false,
  };
}
