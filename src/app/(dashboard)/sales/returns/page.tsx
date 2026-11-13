import { Suspense } from "react";
import type { Metadata } from "next";
import { SalesReturnsView } from "@/features/sales/components/sales-returns-view";

export const metadata: Metadata = { title: "Sales Returns · Cafton POS" };

// The view keeps its filters in the URL (useSearchParams), which Next.js needs inside a Suspense boundary.
export default function Page() {
  return (
    <Suspense>
      <SalesReturnsView />
    </Suspense>
  );
}
