"use client";

import { useState } from "react";
import Link from "next/link";
import { PackageOpen, PackagePlus, ShoppingCart, UserPlus, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AnimatedNumber } from "@/components/shared/motion/animated-number";
import { Pressable } from "@/components/shared/motion/pressable";
import { ROUTES } from "@/constants/routes";
import { useMe } from "@/features/auth/hooks/use-me";
import { useSalesAnalytics } from "@/features/analytics/hooks/use-sales-analytics";
import { formatCount, formatPeso } from "@/features/analytics/lib/format";
import { useCatalogAccess } from "@/features/products/hooks/use-catalog-access";

const TODAY = { preset: "today" } as const;

function greeting(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

/** Today's date, a greeting, how today is going so far, and the things people
 * come to the dashboard to start. */
export function DashboardHeader() {
  const { data: me } = useMe();
  // Fixed for the visit: the greeting shouldn't flip mid-glance.
  const [now] = useState(() => new Date());
  const firstName = me?.name.trim().split(/\s+/)[0];

  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
      <div className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">
          {now.toLocaleDateString("en-PH", { weekday: "long", month: "long", day: "numeric" })}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">
          {greeting(now.getHours())}
          {firstName ? `, ${firstName}` : ""}
        </h1>
        <TodaySoFar mine={me?.role !== "ADMIN"} />
      </div>
      <QuickActions />
    </div>
  );
}

/** "₱12,340 sold today across 48 sales", counting up. Shares its query with
 * the sales breakdown on "Today", so picking that costs nothing extra. */
function TodaySoFar({ mine }: { mine: boolean }) {
  const { data, isLoading, isError } = useSalesAnalytics(TODAY);

  if (isLoading) return <Skeleton className="mt-0.5 h-5 w-56" />;
  if (isError || !data) return null;

  const { revenue, transactions } = data.summary;
  if (transactions.value === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {mine ? "No sales rung up by you yet today." : "No sales yet today."}
      </p>
    );
  }

  return (
    <p className="text-sm text-muted-foreground">
      {mine ? "You've sold " : ""}
      <AnimatedNumber value={revenue.value} format={formatPeso} className="font-medium text-foreground" />
      {mine ? " today across " : " sold today across "}
      <AnimatedNumber value={transactions.value} format={formatCount} className="font-medium text-foreground" />{" "}
      {transactions.value === 1 ? "sale" : "sales"}.
    </p>
  );
}

type Action = { href: string; label: string; icon: LucideIcon; primary?: boolean };

function QuickActions() {
  const { isAdmin, canManageCatalog, canRestock } = useCatalogAccess();

  const actions: Action[] = [
    { href: ROUTES.register, label: "Open register", icon: ShoppingCart, primary: true },
    ...(canManageCatalog ? [{ href: `${ROUTES.products}?new=1`, label: "Add product", icon: PackagePlus }] : []),
    ...(canRestock ? [{ href: ROUTES.inventory, label: "Restock", icon: PackageOpen }] : []),
    ...(isAdmin ? [{ href: `${ROUTES.employees}?invite=1`, label: "Invite employee", icon: UserPlus }] : []),
  ];

  return (
    <nav aria-label="Quick actions" className="flex flex-wrap gap-2">
      {actions.map(({ href, label, icon: Icon, primary }) => (
        <Pressable key={label} lift={1}>
          <Button
            size="lg"
            variant={primary ? "default" : "outline"}
            render={<Link href={href} />}
            nativeButton={false}
          >
            <Icon data-icon="inline-start" />
            {label}
          </Button>
        </Pressable>
      ))}
    </nav>
  );
}
