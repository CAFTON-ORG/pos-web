import { Suspense } from "react";
import type { Metadata } from "next";
import { SalesReportsView } from "@/features/sales/components/sales-reports-view";

export const metadata: Metadata = { title: "Sales Reports · Cafton POS" };

// The view keeps its report and filters in the URL (useSearchParams), which Next.js needs inside a Suspense boundary.
export default function Page() {
  return (
    <Suspense>
      <SalesReportsView />
    </Suspense>
  );
}
