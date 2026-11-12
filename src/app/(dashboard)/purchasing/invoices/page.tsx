import { Suspense } from "react";
import type { Metadata } from "next";
import { SupplierInvoicesView } from "@/features/purchasing/components/supplier-invoices-view";

export const metadata: Metadata = { title: "Supplier Invoices · Cafton POS" };

// The view keeps its filters and open document in the URL (useSearchParams), which Next.js needs inside a Suspense boundary.
export default function Page() {
  return (
    <Suspense>
      <SupplierInvoicesView />
    </Suspense>
  );
}
