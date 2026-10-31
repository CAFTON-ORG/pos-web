import type { Metadata } from "next";
import { RegisterView } from "@/features/register/components/register-view";

export const metadata: Metadata = { title: "Register · Cafton POS" };

export default function RegisterPage() {
  return <RegisterView />;
}
