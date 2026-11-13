import { Suspense } from "react";
import type { Metadata } from "next";
import { ModifiersView } from "@/features/products/components/modifiers-view";

export const metadata: Metadata = { title: "Modifiers · Cafton POS" };

// The view keeps its status filter in the URL (useSearchParams), which Next.js needs inside a Suspense boundary.
export default function Page() {
  return (
    <Suspense>
      <ModifiersView />
    </Suspense>
  );
}
