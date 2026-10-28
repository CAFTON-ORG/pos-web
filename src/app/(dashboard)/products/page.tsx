import type { Metadata } from "next";
import { ProductsView } from "@/features/products/components/products-view";

export const metadata: Metadata = { title: "Products · Cafton POS" };

export default function ProductsPage() {
  return <ProductsView />;
}
