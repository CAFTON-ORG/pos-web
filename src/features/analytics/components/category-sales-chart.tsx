"use client";

import { Bar, BarChart, CartesianGrid, Cell, LabelList, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { useChartHover } from "../hooks/use-chart-hover";
import { formatPeso, formatPesoCompact } from "../lib/format";
import type { CategorySales } from "../types";
import { ChartCard, TooltipValue } from "./chart-card";

// Categories have no natural order, so every bar is the same color (slot 1) —
// bar length already shows size; a darker-where-bigger ramp would double-encode it.
const config = { revenue: { label: "Sales", color: "var(--chart-1)" } } satisfies ChartConfig;

export function CategorySalesChart({ data, className }: { data: CategorySales[]; className?: string }) {
  const total = data.reduce((sum, c) => sum + c.revenue, 0);
  const share = (revenue: number) => (total ? `${Math.round((revenue / total) * 100)}%` : "—");
  const { opacityAt, chartProps, animation } = useChartHover();

  return (
    <ChartCard
      title="Sales by category"
      description="Largest first."
      className={className}
      table={{
        columns: [{ header: "Category" }, { header: "Sales", numeric: true }, { header: "Share", numeric: true }],
        rows: data.map((c) => ({ key: c.category, cells: [c.category, formatPeso(c.revenue), share(c.revenue)] })),
      }}
    >
      <ChartContainer
        config={config}
        className="aspect-auto w-full"
        style={{ height: Math.max(180, data.length * 44 + 24) }}
      >
        <BarChart
          data={data}
          layout="vertical"
          margin={{ left: 0, right: 56, top: 4 }}
          barCategoryGap="30%"
          {...chartProps}
        >
          <CartesianGrid horizontal={false} />
          <XAxis type="number" hide />
          <YAxis type="category" dataKey="category" tickLine={false} axisLine={false} width={92} />
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                hideIndicator
                formatter={(value) => (
                  <TooltipValue label={`Sales · ${share(Number(value))}`} value={formatPeso(Number(value))} />
                )}
              />
            }
          />
          {/* Bars grow out from the axis; hovering one dims the others. */}
          <Bar dataKey="revenue" fill="var(--color-revenue)" radius={[0, 4, 4, 0]} maxBarSize={20} {...animation}>
            {data.map((c, i) => (
              <Cell key={c.category} fillOpacity={opacityAt(i)} className="transition-[fill-opacity] duration-200" />
            ))}
            {/* Direct labels at the bar ends, in muted ink — not the series color. */}
            <LabelList
              dataKey="revenue"
              position="right"
              offset={8}
              className="fill-muted-foreground"
              fontSize={12}
              formatter={(value) => formatPesoCompact(Number(value))}
            />
          </Bar>
        </BarChart>
      </ChartContainer>
    </ChartCard>
  );
}
