"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { MovementTypeBadge, StockStatusBadge } from "@/features/products/components/catalog-badges";
import { formatCentavos } from "@/features/products/lib/format";
import { OrderStatusBadge, ReceiptStatusBadge } from "@/features/purchasing/components/purchasing-ui";
import { DURATION, EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";
import {
  ENSAYMADA,
  GOODS_RECEIPT,
  PURCHASE_ORDER,
  PURCHASE_ORDER_TOTAL,
  SAMPLE_STORE,
  SUPPLIER,
} from "../lib/sample-cafe";
import { LandingRow, SectionHeading } from "./landing-frame";

/** Store time, whatever the visitor's clock: the same on the server and in the browser. */
const time = new Intl.DateTimeFormat("en-PH", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Manila" });

const others = PURCHASE_ORDER.lines.length - 1;

/** A step's glimpse of the screen it happens on: the app's own badges, the example café's numbers. */
function Glimpse({ title, badge, children }: { title: string; badge: ReactNode; children: ReactNode }) {
  return (
    <div className="mt-auto flex flex-col gap-2 rounded-xl border bg-background p-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate font-semibold">{title}</span>
        {badge}
      </div>
      {children}
    </div>
  );
}

const Line = ({ left, right }: { left: ReactNode; right: ReactNode }) => (
  <div className="flex items-baseline justify-between gap-2 text-muted-foreground">
    <span className="min-w-0 truncate">{left}</span>
    <span className="shrink-0 font-medium text-foreground tabular-nums">{right}</span>
  </div>
);

const STEPS: { title: string; text: string; glimpse: ReactNode }[] = [
  {
    title: "Order from your supplier",
    text: "A purchase order lists what you need and what it costs.",
    glimpse: (
      <Glimpse title={PURCHASE_ORDER.label} badge={<OrderStatusBadge status="ORDERED" />}>
        <span className="truncate text-muted-foreground">{SUPPLIER}</span>
        <Line left={`Ensaymada × ${ENSAYMADA.received}`} right={formatCentavos(ENSAYMADA.unitCost)} />
        <Line left={`+${others} more items`} right={formatCentavos(PURCHASE_ORDER_TOTAL)} />
      </Glimpse>
    ),
  },
  {
    title: "Receive the delivery",
    text: "Confirming what arrived adds it to stock, at the store it arrived at.",
    glimpse: (
      <Glimpse title={GOODS_RECEIPT.label} badge={<ReceiptStatusBadge status="CONFIRMED" />}>
        <Line left="Ensaymada" right={`+${ENSAYMADA.received} pc`} />
        <span className="text-muted-foreground">
          {GOODS_RECEIPT.receivedBy}, {time.format(new Date(GOODS_RECEIPT.receivedAt))}
        </span>
      </Glimpse>
    ),
  },
  {
    title: "Stock goes up",
    text: "Every change is a stock movement you can look back on.",
    glimpse: (
      <Glimpse title="Ensaymada" badge={<MovementTypeBadge type="RECEIPT" />}>
        <span className="text-muted-foreground">{SAMPLE_STORE.location}</span>
        <Line left="On hand" right={`${ENSAYMADA.before} → ${ENSAYMADA.afterDelivery} pc`} />
      </Glimpse>
    ),
  },
  {
    title: "Sell it at the Register",
    text: "Each sale takes what was sold out of stock.",
    glimpse: (
      <Glimpse title="Today" badge={<MovementTypeBadge type="SALE" />}>
        <Line left={`${ENSAYMADA.sold} sold`} right={formatCentavos(ENSAYMADA.sold * ENSAYMADA.price)} />
        <Line left="On hand" right={`${ENSAYMADA.afterDelivery} → ${ENSAYMADA.left} pc`} />
      </Glimpse>
    ),
  },
  {
    title: "Read the numbers",
    text: "Sales, stock and purchases meet in the reports.",
    glimpse: (
      <Glimpse title="Sales by product" badge={<StockStatusBadge isLow={false} isOut={false} />}>
        <Line left={`Ensaymada × ${ENSAYMADA.sold}`} right={formatCentavos(ENSAYMADA.sold * ENSAYMADA.price)} />
        <Line left="On hand now" right={`${ENSAYMADA.left} pc`} />
      </Glimpse>
    ),
  },
];

/**
 * "More than a point-of-sale system" (#151): one item, the example café's
 * Ensaymada, from the order to the supplier to the day's report, in five
 * connected steps. The same numbers as the rest of the page: 24 ordered and
 * received, 15 → 39 on hand, 21 sold, 18 left, as the inventory list and
 * the sales report say.
 *
 * Desktop: one row, arrows between. Tablet: two rows. Phone: a timeline.
 * The steps fade in one after another as they come into view, from a
 * visible start (reduced motion keeps only the fade).
 */
export function WorkflowSection() {
  return (
    <LandingRow
      id="workflow"
      aria-labelledby="workflow-title"
      className="scroll-mt-[64px]"
      innerClassName="flex flex-col gap-8 py-[48px] sm:py-[64px] lg:py-[72px]"
    >
      <SectionHeading id="workflow-title" eyebrow="Beyond the till" title="More than a point-of-sale system.">
        Manage the complete flow of your business, from purchasing products to tracking inventory and processing sales.
        Here&apos;s one tray of ensaymada, from the order to the day&apos;s report.
      </SectionHeading>

      <ol className="flex flex-col gap-4 md:grid md:grid-cols-3 lg:grid-cols-5">
        {STEPS.map((step, i) => {
          const last = i === STEPS.length - 1;
          return (
            <motion.li
              key={step.title}
              initial={{ opacity: 0.35, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: DURATION.base, ease: EASE, delay: i * 0.08 }}
              // Phones: a timeline (number on a rail); from md, cards.
              className="relative flex min-w-0 pl-12 md:pl-0"
            >
              <span
                aria-hidden
                className={cn("absolute top-12 bottom-[-16px] left-[17px] w-px bg-border md:hidden", last && "hidden")}
              />
              <article className="flex w-full min-w-0 flex-col gap-3 rounded-2xl border bg-card p-4">
                <div className="flex items-start gap-3">
                  <span className="absolute top-2 left-0 flex size-9 shrink-0 items-center justify-center rounded-full border bg-background text-sm font-semibold tabular-nums md:static md:size-8">
                    <span className="sr-only">Step </span>
                    {i + 1}
                  </span>
                  <h3 className="pt-0.5 font-semibold text-balance">{step.title}</h3>
                </div>
                <p className="text-sm text-pretty text-muted-foreground">{step.text}</p>
                {step.glimpse}
              </article>
              {/* Desktop: an arrow to the next step, in the gap between the cards. */}
              {!last && (
                <ArrowRight
                  aria-hidden
                  className="absolute top-1/2 -right-3.5 z-10 hidden size-4 -translate-y-1/2 text-muted-foreground lg:block"
                />
              )}
            </motion.li>
          );
        })}
      </ol>
    </LandingRow>
  );
}
