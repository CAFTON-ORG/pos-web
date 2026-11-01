"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { AnimatedNumber } from "@/components/shared/motion/animated-number";
import { EASE, SPRING } from "@/lib/motion";
import { formatCount, formatPeso } from "../lib/format";
import type { PaymentMethod, PaymentMix } from "../types";

// Color follows the payment method, never its rank — Cash is always slot 1
// even in a period where GCash overtakes it. Slots 1–3 pass the palette
// validator all-pairs in both themes; light-mode slot 3 sits under 3:1
// contrast, which is why every segment's value is also printed as text below.
const METHODS: Record<PaymentMethod, { label: string; color: string }> = {
  cash: { label: "Cash", color: "var(--chart-1)" },
  gcash: { label: "GCash", color: "var(--chart-2)" },
  card: { label: "Card", color: "var(--chart-3)" },
  other: { label: "Other", color: "var(--chart-4)" },
};

const formatPercent = (value: number) => `${Math.round(value)}%`;

/** Part-to-whole across payment methods: one stacked bar, with every value
 * written out. The bar grows in from the left; pointing at a segment or its
 * row highlights both. */
export function PaymentMixCard({ data, className }: { data: PaymentMix[]; className?: string }) {
  const total = data.reduce((sum, m) => sum + m.revenue, 0);
  const percent = (revenue: number) => (total ? (revenue / total) * 100 : 0);
  const [hovered, setHovered] = useState<PaymentMethod | null>(null);
  const opacity = (method: PaymentMethod) => (hovered === null || hovered === method ? 1 : 0.35);
  const hover = (method: PaymentMethod) => ({
    onMouseEnter: () => setHovered(method),
    onMouseLeave: () => setHovered(null),
  });

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Payment methods</CardTitle>
        <CardDescription>Share of sales by how customers paid.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {/* 2px surface gap between segments instead of borders. Segments resize
            with a layout animation (transforms), not by animating width. */}
        <motion.div
          className="flex h-3 w-full gap-0.5"
          role="img"
          aria-label="Share of sales by payment method"
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.7, ease: EASE, delay: 0.15 }}
          style={{ originX: 0 }}
        >
          {data.map((m) => (
            <Tooltip key={m.method}>
              <TooltipTrigger
                render={
                  <motion.div
                    layout
                    transition={{ layout: SPRING }}
                    animate={{ opacity: opacity(m.method) }}
                    className="h-full rounded-[4px] first:rounded-l-full last:rounded-r-full"
                    style={{ width: `${percent(m.revenue)}%`, backgroundColor: METHODS[m.method].color }}
                    {...hover(m.method)}
                  />
                }
              />
              <TooltipContent>
                {METHODS[m.method].label}: {formatPeso(m.revenue)} ({Math.round(percent(m.revenue))}%)
              </TooltipContent>
            </Tooltip>
          ))}
        </motion.div>

        <ul className="flex flex-col gap-1">
          {data.map((m) => (
            <motion.li
              key={m.method}
              animate={{ opacity: opacity(m.method) }}
              className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-1 text-sm transition-colors hover:bg-muted/60"
              {...hover(m.method)}
            >
              <span className="size-2.5 shrink-0 rounded-[2px]" style={{ backgroundColor: METHODS[m.method].color }} />
              <span className="flex-1 font-medium">{METHODS[m.method].label}</span>
              <AnimatedNumber value={percent(m.revenue)} format={formatPercent} className="text-muted-foreground" />
              <AnimatedNumber value={m.revenue} format={formatPeso} className="w-24 text-right" />
            </motion.li>
          ))}
        </ul>

        <p className="text-xs text-muted-foreground">
          <AnimatedNumber value={data.reduce((sum, m) => sum + m.transactions, 0)} format={formatCount} /> transactions
          in this period.
        </p>
      </CardContent>
    </Card>
  );
}
