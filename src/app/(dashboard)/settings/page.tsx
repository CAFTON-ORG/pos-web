import { Suspense } from "react";
import type { Metadata } from "next";
import { SettingsView } from "@/features/settings/components/settings-view";

export const metadata: Metadata = { title: "Settings · Cafton POS" };

// SettingsView keeps its tab in the URL (useSearchParams), which Next.js needs
// inside a Suspense boundary.
export default function SettingsPage() {
  return (
    <Suspense>
      <SettingsView />
    </Suspense>
  );
}
