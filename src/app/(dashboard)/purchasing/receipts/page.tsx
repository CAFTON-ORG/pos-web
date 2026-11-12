import { Suspense } from "react";
import type { Metadata } from "next";
import { GoodsReceiptsView } from "@/features/purchasing/components/goods-receipts-view";

export const metadata: Metadata = { title: "Goods Received · Cafton POS" };

// The view keeps its filters and open document in the URL (useSearchParams), which Next.js needs inside a Suspense boundary.
export default function Page() {
  return (
    <Suspense>
      <GoodsReceiptsView />
    </Suspense>
  );
}
