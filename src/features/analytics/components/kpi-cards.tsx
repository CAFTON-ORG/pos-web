"use client";

import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Info,
  Minus,
  Package,
  PiggyBank,
  Receipt,
  ShoppingBasket,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { AnimatedNumber } from "@/components/shared/motion/animated-number";
import { Pressable } from "@/components/shared/motion/pressable";
import { ROUTES } from "@/constants/routes";
import { EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { formatCount, formatPeso, formatPesoCents, percentChange } from "../lib/format";
import { rangeOption, type AnalyticsRange, type DailySales, type Metric, type SalesSummary } from "../types";
import { Sparkline } from "./sparkline";

/** The headline numbers, plus gross profit for anyone who can see costs. Each is
 * a stat tile, not a chart — the number is the point. Every tile opens the
 * list behind its number. */
export function KpiCards({ summary, daily, range }: { summary: SalesSummary; daily: DailySales[]; range: AnalyticsRange }) {
  const option = rangeOption(range);
  const missingCosts = summary.itemsWithoutCost ?? 0;
  const salesHref = `${ROUTES.sales}?range=${option.sales}`;

  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-4 sm:grid-cols-2 [&>*]:min-w-0",
        summary.grossProfit ? "xl:grid-cols-5" : "xl:grid-cols-4",
      )}
    >
      <KpiCard
        label="Sales"
        icon={Wallet}
        metric={summary.revenue}
        format={formatPeso}
        previousLabel={option.previous}
        trend={daily.map((d) => d.revenue)}
        href={salesHref}
        linkLabel={`Sales: see the sales from ${option.period}`}
      />
      <KpiCard
        label="Transactions"
        icon={Receipt}
        metric={summary.transactions}
        format={formatCount}
        previousLabel={option.previous}
        trend={daily.map((d) => d.transactions)}
        href={salesHref}
        linkLabel={`Transactions: see the sales from ${option.period}`}
      />
      <KpiCard
        label="Average sale"
        icon={ShoppingBasket}
        metric={summary.averageSale}
        format={formatPesoCents}
        decimals={2}
        previousLabel={option.previous}
        trend={daily.map((d) => (d.transactions ? d.revenue / d.transactions : 0))}
        href={salesHref}
        linkLabel={`Average sale: see the sales from ${option.period}`}
      />
      <KpiCard
        label="Items sold"
        icon={Package}
        metric={summary.itemsSold}
        format={formatCount}
        previousLabel={option.previous}
        href={ROUTES.products}
        linkLabel="Items sold: see the products"
      />
      {summary.grossProfit && (
        <KpiCard
          label="Gross profit"
          icon={PiggyBank}
          metric={summary.grossProfit}
          format={formatPeso}
          previousLabel={option.previous}
          href={salesHref}
          linkLabel={`Gross profit: see the sales from ${option.period}`}
          note={
            missingCosts > 0
              ? `Leaves out ${formatCount(missingCosts)} ${missingCosts === 1 ? "item" : "items"} sold without a cost.`
              : undefined
          }
        />
      )}
    </div>
  );
}

function KpiCard({
  label,
  icon: Icon,
  metric,
  format,
  decimals = 0,
  previousLabel,
  trend,
  href,
  linkLabel,
  note,
}: {
  label: string;
  icon: LucideIcon;
  metric: Metric;
  format: (value: number) => string;
  decimals?: number;
  previousLabel: string;
  trend?: number[];
  href: string;
  linkLabel: string;
  note?: string;
}) {
  const change = percentChange(metric.value, metric.previous);

  return (
    <Pressable className="h-full">
      {/* The link is stretched over the whole tile (not wrapped around it), so
          the note's tooltip button can sit above it without nesting. */}
      <Card
        size="sm"
        className="relative h-full transition-shadow duration-200 hover:shadow-md has-[a:focus-visible]:ring-3 has-[a:focus-visible]:ring-ring/30"
      >
        <CardHeader>
          <CardDescription>{label}</CardDescription>
          {/* Proportional figures on a standalone number; tabular-nums only while it counts. */}
          <CardTitle className="text-2xl font-semibold">
            <AnimatedNumber value={metric.value} format={format} decimals={decimals} />
          </CardTitle>
          <CardAction>
            <Icon className="size-4 text-muted-foreground" />
          </CardAction>
        </CardHeader>
        {trend && trend.length > 1 && (
          <CardContent>
            <Sparkline values={trend} />
          </CardContent>
        )}
        <CardFooter className="mt-auto flex-wrap items-center gap-1 text-xs text-muted-foreground">
          <Delta change={change} />
          <span>vs {previousLabel}</span>
          {note && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label="About this number"
                    className="relative z-10 -my-1 text-muted-foreground"
                  />
                }
              >
                <Info />
              </TooltipTrigger>
              <TooltipContent>{note}</TooltipContent>
            </Tooltip>
          )}
        </CardFooter>
        <Link href={href} aria-label={linkLabel} className="absolute inset-0 rounded-[inherit] outline-none" />
      </Card>
    </Pressable>
  );
}

/** Direction is carried by the arrow and the sign, so color is never the only
 * cue. It pops in once the number has mostly counted, and again on change. */
function Delta({ change }: { change: number | null }) {
  if (change === null) return <span>No earlier data</span>;

  const rounded = Math.round(change * 10) / 10;
  const Icon = rounded > 0 ? ArrowUpRight : rounded < 0 ? ArrowDownRight : Minus;

  return (
    <motion.span
      key={rounded}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.45, duration: 0.3, ease: EASE }}
      className={cn(
        "flex items-center gap-0.5 font-medium",
        rounded > 0 && "text-success",
        rounded < 0 && "text-destructive",
      )}
    >
      <Icon className="size-3.5" />
      {rounded > 0 ? "+" : ""}
      {rounded.toFixed(1)}%
    </motion.span>
  );
}
