"use client";

import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { ROUTES } from "@/constants/routes";
import { useCatalogAccess } from "../hooks/use-catalog-access";
import { CategoriesTab } from "./categories-tab";

/** How products are grouped (Storage / Inventory → Categories). Admins change them. */
export function CategoriesView() {
  const router = useRouter();
  const { ready, canManageCatalog } = useCatalogAccess();
  if (!ready) return null;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Categories"
        description={
          canManageCatalog ? "Group products so they're easy to find and report on." : "How products are grouped."
        }
      />
      <CategoriesTab
        // Products, showing just this category.
        onShowProducts={(categoryId) => router.push(`${ROUTES.products}?category=${encodeURIComponent(categoryId)}`)}
      />
    </div>
  );
}
