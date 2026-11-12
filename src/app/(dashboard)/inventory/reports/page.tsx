import { Suspense } from "react";
import type { Metadata } from "next";
import { InventoryReportsView } from "@/features/inventory/components/inventory-reports-view";

export const metadata: Metadata = { title: "Inventory Reports · Cafton POS" };

// The view keeps its filters in the URL (useSearchParams), which Next.js needs inside a Suspense boundary.
export default function Page() {
  return (
    <Suspense>
      <InventoryReportsView />
    </Suspense>
  );
}
