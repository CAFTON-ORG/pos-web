import type { ComponentType } from "react";
import { ArrowDownRight, ArrowUpRight, Minus, Package, PiggyBank, Receipt, ShoppingBasket, Wallet } from "lucide-react";
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { formatCount, formatPeso, formatPesoCents, percentChange } from "../lib/format";
import type { Metric, SalesSummary } from "../types";

/** The headline numbers, plus gross profit for anyone who can see costs. Each is
 * a stat tile, not a chart — the number is the point. */
export function KpiCards({ summary, periodLabel }: { summary: SalesSummary; periodLabel: string }) {
  const missingCosts = summary.itemsWithoutCost ?? 0;

  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-4 sm:grid-cols-2 [&>*]:min-w-0",
        summary.grossProfit ? "xl:grid-cols-5" : "xl:grid-cols-4",
      )}
    >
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
      {summary.grossProfit && (
        <KpiCard
          label="Gross profit"
          icon={PiggyBank}
          metric={summary.grossProfit}
          format={formatPeso}
          periodLabel={periodLabel}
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
  periodLabel,
  note,
}: {
  label: string;
  icon: ComponentType<{ className?: string }>;
  metric: Metric;
  format: (value: number) => string;
  periodLabel: string;
  note?: string;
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
      <CardFooter className="flex-col items-start gap-1 text-xs text-muted-foreground">
        <div className="flex gap-1">
          <Delta change={change} />
          <span>vs previous {periodLabel}</span>
        </div>
        {note && <span>{note}</span>}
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
