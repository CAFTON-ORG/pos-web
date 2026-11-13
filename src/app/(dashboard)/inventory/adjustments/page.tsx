import { Suspense } from "react";
import type { Metadata } from "next";
import { AdjustmentsView } from "@/features/inventory/components/adjustments-view";

export const metadata: Metadata = { title: "Stock Adjustments · Cafton POS" };

// The view keeps its filters in the URL (useSearchParams), which Next.js needs inside a Suspense boundary.
export default function Page() {
  return (
    <Suspense>
      <AdjustmentsView />
    </Suspense>
  );
}
