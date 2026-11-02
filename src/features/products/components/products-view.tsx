"use client";

import { Boxes, Package, Tags } from "lucide-react";
import { TabsList } from "@/components/ui/tabs";
import { MotionTabs, MotionTabsContent, MotionTabsTrigger } from "@/components/shared/motion/motion-tabs";
import { PageHeader } from "@/components/shared/page-header";
import { pick, useUrlState } from "@/hooks/use-url-state";
import { useCatalogAccess } from "../hooks/use-catalog-access";
import { CategoriesTab } from "./categories-tab";
import { InventoryTab } from "./inventory-tab";
import { ProductsTab } from "./products-tab";

const TABS = ["products", "inventory", "categories"] as const;
type Tab = (typeof TABS)[number];

/**
 * The catalog, its stock and its categories. Everyone signed in sees products
 * and categories; the Inventory tab needs INVENTORY_VIEW, and each action
 * inside it its own permission. The open tab and every tab's filters live in
 * the URL, so refresh, Back and shared links keep the view. The tabs move like
 * every other tabbed page (`MotionTabs`): the pill glides, panels slide in.
 */
export function ProductsView() {
  const { ready, canViewInventory, canManageCatalog } = useCatalogAccess();
  const { get, update } = useUrlState();
  const requested = pick(get("tab"), TABS, "products");
  const tab: Tab = requested === "inventory" && !canViewInventory ? "products" : requested;

  if (!ready) return null;

  const openTab = (next: Tab) => update({ tab: next === "products" ? null : next }, { push: true });

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Products"
        description={
          canManageCatalog
            ? "Manage what you sell, its variants and prices, the stock on hand, and how it's grouped."
            : "Look up items, prices and stock."
        }
      />

      <MotionTabs value={tab} order={TABS} onValueChange={(value) => openTab(value as Tab)}>
        <TabsList>
          <MotionTabsTrigger value="products" className="px-3">
            <Package />
            Products
          </MotionTabsTrigger>
          {canViewInventory && (
            <MotionTabsTrigger value="inventory" className="px-3">
              <Boxes />
              Inventory
            </MotionTabsTrigger>
          )}
          <MotionTabsTrigger value="categories" className="px-3">
            <Tags />
            Categories
          </MotionTabsTrigger>
        </TabsList>
        <MotionTabsContent value="products" className="pt-2">
          <ProductsTab />
        </MotionTabsContent>
        {canViewInventory && (
          <MotionTabsContent value="inventory" className="pt-2">
            <InventoryTab />
          </MotionTabsContent>
        )}
        <MotionTabsContent value="categories" className="pt-2">
          <CategoriesTab
            onShowProducts={(categoryId) =>
              // The Products tab, showing just this category (and only that filter).
              update({ tab: null, category: categoryId, status: null, q: null, page: null }, { push: true })
            }
          />
        </MotionTabsContent>
      </MotionTabs>
    </div>
  );
}
