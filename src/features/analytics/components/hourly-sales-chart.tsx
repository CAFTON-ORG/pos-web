"use client";

import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { useChartHover } from "../hooks/use-chart-hover";
import { formatHour, formatPeso, formatPesoCompact } from "../lib/format";
import type { HourlySales } from "../types";
import { ChartCard, TooltipValue } from "./chart-card";

const hourRange = (hour: number) => `${formatHour(hour)}–${formatHour(hour + 1)}`;

/** When the register is busiest — for planning who's on shift. For a single
 * day (`today`) the averages are just that day's sales, so it says so. */
export function HourlySalesChart({
  data,
  today = false,
  className,
}: {
  data: HourlySales[];
  today?: boolean;
  className?: string;
}) {
  const peak = data.reduce((top, hour) => (hour.revenue > top.revenue ? hour : top), data[0]);
  const { opacityAt, chartProps, animation } = useChartHover();
  const valueLabel = today ? "Sales" : "Average sales";
  const config = { revenue: { label: valueLabel, color: "var(--chart-1)" } } satisfies ChartConfig;

  return (
    <ChartCard
      title={today ? "Sales by hour" : "Busiest hours"}
      description={
        today
          ? peak
            ? `Today, hour by hour. Busiest so far: ${hourRange(peak.hour)}.`
            : "Today, hour by hour."
          : peak
            ? `Average sales per hour. Peak: ${hourRange(peak.hour)}.`
            : "Average sales per hour."
      }
      className={className}
      table={{
        columns: [{ header: "Hour" }, { header: valueLabel, numeric: true }],
        rows: data.map((hour) => ({ key: String(hour.hour), cells: [hourRange(hour.hour), formatPeso(hour.revenue)] })),
      }}
    >
      <ChartContainer config={config} className="aspect-auto h-64 w-full">
        <BarChart data={data} margin={{ left: 0, right: 8, top: 8 }} barCategoryGap="30%" {...chartProps}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="hour"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            minTickGap={8}
            tickFormatter={(hour: number) => formatHour(hour).replace(" ", "")}
          />
          <YAxis tickLine={false} axisLine={false} width={56} tickFormatter={formatPesoCompact} />
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                hideIndicator
                labelFormatter={(_, payload) => hourRange(Number(payload?.[0]?.payload?.hour))}
                formatter={(value) => <TooltipValue label={valueLabel} value={formatPeso(Number(value))} />}
              />
            }
          />
          {/* Bars grow from the baseline; hovering one dims the others. */}
          <Bar dataKey="revenue" fill="var(--color-revenue)" radius={[4, 4, 0, 0]} maxBarSize={28} {...animation}>
            {data.map((hour, i) => (
              <Cell
                key={hour.hour}
                fillOpacity={opacityAt(i)}
                className="transition-[fill-opacity] duration-200"
              />
            ))}
          </Bar>
        </BarChart>
      </ChartContainer>
    </ChartCard>
  );
}
