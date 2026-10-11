"use client";

import Link from "next/link";
import { ArrowRight, MailPlus, UserCheck, UserX } from "lucide-react";
import type { ReactNode } from "react";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { useMe } from "@/features/auth/hooks/use-me";
import type { UserStatus } from "@/features/auth/types";
import { useEmployees } from "@/features/employees/hooks/use-employees";
import { SalesAnalytics } from "@/features/analytics/components/sales-analytics";

/** Role-aware landing view: sales analytics for everyone (store-wide for
 * admins, your own sales for employees), plus a live staff summary for admins. */
export function DashboardOverview() {
  const { data: me } = useMe();
  if (!me) return null;

  return (
    <div className="flex flex-col gap-8">
      <SalesAnalytics />
      {me.role === "ADMIN" && <StaffSummary />}
    </div>
  );
}

function StaffSummary() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Staff</CardTitle>
        <CardDescription>Who can sign in to the POS.</CardDescription>
        <CardAction>
          <Link
            href={ROUTES.employees}
            className="flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            Manage <ArrowRight className="size-4" />
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-3">
        <StatusCount status="ACTIVE" label="Active" icon={<UserCheck className="size-4" />} />
        <StatusCount status="INVITED" label="Waiting on invite" icon={<MailPlus className="size-4" />} />
        <StatusCount status="DISABLED" label="Disabled" icon={<UserX className="size-4" />} />
      </CardContent>
    </Card>
  );
}

/** One list request per status; only `total` is used. */
function StatusCount({ status, label, icon }: { status: UserStatus; label: string; icon: ReactNode }) {
  const { data, isLoading, isError } = useEmployees({ status });

  return (
    <div className="flex flex-col gap-1 rounded-xl border p-4">
      <span className="flex items-center gap-2 text-sm text-muted-foreground">
        {icon}
        {label}
      </span>
      {isLoading ? (
        <Skeleton className="h-8 w-12" />
      ) : (
        <span className="text-2xl font-semibold">{isError ? "—" : data?.total}</span>
      )}
    </div>
  );
}
