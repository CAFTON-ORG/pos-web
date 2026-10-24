"use client";

import { useMe } from "@/features/auth/hooks/use-me";
import type { Viewer } from "../services/products.service";
import type { Permission } from "../types";

// Placeholder grants until `/api/auth/me` returns `permissions`. Admins have
// every permission; this sample employee can view stock and restock but not
// adjust it or see costs, so the screens show both sides of each gate.
const SAMPLE_EMPLOYEE_PERMISSIONS: Permission[] = ["INVENTORY_VIEW", "INVENTORY_RESTOCK"];
const ALL_PERMISSIONS: Permission[] = ["INVENTORY_VIEW", "INVENTORY_RESTOCK", "INVENTORY_ADJUST", "COST_VIEW"];

/** What the signed-in user may see and do on the products page. Hiding is for
 * tidiness only — pos-api checks every request on its own. */
export function useCatalogAccess() {
  const { data: me } = useMe();
  const isAdmin = me?.role === "ADMIN";
  const permissions = isAdmin ? ALL_PERMISSIONS : SAMPLE_EMPLOYEE_PERMISSIONS;
  const can = (permission: Permission) => permissions.includes(permission);

  const viewer: Viewer = {
    name: me?.name ?? "You",
    isAdmin,
    canViewCost: can("COST_VIEW"),
  };

  return {
    ready: !!me,
    isAdmin,
    viewer,
    canManageCatalog: isAdmin,
    canViewInventory: can("INVENTORY_VIEW"),
    canRestock: can("INVENTORY_RESTOCK"),
    canAdjust: can("INVENTORY_ADJUST"),
    canViewCost: can("COST_VIEW"),
    /** Business setting; off by default. Below-zero needs an admin override. */
    allowNegativeStock: false,
  };
}
