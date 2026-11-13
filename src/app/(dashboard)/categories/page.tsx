import { Suspense } from "react";
import type { Metadata } from "next";
import { CategoriesView } from "@/features/products/components/categories-view";

export const metadata: Metadata = { title: "Categories · Cafton POS" };

// The view keeps its filters in the URL (useSearchParams), which Next.js needs inside a Suspense boundary.
export default function Page() {
  return (
    <Suspense>
      <CategoriesView />
    </Suspense>
  );
}
