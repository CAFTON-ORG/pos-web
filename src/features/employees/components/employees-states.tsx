"use client";

import { CloudAlert, RotateCw, SearchX, UserPlus, Users, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { FadeIn } from "@/components/shared/motion/stagger";
import { useOnline } from "@/hooks/use-online";

/** Shaped like the list: rows from lg up, cards below. */
export function EmployeesSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-2" aria-busy aria-label="Loading employees">
      <Skeleton className="hidden h-4 w-full lg:block" />
      <div className="flex flex-col divide-y overflow-hidden rounded-2xl border">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex flex-col gap-2 px-4 py-3 lg:flex-row lg:items-center lg:gap-3 lg:py-2.5">
            <div className="flex flex-1 items-center gap-3">
              <Skeleton className="size-8 rounded-full" />
              <div className="flex flex-col gap-1.5">
                <Skeleton className="h-3.5 w-32" />
                <Skeleton className="h-3 w-44" />
              </div>
            </div>
            <div className="flex gap-2 pl-11 lg:w-[calc(5.5rem+6.5rem+8.5rem+30%)] lg:pl-0">
              <Skeleton className="h-5 w-16 rounded-2xl" />
              <Skeleton className="h-5 w-24 rounded-2xl" />
              <Skeleton className="h-5 w-16 rounded-2xl" />
              <Skeleton className="ml-auto hidden h-4 w-20 lg:block" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Never an empty list: say it failed (or that we're offline), and offer a retry. */
export function EmployeesError({
  message,
  onRetry,
  retrying,
}: {
  message?: string;
  onRetry: () => void;
  retrying: boolean;
}) {
  const online = useOnline();
  return (
    <FadeIn>
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">{online ? <CloudAlert /> : <WifiOff />}</EmptyMedia>
          <EmptyTitle>{online ? "Couldn't load employees" : "You're offline"}</EmptyTitle>
          <EmptyDescription>
            {online
              ? (message ?? "Something went wrong on the way. Try again in a moment.")
              : "The list will load once this device is back online."}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" onClick={onRetry} disabled={retrying}>
            {retrying ? <Spinner data-icon="inline-start" /> : <RotateCw data-icon="inline-start" />}
            {retrying ? "Trying again…" : "Try again"}
          </Button>
        </EmptyContent>
      </Empty>
    </FadeIn>
  );
}

/** Nothing matches the search or filters. */
export function EmployeesNoMatch({ search, onClear }: { search: string; onClear: () => void }) {
  return (
    <FadeIn>
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <SearchX />
          </EmptyMedia>
          <EmptyTitle>{search ? `No one matches “${search}”` : "No one matches these filters"}</EmptyTitle>
          <EmptyDescription>
            {search ? "Check the spelling, or search by email instead." : "Try removing a filter."}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" onClick={onClear}>
            Clear filters
          </Button>
        </EmptyContent>
      </Empty>
    </FadeIn>
  );
}

/** Only the owner so far: nudge them to add the team. Shown under the one-row list. */
export function EmployeesOnboarding({ onAdd }: { onAdd: () => void }) {
  return (
    <FadeIn>
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Users />
          </EmptyMedia>
          <EmptyTitle>It&apos;s just you so far</EmptyTitle>
          <EmptyDescription>
            Add your team so each sale is tracked per cashier, and decide who can touch the inventory.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button onClick={onAdd}>
            <UserPlus data-icon="inline-start" />
            Add employee
          </Button>
        </EmptyContent>
      </Empty>
    </FadeIn>
  );
}
