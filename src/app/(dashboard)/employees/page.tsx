import type { Metadata } from "next";
import { EmployeesView } from "@/features/employees/components/employees-view";

export const metadata: Metadata = { title: "Employees · Cafton POS" };

export default function EmployeesPage() {
  return <EmployeesView />;
}
