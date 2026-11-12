import { Suspense } from "react";
import type { Metadata } from "next";
import { MovementsView } from "@/features/inventory/components/movements-view";

export const metadata: Metadata = { title: "Stock Movements · Cafton POS" };

// The view keeps its filters in the URL (useSearchParams), which Next.js needs inside a Suspense boundary.
export default function Page() {
  return (
    <Suspense>
      <MovementsView />
    </Suspense>
  );
}
