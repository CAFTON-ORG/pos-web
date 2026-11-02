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

/** Shaped like the list (a day header, then rows / cards at their real height). */
export function SalesListSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy aria-label="Loading sales">
      <Skeleton className="hidden h-4 w-full sm:block" />
      {[5, 3].map((rows, g) => (
        <div key={g} className="flex flex-col gap-2">
          <div className="flex justify-between py-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-32" />
          </div>
          <div className="flex flex-col divide-y overflow-hidden rounded-2xl border">
            {Array.from({ length: rows }).map((_, i) => (
              <div key={i} className="px-4 py-3 sm:py-2.5">
                <Skeleton className="h-16 sm:h-7" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Never "No sales": say it failed (or that we're offline), and offer a retry. */
export function SalesError({ onRetry, retrying }: { onRetry: () => void; retrying: boolean }) {
  const online = useOnline();
  return (
    <FadeIn>
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">{online ? <CloudAlert /> : <WifiOff />}</EmptyMedia>
          <EmptyTitle>{online ? "Couldn't load sales" : "You're offline"}</EmptyTitle>
          <EmptyDescription>
            {online
              ? "The sales are safe; only this list didn't load. Try again in a moment."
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

/** Nothing matches: say what was looked for, and what to try next. */
export function SalesEmpty({
  title,
  description,
  onClear,
  onLonger,
  showRegister,
}: {
  title: string;
  description: string;
  onClear?: () => void;
  onLonger?: () => void;
  showRegister: boolean;
}) {
  return (
    <FadeIn>
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ReceiptText />
          </EmptyMedia>
          <EmptyTitle>{title}</EmptyTitle>
          <EmptyDescription>{description}</EmptyDescription>
        </EmptyHeader>
        {(onClear || onLonger || showRegister) && (
          <EmptyContent className="flex-row flex-wrap justify-center">
            {showRegister && (
              <Button render={<Link href={ROUTES.register} />} nativeButton={false}>
                <ShoppingCart data-icon="inline-start" />
                Open register
              </Button>
            )}
            {onLonger && (
              <Button variant="outline" onClick={onLonger}>
                Try a longer period
              </Button>
            )}
            {onClear && (
              <Button variant="outline" onClick={onClear}>
                Clear filters
              </Button>
            )}
          </EmptyContent>
        )}
      </Empty>
    </FadeIn>
  );
}
