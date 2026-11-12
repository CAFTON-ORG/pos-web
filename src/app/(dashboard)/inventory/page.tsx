import { Suspense } from "react";
import type { Metadata } from "next";
import { InventoryView } from "@/features/inventory/components/inventory-view";

export const metadata: Metadata = { title: "Inventory · Cafton POS" };

// The view keeps its filters in the URL (useSearchParams), which Next.js needs inside a Suspense boundary.
export default function Page() {
  return (
    <Suspense>
      <InventoryView />
    </Suspense>
  );
}
