import { Suspense } from "react";
import type { Metadata } from "next";
import { PurchaseReturnsView } from "@/features/purchasing/components/purchase-returns-view";

export const metadata: Metadata = { title: "Purchase Returns · Cafton POS" };

// The view keeps its filters and open document in the URL (useSearchParams), which Next.js needs inside a Suspense boundary.
export default function Page() {
  return (
    <Suspense>
      <PurchaseReturnsView />
    </Suspense>
  );
}
