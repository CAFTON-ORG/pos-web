import { Suspense } from "react";
import type { Metadata } from "next";
import { SalesView } from "@/features/sales/components/sales-view";

export const metadata: Metadata = { title: "Sales Transactions · Cafton POS" };

// SalesView reads its starting period from the URL (useSearchParams), which
// Next.js needs inside a Suspense boundary.
export default function SalesPage() {
  return (
    <Suspense>
      <SalesView />
    </Suspense>
  );
}
