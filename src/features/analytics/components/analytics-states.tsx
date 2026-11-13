"use client";

import Link from "next/link";
import { CloudAlert, ReceiptText, RotateCw, ShoppingCart, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import { FadeIn } from "@/components/shared/motion/stagger";
import { ROUTES } from "@/constants/routes";
import { useOnline } from "@/hooks/use-online";

/** Couldn't load: say why if we can (offline), and let them try again. */
export function AnalyticsError({
  onRetry,
  retrying,
  subject = "sales",
}: {
  onRetry: () => void;
  retrying: boolean;
  /** What didn't load: "sales", "the overview". */
  subject?: string;
}) {
  const online = useOnline();

  return (
    <FadeIn>
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">{online ? <CloudAlert /> : <WifiOff />}</EmptyMedia>
          <EmptyTitle>{online ? `Couldn't load ${subject}` : "You're offline"}</EmptyTitle>
          <EmptyDescription>
            {online
              ? "Something went wrong on our side. Your records are safe; this is just the report."
              : "The figures will show once this device is back online."}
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
