import type { ComponentType } from "react";
import { ArrowDownRight, ArrowUpRight, Minus, Package, Receipt, ShoppingBasket, Wallet } from "lucide-react";
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { formatCount, formatPeso, formatPesoCents, percentChange } from "../lib/format";
import type { Metric, SalesSummary } from "../types";

/** The four headline numbers. Each is a stat tile, not a chart — the number is the point. */
export function KpiCards({ summary, periodLabel }: { summary: SalesSummary; periodLabel: string }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 [&>*]:min-w-0">
      <KpiCard label="Sales" icon={Wallet} metric={summary.revenue} format={formatPeso} periodLabel={periodLabel} />
      <KpiCard
        label="Transactions"
        icon={Receipt}
        metric={summary.transactions}
        format={formatCount}
        periodLabel={periodLabel}
      />
      <KpiCard
        label="Average sale"
        icon={ShoppingBasket}
        metric={summary.averageSale}
        format={formatPesoCents}
        periodLabel={periodLabel}
      />
      <KpiCard
        label="Items sold"
        icon={Package}
        metric={summary.itemsSold}
        format={formatCount}
        periodLabel={periodLabel}
      />
    </div>
  );
}

function KpiCard({
  label,
  icon: Icon,
  metric,
  format,
  periodLabel,
}: {
  label: string;
  icon: ComponentType<{ className?: string }>;
  metric: Metric;
  format: (value: number) => string;
  periodLabel: string;
}) {
  const change = percentChange(metric.value, metric.previous);

  return (
    <Card size="sm">
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        {/* Proportional figures on a standalone number; tabular-nums is for columns. */}
        <CardTitle className="text-2xl font-semibold">{format(metric.value)}</CardTitle>
        <CardAction>
          <Icon className="size-4 text-muted-foreground" />
        </CardAction>
      </CardHeader>
      <CardFooter className="gap-1 text-xs text-muted-foreground">
        <Delta change={change} />
        <span>vs previous {periodLabel}</span>
      </CardFooter>
    </Card>
  );
}

/** Direction is carried by the arrow and the sign, so color is never the only cue. */
function Delta({ change }: { change: number | null }) {
  if (change === null) return <span>No earlier data</span>;

  const rounded = Math.round(change * 10) / 10;
  const Icon = rounded > 0 ? ArrowUpRight : rounded < 0 ? ArrowDownRight : Minus;

  return (
    <span
      className={cn(
        "flex items-center gap-0.5 font-medium",
        rounded > 0 && "text-[#006300] dark:text-[#0ca30c]",
        rounded < 0 && "text-destructive",
      )}
    >
      <Icon className="size-3.5" />
      {rounded > 0 ? "+" : ""}
      {rounded.toFixed(1)}%
    </span>
  );
}
