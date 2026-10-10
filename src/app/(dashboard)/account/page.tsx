import type { Metadata } from "next";
import { AccountView } from "@/features/auth/components/account-view";

export const metadata: Metadata = { title: "Account · Cafton POS" };

export default function AccountPage() {
  return <AccountView />;
}
