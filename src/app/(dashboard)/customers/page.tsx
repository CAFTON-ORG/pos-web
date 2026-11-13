import { Suspense } from "react";
import type { Metadata } from "next";
import { CustomersView } from "@/features/customers/components/customers-view";

export const metadata: Metadata = { title: "Customers · Cafton POS" };

// The view keeps its filters and open customer in the URL (useSearchParams),
// which Next.js needs inside a Suspense boundary.
export default function CustomersPage() {
  return (
    <Suspense>
      <CustomersView />
    </Suspense>
  );
}
