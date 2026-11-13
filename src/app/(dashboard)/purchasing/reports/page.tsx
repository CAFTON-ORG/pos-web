import { Suspense } from "react";
import type { Metadata } from "next";
import { PurchaseReportsView } from "@/features/purchasing/components/purchase-reports-view";

export const metadata: Metadata = { title: "Purchase Reports · Cafton POS" };

// The view keeps its filters and open document in the URL (useSearchParams), which Next.js needs inside a Suspense boundary.
export default function Page() {
  return (
    <Suspense>
      <PurchaseReportsView />
    </Suspense>
  );
}
