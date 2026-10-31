import { Suspense } from "react";
import type { Metadata } from "next";
import { ProductsView } from "@/features/products/components/products-view";

export const metadata: Metadata = { title: "Products · Cafton POS" };

// ProductsView keeps its tab and filters in the URL (useSearchParams), which
// Next.js needs inside a Suspense boundary.
export default function ProductsPage() {
  return (
    <Suspense>
      <ProductsView />
    </Suspense>
  );
}
