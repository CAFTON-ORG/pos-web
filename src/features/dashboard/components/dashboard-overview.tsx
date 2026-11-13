"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { ArrowRight, CalendarDays, Check, MailPlus, Send, UserCheck, UserX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { AnimatedNumber } from "@/components/shared/motion/animated-number";
import { Pressable } from "@/components/shared/motion/pressable";
import { Stagger, StaggerItem } from "@/components/shared/motion/stagger";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { ROUTES } from "@/constants/routes";
import { ApiError } from "@/lib/api/client";
import { DURATION, EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useMe } from "@/features/auth/hooks/use-me";
import type { UserStatus } from "@/features/auth/types";
import { useResendInvite } from "@/features/employees/hooks/use-employee-mutations";
import { useEmployees } from "@/features/employees/hooks/use-employees";
import type { Employee } from "@/features/employees/types";
import { AnalyticsError } from "@/features/analytics/components/analytics-states";
import { SalesAnalytics } from "@/features/analytics/components/sales-analytics";
import { formatCount } from "@/features/analytics/lib/format";
import { ReportDateRange, reportPeriodPhrase } from "@/features/sales/components/report-date-range";
import { useDashboardPeriod } from "../hooks/use-dashboard-period";
import { useOverview } from "../hooks/use-overview";
import { InventorySummary } from "./inventory-summary";
import { OverviewKpis } from "./overview-kpis";
import { RecentPurchaseOrders, RecentSales } from "./recent-activity";
import { PurchasingTrendChart, SalesPerformanceChart } from "./trend-charts";

/** The longest custom range the dashboard (and pos-api) takes. */
const MAX_DAYS = 366;

/**
 * The owner's consolidated view, role-aware: one period filter (kept in the
 * URL) above everything it scopes. Top to bottom: the KPI row, sales
 * performance and purchasing trends, the sales breakdown, recent sales and
 * purchase orders, the inventory summary, then staff (admins). pos-api leaves
 * out whatever the viewer may not see, and each card only renders when its
 * figures are there: admins get everything; employees their own sales plus
 * whatever their permissions unlock.
 *
 * Motion: each section is a step of the dashboard's entrance, and the
 * overview reveals row by row once its data first arrives. Switching the
 * period keeps the old figures on screen (dimmed, with a progress line) until
 * the new ones land, then numbers count and charts morph to them.
 */
export function DashboardOverview() {
  const { data: me } = useMe();
  const { range, params, setRange } = useDashboardPeriod();
  const { data, isLoading, isError, isFetching, isPlaceholderData, refetch } = useOverview(params);
  if (!me) return null;

  const phrase = reportPeriodPhrase(range);
  const store = me.role === "ADMIN";
  const switching = isPlaceholderData && isFetching;
  const showPurchasing = !!data?.purchasesTrend;

  return (
    <>
      <StaggerItem>
        <section className="flex flex-col gap-4" aria-labelledby="overview-heading" aria-busy={isLoading || switching}>
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 id="overview-heading" className="text-lg font-semibold">
                {store ? "Business overview" : "Your overview"}
              </h2>
              <p className="text-sm text-muted-foreground">
                {store ? "Sales, purchases and stock" : "Your sales, and what you look after"}, {phrase}.
              </p>
            </div>
            <ReportDateRange value={range} onChange={setRange} maxDays={MAX_DAYS} />
          </div>

          {/* Progress line while another period loads over the current one. */}
          <div className="relative -mt-2 h-0.5 overflow-hidden rounded-full" aria-hidden>
            <AnimatePresence>
              {switching && (
                <motion.div
                  key="loading"
                  className="absolute inset-0 bg-muted"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <div className="cafton-indeterminate absolute inset-y-0 left-0 w-1/3 rounded-full bg-primary" />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {!params ? (
            <Empty className="border border-dashed">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <CalendarDays />
                </EmptyMedia>
                <EmptyTitle>Pick the days</EmptyTitle>
                <EmptyDescription>Choose a first and last day under Custom range, up to a year.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : isLoading ? (
            <OverviewSkeleton />
          ) : isError || !data ? (
            <AnalyticsError subject="the overview" onRetry={() => refetch()} retrying={isFetching} />
          ) : (
            // Grid children get min-w-0 so a wide chart or table can shrink to
            // the column instead of widening it past the screen on phones.
            <motion.div className="min-w-0" animate={{ opacity: switching ? 0.55 : 1 }} transition={{ duration: 0.2 }}>
              <Stagger className="flex min-w-0 flex-col gap-4" childDelay={0.08}>
                <StaggerItem>
                  <OverviewKpis overview={data} />
                </StaggerItem>

                <StaggerItem className={cn("grid grid-cols-1 gap-4 [&>*]:min-w-0", showPurchasing && "xl:grid-cols-2")}>
                  <SalesPerformanceChart overview={data} />
                  {showPurchasing && <PurchasingTrendChart overview={data} />}
                </StaggerItem>

                {/* No sales in the period: the chart and Recent sales already say so; no third empty box. */}
                {data.transactions.value > 0 && (
                  <StaggerItem>
                    <SalesAnalytics period={params} phrase={phrase} />
                  </StaggerItem>
                )}

                <StaggerItem
                  className={cn("grid grid-cols-1 gap-4 [&>*]:min-w-0", data.recentPurchaseOrders && "xl:grid-cols-2")}
                >
                  <RecentSales overview={data} phrase={phrase} />
                  {data.recentPurchaseOrders && <RecentPurchaseOrders overview={data} phrase={phrase} />}
                </StaggerItem>

                {data.lowStock !== undefined && (
                  <StaggerItem>
                    <InventorySummary overview={data} />
                  </StaggerItem>
                )}
              </Stagger>
            </motion.div>
          )}
        </section>
      </StaggerItem>
      {store && (
        <StaggerItem>
          <StaffSummary />
        </StaggerItem>
      )}
    </>
  );
}

/** The overview while it first loads: the same rows at about the same heights, so nothing jumps. */
function OverviewSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy aria-label="Loading the overview">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-36" />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <Skeleton className="h-100" />
        <Skeleton className="h-100" />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <Skeleton className="h-80" />
        <Skeleton className="h-80" />
      </div>
    </div>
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
