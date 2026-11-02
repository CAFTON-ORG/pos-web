"use client";

import Link from "next/link";
import { CloudAlert, ReceiptText, RotateCw, ShoppingCart, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { FadeIn } from "@/components/shared/motion/stagger";
import { ROUTES } from "@/constants/routes";
import { useOnline } from "@/hooks/use-online";
import { cn } from "@/lib/utils";

/** The sales section while it first loads: the same rows at the same heights
 * as the real thing, so nothing jumps when the data arrives. */
export function AnalyticsSkeleton({ withProfit = false }: { withProfit?: boolean }) {
  return (
    <div className="flex flex-col gap-4" aria-busy aria-label="Loading sales">
      <div className={cn("grid gap-4 sm:grid-cols-2", withProfit ? "xl:grid-cols-5" : "xl:grid-cols-4")}>
        {Array.from({ length: withProfit ? 5 : 4 }).map((_, i) => (
          <Skeleton key={i} className="h-40" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-100 lg:col-span-2" />
        <Skeleton className="h-100" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-92" />
        <Skeleton className="h-92" />
      </div>
      <Skeleton className="h-96" />
    </div>
  );
}

/** Couldn't load: say why if we can (offline), and let them try again. */
export function AnalyticsError({ onRetry, retrying }: { onRetry: () => void; retrying: boolean }) {
  const online = useOnline();

  return (
    <FadeIn>
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">{online ? <CloudAlert /> : <WifiOff />}</EmptyMedia>
          <EmptyTitle>{online ? "Couldn't load sales" : "You're offline"}</EmptyTitle>
          <EmptyDescription>
            {online
              ? "Something went wrong on our side. Your sales are safe; this is just the report."
              : "Sales will show once this device is back online."}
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

/** No sales in the period: one clear message instead of a row of empty
 * charts, with the two things worth doing next. */
export function AnalyticsEmpty({
  period,
  onLonger,
  canRingUp = true,
}: {
  period: string;
  /** Switch to the next longer period, when there is one. */
  onLonger?: () => void;
  canRingUp?: boolean;
}) {
  return (
    <FadeIn>
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ReceiptText />
          </EmptyMedia>
          <EmptyTitle>No sales {period}</EmptyTitle>
          <EmptyDescription>
            Sales show up here as soon as they&apos;re rung up.
            {onLonger && " Or look back over a longer period."}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent className="flex-row flex-wrap justify-center">
          {canRingUp && (
            <Button render={<Link href={ROUTES.register} />} nativeButton={false}>
              <ShoppingCart data-icon="inline-start" />
              Open register
            </Button>
          )}
          {onLonger && (
            <Button variant="outline" onClick={onLonger}>
              Show a longer period
            </Button>
          )}
        </EmptyContent>
      </Empty>
    </FadeIn>
  );
}
