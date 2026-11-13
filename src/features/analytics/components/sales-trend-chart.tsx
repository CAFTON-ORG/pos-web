"use client";

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { useChartHover } from "../hooks/use-chart-hover";
import { formatCount, formatLongDate, formatPeso, formatPesoCompact, formatShortDate } from "../lib/format";
import type { DailySales } from "../types";
import { ChartCard, TooltipValue } from "./chart-card";

// One series, so slot 1 and no legend — the card title names it.
const config = { revenue: { label: "Sales", color: "var(--chart-1)" } } satisfies ChartConfig;

/** Daily by default; Sales Reports also passes weeks or months (each dated by its first day) with its own wording. */
export function SalesTrendChart({
  data,
  className,
  title = "Sales over time",
  description,
}: {
  data: DailySales[];
  className?: string;
  title?: string;
  description?: string;
}) {
  const best = data.reduce((top, day) => (day.revenue > top.revenue ? day : top), data[0]);
  const { animation } = useChartHover();

  return (
    <ChartCard
      title={title}
      description={
        description ??
        (best && best.revenue > 0
          ? `Daily sales. Best day: ${formatLongDate(best.date)}, ${formatPeso(best.revenue)}.`
          : "Daily sales. No sales in this period yet.")
      }
      className={className}
      table={{
        columns: [{ header: "Date" }, { header: "Sales", numeric: true }, { header: "Transactions", numeric: true }],
        rows: [...data].reverse().map((day) => ({
          key: day.date,
          cells: [formatLongDate(day.date), formatPeso(day.revenue), formatCount(day.transactions)],
        })),
      }}
    >
      <ChartContainer config={config} className="aspect-auto h-72 w-full">
        <AreaChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
          <defs>
            <linearGradient id="fill-revenue" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--color-revenue)" stopOpacity={0.3} />
              <stop offset="95%" stopColor="var(--color-revenue)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="date"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            minTickGap={24}
            tickFormatter={formatShortDate}
          />
          <YAxis tickLine={false} axisLine={false} width={56} tickFormatter={formatPesoCompact} />
          {/* A dashed guide follows the pointer to the day under it. */}
          <ChartTooltip
            cursor={{ stroke: "var(--color-revenue)", strokeOpacity: 0.35, strokeDasharray: "4 4" }}
            content={
              <ChartTooltipContent
                indicator="line"
                labelFormatter={(_, payload) => formatLongDate(String(payload?.[0]?.payload?.date ?? ""))}
                formatter={(value) => <TooltipValue label="Sales" value={formatPeso(Number(value))} />}
              />
            }
          />
          {/* Draws in left to right; on a range switch it morphs to the new line. */}
          <Area
            dataKey="revenue"
            type="monotone"
            fill="url(#fill-revenue)"
            stroke="var(--color-revenue)"
            strokeWidth={2}
            activeDot={{ r: 5, strokeWidth: 2, className: "stroke-card" }}
            {...animation}
          />
        </AreaChart>
      </ChartContainer>
    </ChartCard>
  );
}
