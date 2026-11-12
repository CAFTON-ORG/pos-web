import { Suspense } from "react";
import type { Metadata } from "next";
import { SupplierPaymentsView } from "@/features/purchasing/components/supplier-payments-view";

export const metadata: Metadata = { title: "Supplier Payments · Cafton POS" };

// The view keeps its filters and open document in the URL (useSearchParams), which Next.js needs inside a Suspense boundary.
export default function Page() {
  return (
    <Suspense>
      <SupplierPaymentsView />
    </Suspense>
  );
}
