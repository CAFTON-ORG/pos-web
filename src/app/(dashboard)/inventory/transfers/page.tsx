import { Suspense } from "react";
import type { Metadata } from "next";
import { TransfersView } from "@/features/inventory/components/transfers-view";

export const metadata: Metadata = { title: "Stock Transfers · Cafton POS" };

// The view keeps its filters in the URL (useSearchParams), which Next.js needs inside a Suspense boundary.
export default function Page() {
  return (
    <Suspense>
      <TransfersView />
    </Suspense>
  );
}
