import { Suspense } from "react";
import type { Metadata } from "next";
import { BusinessReportsView } from "@/features/reports/components/business-reports-view";

export const metadata: Metadata = { title: "Business Reports · Cafton POS" };

// The view keeps its report and filters in the URL (useSearchParams), which Next.js needs inside a Suspense boundary.
export default function Page() {
  return (
    <Suspense>
      <BusinessReportsView />
    </Suspense>
  );
}
