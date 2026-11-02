"use client";

import { Stagger, StaggerItem } from "@/components/shared/motion/stagger";
import { DashboardHeader } from "@/features/dashboard/components/dashboard-header";
import { DashboardOverview } from "@/features/dashboard/components/dashboard-overview";

/** Reveals top to bottom once per visit: the header, then each section
 * (which then reveals its own rows as its data arrives). */
export default function DashboardPage() {
  return (
    <Stagger className="flex flex-col gap-8" childDelay={0.08}>
      <StaggerItem>
        <DashboardHeader />
      </StaggerItem>
      <DashboardOverview />
    </Stagger>
  );
}
