import { Suspense } from "react";
import type { Metadata } from "next";
import { SuppliersView } from "@/features/suppliers/components/suppliers-view";

export const metadata: Metadata = { title: "Suppliers · Cafton POS" };

// The view keeps its filters and open supplier in the URL (useSearchParams),
// which Next.js needs inside a Suspense boundary.
export default function SuppliersPage() {
  return (
    <Suspense>
      <SuppliersView />
    </Suspense>
  );
}
