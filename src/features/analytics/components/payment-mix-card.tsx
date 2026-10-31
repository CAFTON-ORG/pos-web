"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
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

/** Part-to-whole across payment methods: one stacked bar, with every value written out. */
export function PaymentMixCard({ data, className }: { data: PaymentMix[]; className?: string }) {
  const total = data.reduce((sum, m) => sum + m.revenue, 0);
  const percent = (revenue: number) => (total ? (revenue / total) * 100 : 0);

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Payment methods</CardTitle>
        <CardDescription>Share of sales by how customers paid.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {/* 2px surface gap between segments instead of borders. */}
        <div className="flex h-3 w-full gap-0.5" role="img" aria-label="Share of sales by payment method">
          {data.map((m) => (
            <Tooltip key={m.method}>
              <TooltipTrigger
                render={
                  <div
                    className="h-full rounded-[4px] first:rounded-l-full last:rounded-r-full"
                    style={{ width: `${percent(m.revenue)}%`, backgroundColor: METHODS[m.method].color }}
                  />
                }
              />
              <TooltipContent>
                {METHODS[m.method].label}: {formatPeso(m.revenue)} ({Math.round(percent(m.revenue))}%)
              </TooltipContent>
            </Tooltip>
          ))}
        </div>

        <ul className="flex flex-col gap-3">
          {data.map((m) => (
            <li key={m.method} className="flex items-center gap-3 text-sm">
              <span className="size-2.5 shrink-0 rounded-[2px]" style={{ backgroundColor: METHODS[m.method].color }} />
              <span className="flex-1 font-medium">{METHODS[m.method].label}</span>
              <span className="text-muted-foreground tabular-nums">{Math.round(percent(m.revenue))}%</span>
              <span className="w-24 text-right tabular-nums">{formatPeso(m.revenue)}</span>
            </li>
          ))}
        </ul>

        <p className="text-xs text-muted-foreground">
          {formatCount(data.reduce((sum, m) => sum + m.transactions, 0))} transactions in this period.
        </p>
      </CardContent>
    </Card>
  );
}
