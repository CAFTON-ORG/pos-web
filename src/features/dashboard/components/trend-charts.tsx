"use client";

import { Area, Bar, BarChart, CartesianGrid, Cell, ComposedChart, Line, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { ChartCard, TooltipValue } from "@/features/analytics/components/chart-card";
import { useChartHover } from "@/features/analytics/hooks/use-chart-hover";
import { formatCount, formatPeso, formatPesoCompact } from "@/features/analytics/lib/format";
import { bucketLabel, previousLabel } from "../lib/period";
import type { Overview } from "../types";

const salesConfig = {
  value: { label: "Sales", color: "var(--chart-1)" },
  previous: { label: "Before", color: "var(--chart-1)" },
} satisfies ChartConfig;

const purchasesConfig = { value: { label: "Purchases", color: "var(--chart-2)" } } satisfies ChartConfig;

/** "best day: Nov 4, ₱12,300" — the one fact a screen reader summary and the card description share. */
function bestOf(points: { period: string; value: number }[], groupBy: Overview["window"]["groupBy"]) {
  const best = points.reduce((top, p) => (p.value > top.value ? p : top), points[0]);
  if (!best || best.value <= 0) return null;
  return `${groupBy === "week" ? "best week" : "best day"}: ${bucketLabel(best.period, groupBy, true)}, ${formatPeso(best.value)}`;
}

/** A chart with nothing to plot yet: its title, and why in the middle of the card, at the height of the cards beside it. */
function NothingYet({ title, message, className }: { title: string; message: string; className?: string }) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex min-h-24 flex-1 items-center justify-center">
        <p className="max-w-sm text-center text-sm text-balance text-muted-foreground">{message}</p>
      </CardContent>
    </Card>
  );
}

/**
 * Sales Performance: net sales per day (or week, past two months) across the
 * dashboard's period, with the period before as a faint dashed line at the
 * same positions, so "ahead or behind" reads at a glance.
 */
export function SalesPerformanceChart({ overview, className }: { overview: Overview; className?: string }) {
  const { window: w, salesTrend } = overview;
  const { animation } = useChartHover();
  const unit = w.groupBy === "week" ? "Weekly" : "Daily";
  const best = bestOf(salesTrend, w.groupBy);
  const total = formatPeso(overview.totalSales.value);
  const before = formatPeso(overview.totalSales.previous);
  const summary = `${unit} net sales, ${total} in all against ${before} in the ${previousLabel(w)}${best ? `; ${best}` : ""}.`;
  const hasPrevious = salesTrend.some((p) => p.previous !== null);

  // Nothing now or before: no line worth drawing.
  if (salesTrend.every((p) => p.value === 0 && !p.previous)) {
    return (
      <NothingYet
        title="Sales performance"
        message="No sales in this period or the one before. The chart fills in as sales are rung up."
        className={className}
      />
    );
  }

  return (
    <ChartCard
      title="Sales performance"
      description={
        best
          ? `${unit} sales; ${best}. The dashed line is the ${previousLabel(w)}.`
          : `${unit} sales. No sales in this period yet.`
      }
      className={className}
      table={{
        columns: [
          { header: w.groupBy === "week" ? "Week" : "Date" },
          { header: "Sales", numeric: true },
          { header: "Transactions", numeric: true },
          { header: "Before", numeric: true },
        ],
        rows: [...salesTrend].reverse().map((p) => ({
          key: p.period,
          cells: [
            bucketLabel(p.period, w.groupBy, true),
            formatPeso(p.value),
            formatCount(p.transactions),
            p.previous === null ? "—" : formatPeso(p.previous),
          ],
        })),
      }}
    >
      <ChartContainer config={salesConfig} className="aspect-auto h-72 w-full" role="img" aria-label={summary}>
        <ComposedChart data={salesTrend} margin={{ left: 0, right: 8, top: 8 }}>
          <defs>
            <linearGradient id="fill-overview-sales" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--color-value)" stopOpacity={0.3} />
              <stop offset="95%" stopColor="var(--color-value)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="period"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            minTickGap={24}
            tickFormatter={(v) => bucketLabel(String(v), w.groupBy)}
          />
          <YAxis tickLine={false} axisLine={false} width={56} tickFormatter={formatPesoCompact} />
          <ChartTooltip
            cursor={{ stroke: "var(--color-value)", strokeOpacity: 0.35, strokeDasharray: "4 4" }}
            content={
              <ChartTooltipContent
                indicator="line"
                labelFormatter={(_, payload) =>
                  bucketLabel(String(payload?.[0]?.payload?.period ?? ""), w.groupBy, true)
                }
                formatter={(value, name) => (
                  <TooltipValue
                    label={name === "previous" ? `Same point, ${previousLabel(w)}` : "Sales"}
                    value={formatPeso(Number(value))}
                  />
                )}
              />
            }
          />
          {hasPrevious && (
            <Line
              dataKey="previous"
              type="monotone"
              stroke="var(--color-previous)"
              strokeOpacity={0.4}
              strokeWidth={1.5}
              strokeDasharray="4 4"
              dot={false}
              activeDot={false}
              {...animation}
            />
          )}
          <Area
            dataKey="value"
            type="monotone"
            fill="url(#fill-overview-sales)"
            stroke="var(--color-value)"
            strokeWidth={2}
            activeDot={{ r: 5, strokeWidth: 2, className: "stroke-card" }}
            {...animation}
          />
        </ComposedChart>
      </ChartContainer>
    </ChartCard>
  );
}

/** Purchasing Trends: the value of goods accepted per day (or week) of the period. Only with PURCHASING_VIEW and COST_VIEW. */
export function PurchasingTrendChart({ overview, className }: { overview: Overview; className?: string }) {
  const { window: w } = overview;
  const data = overview.purchasesTrend ?? [];
  const { opacityAt, chartProps, animation } = useChartHover();
  const unit = w.groupBy === "week" ? "Weekly" : "Daily";
  const best = bestOf(data, w.groupBy);
  const total = formatPeso(overview.totalPurchases?.value ?? 0);
  const summary = `${unit} value of goods received, ${total} in all${best ? `; ${best}` : ""}.`;

  if (data.every((p) => p.value === 0)) {
    return (
      <NothingYet title="Purchasing trends" message="No deliveries received in this period." className={className} />
    );
  }

  return (
    <ChartCard
      title="Purchasing trends"
      description={
        best ? `${unit} goods received; ${best.replace(/^best/, "biggest")}.` : "No deliveries received in this period."
      }
      className={className}
      table={{
        columns: [
          { header: w.groupBy === "week" ? "Week" : "Date" },
          { header: "Received", numeric: true },
          { header: "Deliveries", numeric: true },
        ],
        rows: [...data].reverse().map((p) => ({
          key: p.period,
          cells: [bucketLabel(p.period, w.groupBy, true), formatPeso(p.value), formatCount(p.receipts)],
        })),
      }}
    >
      <ChartContainer config={purchasesConfig} className="aspect-auto h-72 w-full" role="img" aria-label={summary}>
        <BarChart data={data} margin={{ left: 0, right: 8, top: 8 }} {...chartProps}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="period"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            minTickGap={24}
            tickFormatter={(v) => bucketLabel(String(v), w.groupBy)}
          />
          <YAxis tickLine={false} axisLine={false} width={56} tickFormatter={formatPesoCompact} />
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                labelFormatter={(_, payload) =>
                  bucketLabel(String(payload?.[0]?.payload?.period ?? ""), w.groupBy, true)
                }
                formatter={(value) => <TooltipValue label="Received" value={formatPeso(Number(value))} />}
              />
            }
          />
          <Bar dataKey="value" fill="var(--color-value)" radius={[4, 4, 0, 0]} {...animation}>
            {data.map((p, i) => (
              <Cell key={p.period} fillOpacity={opacityAt(i)} />
            ))}
          </Bar>
        </BarChart>
      </ChartContainer>
    </ChartCard>
  );
}
