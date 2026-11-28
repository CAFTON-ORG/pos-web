"use client";

import { Suspense } from "react";
import { Stagger, StaggerItem } from "@/components/shared/motion/stagger";
import { DashboardHeader } from "@/features/dashboard/components/dashboard-header";
import { DashboardOverview } from "@/features/dashboard/components/dashboard-overview";
import { WelcomeChecklist } from "@/features/businesses/components/welcome-checklist";

/** Reveals top to bottom once per visit: the header, then each section
 * (which then reveals its own rows as its data arrives). The overview reads
 * its period from the URL (useSearchParams), which needs a Suspense boundary. */
export default function DashboardPage() {
  return (
    <Stagger className="flex flex-col gap-8" childDelay={0.08}>
      <StaggerItem>
        <DashboardHeader />
      </StaggerItem>
      {/* Right after a business was created (?welcome=1). Reads the URL, hence Suspense. */}
      <Suspense>
        <WelcomeChecklist />
      </Suspense>
      <Suspense>
        <DashboardOverview />
      </Suspense>
    </Stagger>
  );
}
