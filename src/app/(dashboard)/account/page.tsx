import { Suspense } from "react";
import { SettingsRedirect } from "@/features/settings/components/settings-redirect";

// Your account lives in Settings now (#128): old links open it there.
export default function AccountPage() {
  return (
    <Suspense>
      <SettingsRedirect from="account" />
    </Suspense>
  );
}
