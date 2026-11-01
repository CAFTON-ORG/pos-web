"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { ArrowRight, Check, MailPlus, Send, UserCheck, UserX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { AnimatedNumber } from "@/components/shared/motion/animated-number";
import { Pressable } from "@/components/shared/motion/pressable";
import { StaggerItem } from "@/components/shared/motion/stagger";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { ROUTES } from "@/constants/routes";
import { ApiError } from "@/lib/api/client";
import { DURATION, EASE } from "@/lib/motion";
import { useMe } from "@/features/auth/hooks/use-me";
import type { UserStatus } from "@/features/auth/types";
import { useResendInvite } from "@/features/employees/hooks/use-employee-mutations";
import { useEmployees } from "@/features/employees/hooks/use-employees";
import type { Employee } from "@/features/employees/types";
import { SalesAnalytics } from "@/features/analytics/components/sales-analytics";
import { formatCount } from "@/features/analytics/lib/format";

/** Role-aware landing view: sales analytics for everyone (store-wide for
 * admins, your own sales for employees), plus a live staff summary for admins.
 * Each section is a step of the dashboard's entrance. */
export function DashboardOverview() {
  const { data: me } = useMe();
  if (!me) return null;

  return (
    <>
      <StaggerItem>
        <SalesAnalytics />
      </StaggerItem>
      {me.role === "ADMIN" && (
        <StaggerItem>
          <StaffSummary />
        </StaggerItem>
      )}
    </>
  );
}

/** How many invites to list on the dashboard before "and N more". */
const PENDING_SHOWN = 4;

function StaffSummary() {
  const invited = useEmployees({ status: "INVITED" });
  const pending = invited.data?.items ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Staff</CardTitle>
        <CardDescription>Who can sign in to the POS.</CardDescription>
        <CardAction>
          <Link
            href={ROUTES.employees}
            className="group flex items-center gap-1 rounded-sm text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            Manage
            <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatusCount status="ACTIVE" label="Active" icon={<UserCheck className="size-4" />} />
          <StatusCount status="INVITED" label="Waiting on invite" icon={<MailPlus className="size-4" />} />
          <StatusCount status="DISABLED" label="Disabled" icon={<UserX className="size-4" />} />
        </div>

        {pending.length > 0 && (
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-medium">Waiting to join</h3>
            <ul className="flex flex-col divide-y rounded-xl border">
              {pending.slice(0, PENDING_SHOWN).map((employee, i) => (
                <motion.li
                  key={employee.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: DURATION.base, ease: EASE, delay: 0.2 + i * 0.05 }}
                  className="flex items-center gap-3 px-3 py-2.5"
                >
                  <PersonAvatar name={employee.name} email={employee.email} size="sm" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-medium">{employee.name || employee.email}</span>
                    {employee.name && <span className="truncate text-xs text-muted-foreground">{employee.email}</span>}
                  </span>
                  <ResendInviteButton employee={employee} />
                </motion.li>
              ))}
            </ul>
            {(invited.data?.total ?? 0) > PENDING_SHOWN && (
              <Link
                href={`${ROUTES.employees}?status=INVITED`}
                className="w-fit text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                and {formatCount((invited.data?.total ?? 0) - PENDING_SHOWN)} more
              </Link>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/** One list request per status; only `total` is used. The tile opens the
 * employee list filtered to that status. */
function StatusCount({ status, label, icon }: { status: UserStatus; label: string; icon: ReactNode }) {
  const { data, isLoading, isError } = useEmployees({ status });

  return (
    <Pressable>
      <Link
        href={`${ROUTES.employees}?status=${status}`}
        className="flex flex-col gap-1 rounded-xl border p-4 outline-none transition-colors duration-200 hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/30"
      >
        <span className="flex items-center gap-2 text-sm text-muted-foreground">
          {icon}
          {label}
        </span>
        {isLoading ? (
          <Skeleton className="h-8 w-12" />
        ) : (
          <span className="text-2xl font-semibold">
            {isError || data === undefined ? "—" : <AnimatedNumber value={data.total} format={formatCount} />}
          </span>
        )}
      </Link>
    </Pressable>
  );
}

/** Sends the invite email again, then shows a tick for a moment. */
function ResendInviteButton({ employee }: { employee: Employee }) {
  const resend = useResendInvite();
  const [sent, setSent] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function onClick() {
    resend.mutate(employee.id, {
      onSuccess: () => {
        setSent(true);
        toast.success(`Invite sent again to ${employee.email}.`);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setSent(false), 2500);
      },
      onError: (error) =>
        toast.error(error instanceof ApiError ? error.message : "Couldn't resend the invite. Please try again."),
    });
  }

  return (
    <Button
      variant="outline"
      size="sm"
      disabled={resend.isPending || sent}
      onClick={onClick}
      aria-label={`Resend invite to ${employee.name || employee.email}`}
      className="min-w-24"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={sent ? "sent" : resend.isPending ? "sending" : "idle"}
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.6 }}
          transition={{ duration: DURATION.fast }}
          className="flex items-center gap-1.5"
        >
          {sent ? (
            <>
              <Check className="size-3.5 text-success" /> Sent
            </>
          ) : resend.isPending ? (
            <>
              <Spinner className="size-3.5" /> Sending
            </>
          ) : (
            <>
              <Send className="size-3.5" /> Resend
            </>
          )}
        </motion.span>
      </AnimatePresence>
    </Button>
  );
}
