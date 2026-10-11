"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { formatHour, formatPeso, formatPesoCompact } from "../lib/format";
import type { HourlySales } from "../types";
import { ChartCard, TooltipValue } from "./chart-card";

const config = { revenue: { label: "Average sales", color: "var(--chart-1)" } } satisfies ChartConfig;

const hourRange = (hour: number) => `${formatHour(hour)}–${formatHour(hour + 1)}`;

/** When the register is busiest — for planning who's on shift. */
export function HourlySalesChart({ data, className }: { data: HourlySales[]; className?: string }) {
  const peak = data.reduce((top, hour) => (hour.revenue > top.revenue ? hour : top), data[0]);

  return (
    <ChartCard
      title="Busiest hours"
      description={peak ? `Average sales per hour. Peak: ${hourRange(peak.hour)}.` : "Average sales per hour."}
      className={className}
      table={{
        columns: [{ header: "Hour" }, { header: "Average sales", numeric: true }],
        rows: data.map((hour) => ({ key: String(hour.hour), cells: [hourRange(hour.hour), formatPeso(hour.revenue)] })),
      }}
    >
      <ChartContainer config={config} className="aspect-auto h-64 w-full">
        <BarChart data={data} margin={{ left: 0, right: 8, top: 8 }} barCategoryGap="30%">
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
            cursor={{ fillOpacity: 0.5 }}
            content={
              <ChartTooltipContent
                hideIndicator
                labelFormatter={(_, payload) => hourRange(Number(payload?.[0]?.payload?.hour))}
                formatter={(value) => <TooltipValue label="Average sales" value={formatPeso(Number(value))} />}
              />
            }
          />
          <Bar
            dataKey="revenue"
            fill="var(--color-revenue)"
            radius={[4, 4, 0, 0]}
            maxBarSize={28}
            isAnimationActive={false}
          />
        </BarChart>
      </ChartContainer>
    </ChartCard>
  );
}
