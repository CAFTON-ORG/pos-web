import { Suspense } from "react";
import type { Metadata } from "next";
import { LocationsView } from "@/features/locations/components/locations-view";

export const metadata: Metadata = { title: "Stores & Warehouses · Cafton POS" };

// The view keeps its filters and open location in the URL (useSearchParams),
// which Next.js needs inside a Suspense boundary.
export default function LocationsPage() {
  return (
    <Suspense>
      <LocationsView />
    </Suspense>
  );
}
