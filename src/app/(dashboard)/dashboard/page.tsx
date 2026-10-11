"use client";

import { PageHeader } from "@/components/shared/page-header";
import { useMe } from "@/features/auth/hooks/use-me";
import { DashboardOverview } from "@/features/dashboard/components/dashboard-overview";

export default function DashboardPage() {
  const { data: me } = useMe();
  const firstName = me?.name.trim().split(/\s+/)[0];

  return (
    <div>
      <PageHeader
        title={`Welcome${firstName ? `, ${firstName}` : ""}`}
        description={me?.role === "ADMIN" ? "Here's how the store is doing." : "Here's how your sales are going."}
      />
      <DashboardOverview />
    </div>
  );
}
