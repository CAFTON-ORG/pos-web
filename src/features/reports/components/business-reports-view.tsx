"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { keepPreviousData, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from "recharts";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  Boxes,
  ChartLine,
  Scale,
  ShoppingCart,
  Truck,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { motion } from "motion/react";
import { DURATION, EASE, SPRING } from "@/lib/motion";
import { PageHeader } from "@/components/shared/page-header";
import { formatPesoCompact } from "@/features/analytics/lib/format";
import { useMe } from "@/features/auth/hooks/use-me";
import { useRequirePermission } from "@/features/auth/hooks/use-require-permission";
import { useSession } from "@/features/auth/hooks/use-session";
import { useMyLocations } from "@/features/locations/hooks/use-locations";
import { ALL_CATEGORIES, CategoryFilter } from "@/features/products/components/catalog-toolbar";
import { useCategories } from "@/features/products/hooks/use-products";
import { formatCentavos } from "@/features/products/lib/format";
import { ALL, Choice } from "@/features/purchasing/components/purchasing-ui";
import { PAYMENT_METHOD_LABELS } from "@/features/purchasing/types";
import { PAYMENT_LABELS } from "@/features/register/types";
import { isDateKey } from "@/features/sales/lib/filters";
import {
  LONG_REPORT_PERIODS,
  ReportDateRange,
  reportPeriodPhrase,
  reportWindow,
  type ReportPeriod,
  type ReportRange,
} from "@/features/sales/components/report-date-range";
import { ROUTES } from "@/constants/routes";
import { pick, useUrlState } from "@/hooks/use-url-state";
import { cn } from "@/lib/utils";
import { monthLabel, table } from "../lib/report-export";
import {
  businessReportsService,
  type BusinessGroupBy,
  type BusinessReportParams,
} from "../services/business-reports.service";
import { ExportFilters } from "./export-menu";
import { ReportCard } from "./report-card";
import { ReportTable } from "./report-table";

type ReportId = "sales" | "purchasing" | "inventory" | "pnl" | "revenue" | "cash";
const REPORTS: {
  id: ReportId;
  label: string;
  description: string;
  icon: LucideIcon;
  pay?: boolean;
  category: boolean;
}[] = [
  {
    id: "sales",
    label: "Sales Performance",
    description: "Against the period before",
    icon: ChartLine,
    category: true,
  },
  {
    id: "purchasing",
    label: "Purchasing Analysis",
    description: "Buying, suppliers, payables",
    icon: Truck,
    category: true,
  },
  {
    id: "inventory",
    label: "Inventory Valuation",
    description: "Stock value and turnover",
    icon: Boxes,
    category: true,
  },
  { id: "pnl", label: "Profit and Loss", description: "Down to gross profit", icon: Scale, category: true },
  { id: "revenue", label: "Revenue vs. Expenses", description: "Month by month", icon: ShoppingCart, category: true },
  {
    id: "cash",
    label: "Cash Flow Summary",
    description: "Money in and out",
    icon: Banknote,
    pay: true,
    category: false,
  },
];
const DEFAULT_PERIOD: ReportPeriod = "month";

const money = (v: number | undefined | null) => formatCentavos(v ?? 0);
const pct = (v: number | null | undefined) => (v === null || v === undefined ? "—" : `${v.toFixed(1)}%`);
const pesos = (centavos: number) => centavos / 100;

/** Days for a short window, weeks up to about four months, then months. */
function groupFor(span: { from: string; to: string }): BusinessGroupBy {
  const days = (new Date(span.to).getTime() - new Date(span.from).getTime()) / 86_400_000;
  return days <= 31 ? "day" : days <= 120 ? "week" : "month";
}

/** "Nov 13", "Nov 2 – 8", "Nov 2026": how a period's first day reads for its grouping. */
function periodLabel(start: string, unit: BusinessGroupBy) {
  const d = new Date(`${start}T00:00:00`);
  const short = (x: Date) => x.toLocaleDateString("en-PH", { month: "short", day: "numeric" });
  if (unit === "month") return monthLabel(start);
  if (unit === "week") {
    const end = new Date(d);
    end.setDate(end.getDate() + 6);
    return `${short(d)} – ${short(end)}`;
  }
  return short(d);
}

function useBusinessReport<T>(
  name: string,
  params: BusinessReportParams,
  fetch: (token: string, params: BusinessReportParams) => Promise<T>,
): UseQueryResult<T, Error> {
  const { data: session } = useSession();
  return useQuery<T>({
    queryKey: ["business-reports", name, params],
    queryFn: () => fetch(session!.accessToken, params),
    enabled: !!session,
    placeholderData: keepPreviousData,
    retry: false,
  });
}

/**
 * Analytics & System → Business Reports (REPORTS_VIEW + COST_VIEW): the
 * owner's big-picture numbers across Sales, Purchasing and Inventory. Each
 * report only adds up what the module reports work out (pos-api checks they
 * match) and links down to them for the detail. Profit stops at gross profit:
 * the app records no operating expenses. The report, period and filters live
 * in the URL; every report exports to Excel, PDF or print.
 */
export function BusinessReportsView() {
  const { allowed } = useRequirePermission("REPORTS_VIEW", "COST_VIEW");
  const { data: me } = useMe();
  const canPay = !!me?.permissions.includes("SUPPLIER_PAYMENTS");
  const { data: locations = [] } = useMyLocations();
  const { data: categories = [] } = useCategories();
  const { get, update } = useUrlState();

  const reports = REPORTS.filter((r) => !r.pay || canPay);
  const report = pick(
    get("report"),
    reports.map((r) => r.id),
    "sales",
  );
  const current = reports.find((r) => r.id === report)!;
  const range: ReportRange = {
    period: pick(get("range"), [...LONG_REPORT_PERIODS.map((p) => p.value), "custom"] as const, DEFAULT_PERIOD),
    from: isDateKey(get("from")) ? get("from") : null,
    to: isDateKey(get("to")) ? get("to") : null,
  };
  const locationId = locations.some((l) => l.id === get("location")) ? get("location")! : ALL;
  const categoryId = get("category") ?? ALL_CATEGORIES;
  if (!allowed) return null;

  const span = reportWindow(range);
  const params: BusinessReportParams | null = span && {
    ...span,
    groupBy: groupFor(span),
    locationId: locationId === ALL ? undefined : locationId,
    categoryId: current.category && categoryId !== ALL_CATEGORIES ? categoryId : undefined,
  };
  const phrase = reportPeriodPhrase(range);
  const filters = [
    { label: "Period", value: phrase[0].toUpperCase() + phrase.slice(1) },
    { label: "Location", value: locations.find((l) => l.id === locationId)?.name ?? "All locations" },
    ...(current.category
      ? [{ label: "Category", value: categories.find((c) => c.id === categoryId)?.name ?? "All categories" }]
      : []),
  ];
  // Module reports that share the date range get it too, so "See …" opens the same period.
  const sameDates = new URLSearchParams(
    Object.entries({ range: range.period === DEFAULT_PERIOD ? null : range.period, from: range.from, to: range.to })
      .filter((e): e is [string, string] => !!e[1] && ["today", "week", "month", "custom"].includes(range.period))
      .map(([k, v]) => [k, v]),
  ).toString();

  return (
    <ExportFilters filters={filters}>
      <div className="flex flex-col gap-4">
        <PageHeader
          title="Business Reports"
          description="The big picture across sales, purchasing and stock. Detail stays in each module's reports."
        />

        <div className="flex flex-wrap items-center gap-2">
          <ReportDateRange
            value={range}
            periods={LONG_REPORT_PERIODS}
            onChange={(next) =>
              update({ range: next.period === DEFAULT_PERIOD ? null : next.period, from: next.from, to: next.to })
            }
          />
          {locations.length > 1 && (
            <Choice
              label="Location"
              value={locationId}
              onChange={(v) => update({ location: v === ALL ? null : v })}
              items={[
                { value: ALL, label: "All locations" },
                ...locations.map((l) => ({ value: l.id, label: l.name })),
              ]}
            />
          )}
          {current.category && (
            <CategoryFilter
              value={categoryId}
              onChange={(v) => update({ category: v === ALL_CATEGORIES ? null : v })}
            />
          )}
        </div>

        <div className="grid gap-4 lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start">
          {/* Only the open report says what it covers; the rest are just their names (the
              description is their tooltip). The others slide to make room (transform only). */}
          <nav aria-label="Reports" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-1">
            {reports.map((r) => {
              const open = r.id === report;
              return (
                <motion.div key={r.id} layout="position" transition={SPRING} className="flex">
                  <Item
                    size="sm"
                    variant={open ? "muted" : "outline"}
                    aria-current={open ? "page" : undefined}
                    title={open ? undefined : r.description}
                    className={cn("w-full text-left", open && "border-ring")}
                    render={
                      <button
                        type="button"
                        onClick={() => update({ report: r.id === "sales" ? null : r.id }, { push: true })}
                      />
                    }
                  >
                    <ItemMedia variant="icon" className="hidden sm:flex">
                      <r.icon />
                    </ItemMedia>
                    <ItemContent>
                      <ItemTitle>{r.label}</ItemTitle>
                      {open && (
                        <motion.span
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: DURATION.base, ease: EASE }}
                          className="hidden sm:block"
                        >
                          <ItemDescription>{r.description}</ItemDescription>
                        </motion.span>
                      )}
                    </ItemContent>
                  </Item>
                </motion.div>
              );
            })}
          </nav>

          <div className="flex min-w-0 flex-col gap-4">
            {!params ? (
              <p className="text-sm text-muted-foreground">Pick the first and last day in the calendar.</p>
            ) : (
              <>
                {report === "sales" && (
                  <SalesPerformance params={params} link={`${ROUTES.salesReports}?report=periods&${sameDates}`} />
                )}
                {report === "purchasing" && <PurchasingAnalysis params={params} canPay={canPay} />}
                {report === "inventory" && <InventoryValuation params={params} />}
                {report === "pnl" && (
                  <ProfitAndLoss params={params} link={`${ROUTES.salesReports}?report=profit&${sameDates}`} />
                )}
                {report === "revenue" && <RevenueVsExpenses params={params} canPay={canPay} />}
                {report === "cash" && canPay && (
                  <CashFlow params={params} link={`${ROUTES.salesReports}?report=payments&${sameDates}`} />
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </ExportFilters>
  );
}

/** "See by supplier →": where a report's detail is, instead of repeating it here. */
function SeeMore({ links }: { links: { href: string; label: string }[] }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1">
      {links.map((l) => (
        <Button
          key={l.href}
          variant="link"
          size="sm"
          className="h-auto px-0"
          nativeButton={false}
          render={<Link href={l.href} />}
        >
          {l.label}
          <ArrowRight data-icon="inline-end" />
        </Button>
      ))}
    </div>
  );
}

function Kpis({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{children}</div>;
}

function Kpi({ label, value, detail }: { label: string; value: string; detail?: ReactNode }) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-xl tabular-nums">{value}</CardTitle>
        {detail && <p className="text-xs text-muted-foreground">{detail}</p>}
      </CardHeader>
    </Card>
  );
}

/** "↗ 12.5% vs the period before": the direction as an arrow and words, never color alone. */
function Change({ value }: { value: number | null }) {
  if (value === null) return <>Nothing to compare with before</>;
  const Icon = value >= 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className="inline-flex items-center gap-0.5">
      <Icon className="size-3.5" aria-hidden />
      {value >= 0 ? "Up" : "Down"} {Math.abs(value).toFixed(1)}% on the period before
    </span>
  );
}

const pesoAxis = { tickLine: false, axisLine: false, width: 60, tickFormatter: formatPesoCompact } as const;

// ─── Sales performance ──────────────────────────────────────────────────────

const salesConfig = { net: { label: "Net sales", color: "var(--chart-1)" } } satisfies ChartConfig;

function SalesPerformance({ params, link }: { params: BusinessReportParams; link: string }) {
  const q = useBusinessReport("sales-performance", params, businessReportsService.salesPerformance);
  return (
    <ReportCard
      title="Sales performance"
      description="Net sales, transactions and the average sale, against the period just before."
      query={q}
      summary={(d) => `${money(d.totals.net)} net from ${d.totals.transactions} sales`}
      empty={(d) => d.totals.transactions === 0 && d.totals.previousTransactions === 0}
      emptyText="No sales in this period or the one before."
      exportAs={(d) => ({
        title: "Sales performance",
        tables: [
          table({
            title: "Against the period before",
            rows: [
              { label: "This period", ...d.totals },
              {
                label: "Period before",
                net: d.totals.previousNet,
                transactions: d.totals.previousTransactions,
                averageSale: d.totals.previousAverageSale,
                unitsSold: d.comparison.find((c) => c.key === "unitsSold")?.previous ?? 0,
              },
            ],
            columns: [
              { header: "", value: (r) => r.label },
              { header: "Net sales", type: "money", value: (r) => r.net },
              { header: "Transactions", type: "number", value: (r) => r.transactions },
              { header: "Average sale", type: "money", value: (r) => r.averageSale },
              { header: "Items sold", type: "number", value: (r) => r.unitsSold },
            ],
          }),
          table({
            title: "Change",
            rows: d.comparison,
            columns: [
              { header: "", value: (r) => r.label },
              { header: "Change on the period before", type: "percent", value: (r) => r.change },
            ],
          }),
          table({
            title: "Trend",
            rows: d.rows,
            columns: [
              { header: "Period", value: (r) => periodLabel(r.period, d.totals.groupBy) },
              { header: "Sales", type: "number", value: (r) => r.transactions },
              { header: "Net sales", type: "money", value: (r) => r.net },
              { header: "Average sale", type: "money", value: (r) => r.averageSale },
            ],
            total: ["Total", d.totals.transactions, d.totals.net, d.totals.averageSale],
          }),
        ],
      })}
    >
      {(d) => {
        const unit = d.totals.groupBy;
        const data = d.rows.map((r) => ({ period: r.period, net: pesos(r.net) }));
        return (
          <div className="flex flex-col gap-4">
            <Kpis>
              {d.comparison.map((c) => (
                <Kpi
                  key={c.key}
                  label={c.label}
                  value={c.key === "net" || c.key === "averageSale" ? money(c.value) : c.value.toLocaleString("en-PH")}
                  detail={<Change value={c.change} />}
                />
              ))}
            </Kpis>
            <ChartContainer config={salesConfig} className="aspect-auto h-64 w-full">
              <BarChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="period"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  minTickGap={16}
                  tickFormatter={(v) => periodLabel(String(v), unit)}
                />
                <YAxis {...pesoAxis} />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      labelFormatter={(_, payload) => periodLabel(String(payload?.[0]?.payload?.period ?? ""), unit)}
                    />
                  }
                />
                <Bar dataKey="net" fill="var(--color-net)" radius={[4, 4, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ChartContainer>
            <ReportTable
              rowKey={(r) => r.period}
              table={table({
                rows: [...d.rows].reverse(),
                columns: [
                  { header: "Period", value: (r) => periodLabel(r.period, unit) },
                  { header: "Sales", type: "number", value: (r) => r.transactions },
                  { header: "Net sales", type: "money", value: (r) => r.net },
                  { header: "Average sale", type: "money", value: (r) => r.averageSale },
                ],
                total: ["Total", d.totals.transactions, d.totals.net, d.totals.averageSale],
              })}
            />
            <SeeMore links={[{ href: link, label: "See sales by period" }]} />
          </div>
        );
      }}
    </ReportCard>
  );
}

// ─── Purchasing analysis ────────────────────────────────────────────────────

const supplierConfig = { received: { label: "Received", color: "var(--chart-1)" } } satisfies ChartConfig;

function PurchasingAnalysis({ params, canPay }: { params: BusinessReportParams; canPay: boolean }) {
  const q = useBusinessReport("purchasing-analysis", params, businessReportsService.purchasingAnalysis);
  const columns = table<PurchasingRows[number]>({
    rows: [],
    columns: [
      { header: "Supplier", value: (r) => r.supplier },
      { header: "Orders", type: "number", value: (r) => r.orders },
      { header: "Deliveries", type: "number", value: (r) => r.receipts },
      { header: "Received", type: "money", value: (r) => r.received },
      { header: "Returned", type: "money", value: (r) => r.returned },
      { header: "Share", type: "percent", value: (r) => r.share },
    ],
  }).columns;
  return (
    <ReportCard
      title="Purchasing analysis"
      description="What was bought and sent back, how much came from the biggest suppliers, and what's owed."
      query={q}
      summary={(d) =>
        `${money(d.totals.netPurchases)} net purchases from ${d.totals.suppliers} suppliers · top supplier ${pct(d.totals.topSupplierShare)}`
      }
      empty={(d) => d.totals.suppliers === 0 && !d.payables?.owed}
      emptyText="No purchasing in this period."
      exportAs={(d) => ({
        title: "Purchasing analysis",
        tables: [
          table({
            title: "Totals",
            rows: [
              { label: "Ordered", amount: d.totals.ordered },
              { label: "Received (accepted)", amount: d.totals.received },
              { label: "Returned to suppliers", amount: -d.totals.returned },
              { label: "Net purchases", amount: d.totals.netPurchases },
              ...(d.totals.invoiced !== undefined ? [{ label: "Invoiced", amount: d.totals.invoiced }] : []),
              ...(d.totals.paid !== undefined ? [{ label: "Paid", amount: d.totals.paid }] : []),
              ...(d.payables
                ? [
                    { label: "Owed today", amount: d.payables.net },
                    { label: "Overdue today", amount: d.payables.overdue },
                  ]
                : []),
            ],
            columns: [
              { header: "", value: (r) => r.label },
              { header: "Amount", type: "money", value: (r) => r.amount },
            ],
          }),
          table({
            title: "Suppliers",
            rows: d.rows,
            columns,
            total: ["Total", null, null, d.totals.received, d.totals.returned, 100],
          }),
        ],
        notes: canPay ? undefined : ["Invoices, payments and what's owed need permission for supplier payments."],
      })}
    >
      {(d) => {
        const data = d.rows.map((r) => ({ supplier: r.supplier, received: pesos(r.received) }));
        return (
          <div className="flex flex-col gap-4">
            <Kpis>
              <Kpi label="Received" value={money(d.totals.received)} detail={`${money(d.totals.ordered)} ordered`} />
              <Kpi label="Returned" value={money(d.totals.returned)} detail={`${money(d.totals.netPurchases)} net`} />
              <Kpi
                label="Biggest supplier"
                value={pct(d.totals.topSupplierShare)}
                detail={`Top three: ${pct(d.totals.topThreeShare)} of goods`}
              />
              {d.payables ? (
                <Kpi
                  label="Owed today"
                  value={money(d.payables.net)}
                  detail={d.payables.overdue ? `${money(d.payables.overdue)} overdue` : "Nothing overdue"}
                />
              ) : (
                <Kpi label="Owed today" value="—" detail="Needs permission for supplier payments" />
              )}
            </Kpis>
            {d.rows.length > 0 && (
              <ChartContainer config={supplierConfig} className="aspect-auto h-56 w-full">
                <BarChart data={data} layout="vertical" margin={{ left: 0, right: 8, top: 4 }}>
                  <CartesianGrid horizontal={false} />
                  <XAxis type="number" tickLine={false} axisLine={false} tickFormatter={formatPesoCompact} />
                  <YAxis type="category" dataKey="supplier" tickLine={false} axisLine={false} width={110} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="received" fill="var(--color-received)" radius={[0, 4, 4, 0]} maxBarSize={22} />
                </BarChart>
              </ChartContainer>
            )}
            <ReportTable
              rowKey={(r) => r.supplierId ?? "others"}
              table={{ rows: d.rows, columns, total: ["Total", null, null, d.totals.received, d.totals.returned, 100] }}
            />
            {d.totals.invoiced !== undefined && (
              <p className="text-xs text-muted-foreground">
                {money(d.totals.invoiced)} invoiced and {money(d.totals.paid)} paid in the period.
              </p>
            )}
            <SeeMore
              links={[
                { href: `${ROUTES.purchaseReports}?report=suppliers`, label: "See by supplier" },
                ...(canPay ? [{ href: `${ROUTES.purchaseReports}?report=balances`, label: "See balances" }] : []),
              ]}
            />
          </div>
        );
      }}
    </ReportCard>
  );
}
type PurchasingRows = Awaited<ReturnType<typeof businessReportsService.purchasingAnalysis>>["rows"];

// ─── Inventory valuation ────────────────────────────────────────────────────

const stockConfig = {
  start: { label: "Start", color: "var(--chart-1)" },
  end: { label: "End", color: "var(--chart-2)" },
} satisfies ChartConfig;

function InventoryValuation({ params }: { params: BusinessReportParams }) {
  const q = useBusinessReport("inventory-valuation", params, businessReportsService.inventoryValuation);
  return (
    <ReportCard
      title="Inventory valuation"
      description="What stock was worth at the start and end of the period, and how fast it turned."
      query={q}
      summary={(d) =>
        `${money(d.totals.end)} at the end · ${d.totals.change >= 0 ? "up" : "down"} ${money(Math.abs(d.totals.change))}` +
        (d.totals.turnover !== null ? ` · turned ${d.totals.turnover}×` : "")
      }
      empty={(d) => d.rows.length === 0}
      emptyText="No stock with a cost to value."
      exportAs={(d) => ({
        title: "Inventory valuation",
        tables: [
          table({
            rows: d.rows,
            columns: [
              { header: "Category", value: (r) => r.category },
              { header: "Start", type: "money", value: (r) => r.start },
              { header: "End", type: "money", value: (r) => r.end },
              { header: "Change", type: "money", value: (r) => r.change },
              { header: "Change %", type: "percent", value: (r) => r.changePct },
            ],
            total: ["Total", d.totals.start, d.totals.end, d.totals.change, d.totals.changePct],
          }),
          table({
            title: "Turnover",
            rows: [d.totals],
            columns: [
              { header: "Cost of goods sold", type: "money", value: (r) => r.cogs },
              { header: "Average inventory", type: "money", value: (r) => r.averageInventory },
              { header: "Turnover (times)", type: "number", value: (r) => r.turnover },
              { header: "Days of inventory", type: "number", value: (r) => r.daysOfInventory },
            ],
          }),
        ],
        notes: [VALUATION_NOTE],
      })}
    >
      {(d) => {
        const data = d.rows.map((r) => ({ category: r.category, start: pesos(r.start), end: pesos(r.end) }));
        return (
          <div className="flex flex-col gap-4">
            <Kpis>
              <Kpi label="At the start" value={money(d.totals.start)} />
              <Kpi label="At the end" value={money(d.totals.end)} detail={<Change value={d.totals.changePct} />} />
              <Kpi
                label="Turnover"
                value={d.totals.turnover === null ? "—" : `${d.totals.turnover}×`}
                detail={`${money(d.totals.cogs)} cost of goods sold`}
              />
              <Kpi
                label="Days of inventory"
                value={d.totals.daysOfInventory === null ? "—" : `${d.totals.daysOfInventory} d`}
                detail="How long the average stock lasts"
              />
            </Kpis>
            <ChartContainer config={stockConfig} className="aspect-auto h-64 w-full">
              <BarChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="category" tickLine={false} axisLine={false} tickMargin={8} minTickGap={8} />
                <YAxis {...pesoAxis} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar dataKey="start" fill="var(--color-start)" radius={[4, 4, 0, 0]} maxBarSize={24} />
                <Bar dataKey="end" fill="var(--color-end)" radius={[4, 4, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ChartContainer>
            <ReportTable
              rowKey={(r) => r.categoryId ?? "none"}
              table={table({
                rows: d.rows,
                columns: [
                  { header: "Category", value: (r) => r.category },
                  { header: "Start", type: "money", value: (r) => r.start },
                  { header: "End", type: "money", value: (r) => r.end },
                  { header: "Change", type: "money", value: (r) => r.change },
                  { header: "Change %", type: "percent", value: (r) => r.changePct },
                ],
                total: ["Total", d.totals.start, d.totals.end, d.totals.change, d.totals.changePct],
              })}
            />
            <p className="text-xs text-muted-foreground">{VALUATION_NOTE}</p>
            <SeeMore
              links={[{ href: `${ROUTES.inventoryReports}?report=valuation`, label: "See stock valuation by item" }]}
            />
          </div>
        );
      }}
    </ReportCard>
  );
}
const VALUATION_NOTE =
  "Valued at today's costs, as Stock valuation counts it: items without a cost, and stock below zero, count as nothing.";

// ─── Profit and loss ────────────────────────────────────────────────────────

const pnlConfig = {
  net: { label: "Net sales", color: "var(--chart-1)" },
  cost: { label: "Cost", color: "var(--chart-2)" },
  profit: { label: "Gross profit", color: "var(--chart-3)" },
} satisfies ChartConfig;

function ProfitAndLoss({ params, link }: { params: BusinessReportParams; link: string }) {
  const q = useBusinessReport("profit-and-loss", params, businessReportsService.profitAndLoss);
  const note = (items: number, net: number) =>
    `${items} item${items === 1 ? "" : "s"} sold without a cost (${money(net)}) taken out before the cost of goods sold, so they don't count as pure profit.`;
  return (
    <ReportCard
      title="Profit and loss"
      description="Gross sales down to gross profit. Operating expenses (rent, payroll) aren't recorded in the app."
      query={q}
      summary={(d) => `${money(d.totals.grossProfit)} gross profit · ${pct(d.totals.margin)} margin`}
      empty={(d) => d.totals.grossSales === 0}
      emptyText="No sales in this period."
      exportAs={(d) => ({
        title: "Profit and loss",
        tables: [
          table({
            title: "Statement",
            rows: d.rows,
            columns: [
              { header: "", value: (r) => r.label },
              { header: "Amount", type: "money", value: (r) => r.amount },
            ],
          }),
          table({
            title: "By category",
            rows: d.byCategory,
            columns: [
              { header: "Category", value: (r) => r.category },
              { header: "Net sales", type: "money", value: (r) => r.net },
              { header: "Cost", type: "money", value: (r) => r.cost },
              { header: "Gross profit", type: "money", value: (r) => r.profit },
              { header: "Margin", type: "percent", value: (r) => r.margin },
            ],
          }),
        ],
        notes: d.totals.withoutCostItems ? [note(d.totals.withoutCostItems, d.totals.withoutCostNet)] : undefined,
      })}
    >
      {(d) => {
        const data = d.byCategory.map((c) => ({
          category: c.category,
          net: pesos(c.net),
          cost: pesos(c.cost),
          profit: pesos(c.profit),
        }));
        return (
          <div className="flex flex-col gap-4">
            <Kpis>
              <Kpi label="Net sales" value={money(d.totals.net)} />
              <Kpi label="Cost of goods sold" value={money(d.totals.cogs)} />
              <Kpi label="Gross profit" value={money(d.totals.grossProfit)} />
              <Kpi label="Gross margin" value={pct(d.totals.margin)} detail="On sales with a cost" />
            </Kpis>
            <div className="grid gap-4 xl:grid-cols-2">
              <ReportTable
                rowKey={(r) => r.key}
                emphasis={(r) => r.kind !== "line"}
                table={table({
                  rows: d.rows,
                  columns: [
                    { header: "Statement", value: (r) => r.label },
                    { header: "Amount", type: "money", value: (r) => r.amount },
                  ],
                })}
              />
              {data.length > 0 && (
                <ChartContainer config={pnlConfig} className="aspect-auto h-64 w-full">
                  <BarChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="category" tickLine={false} axisLine={false} tickMargin={8} minTickGap={8} />
                    <YAxis {...pesoAxis} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <ChartLegend content={<ChartLegendContent />} />
                    {(["net", "cost", "profit"] as const).map((key) => (
                      <Bar key={key} dataKey={key} fill={`var(--color-${key})`} radius={[4, 4, 0, 0]} maxBarSize={20} />
                    ))}
                  </BarChart>
                </ChartContainer>
              )}
            </div>
            {d.totals.withoutCostItems > 0 && (
              <p className="text-xs text-muted-foreground">
                {note(d.totals.withoutCostItems, d.totals.withoutCostNet)}
              </p>
            )}
            <SeeMore links={[{ href: link, label: "See gross profit by item" }]} />
          </div>
        );
      }}
    </ReportCard>
  );
}

// ─── Revenue vs. expenses ───────────────────────────────────────────────────

function RevenueVsExpenses({ params, canPay }: { params: BusinessReportParams; canPay: boolean }) {
  const q = useBusinessReport("revenue-vs-expenses", params, businessReportsService.revenueVsExpenses);
  const config: ChartConfig = {
    revenue: { label: "Net sales", color: "var(--chart-1)" },
    cogs: { label: "Cost of goods sold", color: "var(--chart-2)" },
    purchases: { label: "Purchases", color: "var(--chart-3)" },
    ...(canPay && { invoiced: { label: "Invoiced", color: "var(--chart-4)" } }),
  };
  const keys = Object.keys(config);
  const tableOf = (d: NonNullable<typeof q.data>) =>
    table({
      rows: d.rows,
      columns: [
        { header: "Month", type: "month", value: (r) => r.month },
        { header: "Net sales", type: "money", value: (r) => r.revenue },
        { header: "Cost of goods sold", type: "money", value: (r) => r.cogs },
        { header: "Gross profit", type: "money", value: (r) => r.grossProfit },
        { header: "Margin", type: "percent", value: (r) => r.margin },
        { header: "Purchases", type: "money", value: (r) => r.purchases },
        ...(canPay
          ? [{ header: "Invoiced", type: "money" as const, value: (r: (typeof d.rows)[number]) => r.invoiced }]
          : []),
      ],
      total: [
        "Total",
        d.totals.revenue,
        d.totals.cogs,
        d.totals.grossProfit,
        d.totals.margin,
        d.totals.purchases,
        ...(canPay ? [d.totals.invoiced] : []),
      ],
    });
  const note =
    "Purchases (deliveries accepted) and supplier invoices are shown beside the cost of goods sold, not added to it: they're the same goods, bought at a different time.";
  return (
    <ReportCard
      title="Revenue vs. expenses"
      description="Month by month: what sales brought in against what the goods cost and what was bought."
      query={q}
      summary={(d) =>
        `${money(d.totals.revenue)} net sales · ${money(d.totals.cogs)} cost of goods sold · ${money(d.totals.purchases)} purchases`
      }
      empty={(d) => d.rows.every((r) => r.revenue === 0 && r.purchases === 0 && !r.invoiced)}
      emptyText="No sales or purchasing in this period."
      exportAs={(d) => ({ title: "Revenue vs. expenses", tables: [tableOf(d)], notes: [note] })}
    >
      {(d) => {
        const data = d.rows.map((r) => ({
          month: r.month,
          revenue: pesos(r.revenue),
          cogs: pesos(r.cogs),
          purchases: pesos(r.purchases),
          invoiced: pesos(r.invoiced ?? 0),
        }));
        return (
          <div className="flex flex-col gap-4">
            <Kpis>
              <Kpi label="Net sales" value={money(d.totals.revenue)} />
              <Kpi label="Cost of goods sold" value={money(d.totals.cogs)} />
              <Kpi label="Gross profit" value={money(d.totals.grossProfit)} detail={`${pct(d.totals.margin)} margin`} />
              <Kpi
                label="Purchases"
                value={money(d.totals.purchases)}
                detail={d.totals.invoiced !== undefined ? `${money(d.totals.invoiced)} invoiced` : undefined}
              />
            </Kpis>
            <ChartContainer config={config} className="aspect-auto h-64 w-full">
              <BarChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} tickFormatter={monthLabel} />
                <YAxis {...pesoAxis} />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      labelFormatter={(_, payload) => monthLabel(String(payload?.[0]?.payload?.month ?? ""))}
                    />
                  }
                />
                <ChartLegend content={<ChartLegendContent />} />
                {keys.map((key) => (
                  <Bar key={key} dataKey={key} fill={`var(--color-${key})`} radius={[4, 4, 0, 0]} maxBarSize={20} />
                ))}
              </BarChart>
            </ChartContainer>
            <ReportTable rowKey={(r) => r.month} table={tableOf(d)} />
            <p className="text-xs text-muted-foreground">{note}</p>
            <SeeMore
              links={[
                { href: `${ROUTES.salesReports}?report=periods&group=month`, label: "See sales by month" },
                { href: `${ROUTES.purchaseReports}?report=trend`, label: "See purchasing by month" },
              ]}
            />
          </div>
        );
      }}
    </ReportCard>
  );
}

// ─── Cash flow ──────────────────────────────────────────────────────────────

const cashConfig = {
  cashIn: { label: "Money in", color: "var(--chart-1)" },
  cashOut: { label: "Money out", color: "var(--chart-2)" },
  cumulative: { label: "Running balance", color: "var(--chart-3)" },
} satisfies ChartConfig;

function CashFlow({ params, link }: { params: BusinessReportParams; link: string }) {
  const q = useBusinessReport("cash-flow", params, businessReportsService.cashFlow);
  const note =
    "Money in is sale payments less change and refunds; a refund counts in the period of its sale, as in Sales Reports. Supplier payments belong to no location, so the location filter doesn't change money out.";
  const periodsOf = (d: NonNullable<typeof q.data>) =>
    table({
      rows: d.rows,
      columns: [
        { header: "Period", value: (r) => periodLabel(r.period, d.totals.groupBy) },
        { header: "Collected", type: "money", value: (r) => r.collected },
        { header: "Refunded", type: "money", value: (r) => -r.refunded },
        { header: "Money in", type: "money", value: (r) => r.cashIn },
        { header: "Money out", type: "money", value: (r) => -r.cashOut },
        { header: "Net", type: "money", value: (r) => r.net },
        { header: "Running", type: "money", value: (r) => r.cumulative },
      ],
      total: ["Total", d.totals.collected, -d.totals.refunded, d.totals.cashIn, -d.totals.cashOut, d.totals.net, null],
    });
  const inOf = (d: NonNullable<typeof q.data>) =>
    table({
      title: "Money in, by method",
      rows: d.byMethod.in,
      columns: [
        { header: "Method", value: (r) => PAYMENT_LABELS[r.method] },
        { header: "Collected", type: "money", value: (r) => r.collected },
        { header: "Refunded", type: "money", value: (r) => -r.refunded },
        { header: "Net", type: "money", value: (r) => r.net },
      ],
      total: ["Total", d.totals.collected, -d.totals.refunded, d.totals.cashIn],
    });
  const outOf = (d: NonNullable<typeof q.data>) =>
    table({
      title: "Money out, by method",
      rows: d.byMethod.out,
      columns: [
        { header: "Method", value: (r) => PAYMENT_METHOD_LABELS[r.method] },
        { header: "Payments", type: "number", value: (r) => r.payments },
        { header: "Paid", type: "money", value: (r) => r.amount },
      ],
      total: ["Total", null, d.totals.cashOut],
    });

  return (
    <ReportCard
      title="Cash flow summary"
      description="Money in from sales against money out to suppliers, per period."
      query={q}
      summary={(d) => `${money(d.totals.cashIn)} in · ${money(d.totals.cashOut)} out · ${money(d.totals.net)} net`}
      empty={(d) => d.totals.collected === 0 && d.totals.cashOut === 0}
      emptyText="No money in or out in this period."
      exportAs={(d) => ({
        title: "Cash flow summary",
        tables: [periodsOf(d), inOf(d), outOf(d)],
        notes: [note],
      })}
    >
      {(d) => {
        const unit = d.totals.groupBy;
        const data = d.rows.map((r) => ({
          period: r.period,
          cashIn: pesos(r.cashIn),
          cashOut: pesos(r.cashOut),
          cumulative: pesos(r.cumulative),
        }));
        return (
          <div className="flex flex-col gap-4">
            <Kpis>
              <Kpi label="Money in" value={money(d.totals.cashIn)} detail={`${money(d.totals.refunded)} refunded`} />
              <Kpi label="Money out" value={money(d.totals.cashOut)} detail="Paid to suppliers" />
              <Kpi label="Net" value={money(d.totals.net)} />
              <Kpi
                label="Best period"
                value={(() => {
                  const best = d.rows.reduce((top, r) => (r.net > top.net ? r : top), d.rows[0]);
                  return best ? periodLabel(best.period, unit) : "—";
                })()}
                detail="Highest net"
              />
            </Kpis>
            {/* One axis: all three are pesos. */}
            <ChartContainer config={cashConfig} className="aspect-auto h-64 w-full">
              <ComposedChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="period"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  minTickGap={16}
                  tickFormatter={(v) => periodLabel(String(v), unit)}
                />
                <YAxis {...pesoAxis} />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      labelFormatter={(_, payload) => periodLabel(String(payload?.[0]?.payload?.period ?? ""), unit)}
                    />
                  }
                />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar dataKey="cashIn" fill="var(--color-cashIn)" radius={[4, 4, 0, 0]} maxBarSize={20} />
                <Bar dataKey="cashOut" fill="var(--color-cashOut)" radius={[4, 4, 0, 0]} maxBarSize={20} />
                <Line
                  dataKey="cumulative"
                  type="monotone"
                  stroke="var(--color-cumulative)"
                  strokeWidth={2}
                  dot={false}
                />
              </ComposedChart>
            </ChartContainer>
            <ReportTable rowKey={(r) => r.period} table={{ ...periodsOf(d), rows: [...d.rows].reverse() }} />
            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-2">
                <h3 className="text-sm font-medium">Money in, by method</h3>
                <ReportTable rowKey={(r) => r.method} table={inOf(d)} />
              </div>
              <div className="flex flex-col gap-2">
                <h3 className="text-sm font-medium">Money out, by method</h3>
                {d.byMethod.out.length > 0 ? (
                  <ReportTable rowKey={(r) => r.method} table={outOf(d)} />
                ) : (
                  <p className="text-sm text-muted-foreground">Nothing paid to suppliers in this period.</p>
                )}
              </div>
            </div>
            <p className="text-xs text-muted-foreground">{note}</p>
            <SeeMore
              links={[
                { href: link, label: "See payment methods" },
                { href: ROUTES.supplierPayments, label: "See supplier payments" },
              ]}
            />
          </div>
        );
      }}
    </ReportCard>
  );
}
