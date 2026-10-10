"use client";

import Link from "next/link";
import { ArrowRight, Clock, MailPlus, ShieldUser, UserCheck, UserX } from "lucide-react";
import type { ReactNode } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { useMe } from "@/features/auth/hooks/use-me";
import { ROLE_LABELS, type UserStatus } from "@/features/auth/types";
import { useEmployees } from "@/features/employees/hooks/use-employees";

/** Role-aware landing view. Admins get a staff summary straight from the
 * employees API; everyone sees their own account at a glance. */
export function DashboardOverview() {
  const { data: me } = useMe();
  if (!me) return null;

  return (
    <div className="flex flex-col gap-6">
      {me.role === "ADMIN" && <StaffSummary />}

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard
          icon={<ShieldUser className="size-4" />}
          label="Your role"
          value={ROLE_LABELS[me.role]}
          hint={me.role === "ADMIN" ? "Full access, including employees." : "Register access."}
        />
        <StatCard
          icon={<Clock className="size-4" />}
          label="Signed in"
          value={
            me.lastLoginAt
              ? new Date(me.lastLoginAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
              : "Just now"
          }
          hint="Sign out at the end of your shift on shared registers."
        />
      </div>
    </div>
  );
}

function StaffSummary() {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <CardTitle>Staff</CardTitle>
          <CardDescription>Who can sign in to the POS.</CardDescription>
        </div>
        <Link
          href={ROUTES.employees}
          className="flex shrink-0 items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          Manage <ArrowRight className="size-4" />
        </Link>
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
        <span className="text-2xl font-semibold tabular-nums">{isError ? "—" : data?.total}</span>
      )}
    </div>
  );
}

function StatCard({ icon, label, value, hint }: { icon: ReactNode; label: string; value: string; hint: string }) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-1">
        <span className="flex items-center gap-2 text-sm text-muted-foreground">
          {icon}
          {label}
        </span>
        <span className="text-lg font-semibold">{value}</span>
        <span className="text-xs text-muted-foreground">{hint}</span>
      </CardContent>
    </Card>
  );
}
