"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { ROUTES } from "@/constants/routes";
import { useCatalogAccess } from "../hooks/use-catalog-access";
import { ProductsTab } from "./products-tab";

/** Where the old tabs of this page live now; their filters (iq, cq, stock…) carry over as they are. */
const MOVED_TABS: Record<string, string> = { inventory: ROUTES.inventory, categories: ROUTES.categories };

/**
 * The catalog: what's sold, its variants and prices (Storage / Inventory →
 * Products). Everyone signed in can look things up; admins change them.
 * Stock and categories used to be tabs here: old `?tab=` links are sent on.
 */
export function ProductsView() {
  const { ready, canManageCatalog } = useCatalogAccess();
  const router = useRouter();
  const searchParams = useSearchParams();
  const moved = MOVED_TABS[searchParams.get("tab") ?? ""];

  useEffect(() => {
    if (!moved) return;
    const rest = new URLSearchParams(searchParams.toString());
    rest.delete("tab");
    const query = rest.toString();
    router.replace(query ? `${moved}?${query}` : moved);
  }, [moved, searchParams, router]);

  if (!ready || moved) return null;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Products"
        description={
          canManageCatalog ? "Manage what you sell, its variants and prices." : "Look up items, prices and stock."
        }
      />
      <ProductsTab />
    </div>
  );
}
