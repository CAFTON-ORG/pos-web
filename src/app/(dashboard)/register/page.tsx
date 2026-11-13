import type { Metadata } from "next";
import { RegisterView } from "@/features/register/components/register-view";
import { StaticModals } from "@/lib/modal-frame";

export const metadata: Metadata = { title: "Register · Cafton POS" };

// The Register has no motion (#47): its dialogs and sheets open, close and
// change instantly, so nothing ever stands between a tap and the sale.
export default function RegisterPage() {
  return (
    <StaticModals>
      <RegisterView />
    </StaticModals>
  );
}
