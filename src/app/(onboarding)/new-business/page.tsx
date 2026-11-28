import type { Metadata } from "next";
import { NewBusinessForm } from "@/features/businesses/components/new-business-form";

export const metadata: Metadata = { title: "Create a business · Cafton POS" };

export default function NewBusinessPage() {
  return <NewBusinessForm />;
}
