import { Suspense } from "react";
import type { Metadata } from "next";
import { PurchaseOrdersView } from "@/features/purchasing/components/purchase-orders-view";

export const metadata: Metadata = { title: "Purchase Orders · Cafton POS" };

// The view keeps its filters and open document in the URL (useSearchParams), which Next.js needs inside a Suspense boundary.
export default function Page() {
  return (
    <Suspense>
      <PurchaseOrdersView />
    </Suspense>
  );
}
