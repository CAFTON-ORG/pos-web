"use client";

import { useState } from "react";
import { Boxes, Info, Package } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/shared/page-header";
import { useCatalogAccess } from "../hooks/use-catalog-access";
import { InventoryTab } from "./inventory-tab";
import { ProductsTab } from "./products-tab";

type Tab = "products" | "inventory";

/** The catalog and its stock. Everyone signed in sees products; the Inventory
 * tab needs INVENTORY_VIEW, and each action inside it its own permission. */
export function ProductsView() {
  const { ready, canViewInventory, canManageCatalog } = useCatalogAccess();
  const [tab, setTab] = useState<Tab>("products");

  if (!ready) return null;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Products"
        description={
          canManageCatalog
            ? "Manage what you sell, its variants and prices, and the stock on hand."
            : "Look up items, prices and stock."
        }
      />

      <Alert>
        <Info />
        <AlertDescription>
          Sample data. Product management isn&apos;t in pos-api yet, so these items are made up and your changes last
          until you reload the page.
        </AlertDescription>
      </Alert>

      <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)}>
        <TabsList>
          <TabsTrigger value="products" className="px-3">
            <Package />
            Products
          </TabsTrigger>
          {canViewInventory && (
            <TabsTrigger value="inventory" className="px-3">
              <Boxes />
              Inventory
            </TabsTrigger>
          )}
        </TabsList>
        <TabsContent value="products" className="pt-2">
          <ProductsTab />
        </TabsContent>
        {canViewInventory && (
          <TabsContent value="inventory" className="pt-2">
            <InventoryTab />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
