import type { Metadata } from "next";
import { BusinessPicker } from "@/features/businesses/components/business-picker";

export const metadata: Metadata = { title: "Your businesses · Cafton POS" };

export default function BusinessesPage() {
  return <BusinessPicker />;
}
