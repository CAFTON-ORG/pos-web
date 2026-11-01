import { Suspense } from "react";
import type { Metadata } from "next";
import { EmployeesView } from "@/features/employees/components/employees-view";

export const metadata: Metadata = { title: "Employees · Cafton POS" };

// EmployeesView reads its starting filter from the URL (useSearchParams),
// which Next.js needs inside a Suspense boundary.
export default function EmployeesPage() {
  return (
    <Suspense>
      <EmployeesView />
    </Suspense>
  );
}
