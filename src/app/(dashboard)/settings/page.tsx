import { Suspense } from "react";
import { SettingsRedirect } from "@/features/settings/components/settings-redirect";

// Settings is a modal now (#128): old links open it on the dashboard.
export default function SettingsPage() {
  return (
    <Suspense>
      <SettingsRedirect from="settings" />
    </Suspense>
  );
}
