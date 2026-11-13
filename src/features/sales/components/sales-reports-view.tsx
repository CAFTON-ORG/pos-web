"use client";

import { keepPreviousData, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { PageHeader } from "@/components/shared/page-header";
import { CategorySalesChart } from "@/features/analytics/components/category-sales-chart";
import { PaymentMixCard } from "@/features/analytics/components/payment-mix-card";
import { SalesTrendChart } from "@/features/analytics/components/sales-trend-chart";
import { TopProductsCard } from "@/features/analytics/components/top-products-card";
import { formatLongDate } from "@/features/analytics/lib/format";
import type { PaymentMethod as ChartMethod } from "@/features/analytics/types";
import { useMe } from "@/features/auth/hooks/use-me";
import { useRequirePermission } from "@/features/auth/hooks/use-require-permission";
import { useSession } from "@/features/auth/hooks/use-session";
import { useEmployees } from "@/features/employees/hooks/use-employees";
import { ReportCard } from "@/features/reports/components/report-card";
import { ExportFilters } from "@/features/reports/components/export-menu";
import { table } from "@/features/reports/lib/report-export";
import { useCategories } from "@/features/products/hooks/use-products";
import { useMyLocations } from "@/features/locations/hooks/use-locations";
import { ALL_CATEGORIES, CategoryFilter } from "@/features/products/components/catalog-toolbar";
import { formatCentavos } from "@/features/products/lib/format";
import { ALL, Choice } from "@/features/purchasing/components/purchasing-ui";
import { PAYMENT_LABELS } from "@/features/register/types";
import { pick, useUrlState } from "@/hooks/use-url-state";
import { isDateKey } from "../lib/filters";
import { salesKey } from "../hooks/use-sales";
import { salesReportsService, type GroupBy, type SalesReportParams } from "../services/sales-reports.service";
import {
  REPORT_PERIODS,
  ReportDateRange,
  reportPeriodPhrase,
  reportWindow,
  type ReportPeriod,
  type ReportRange,
} from "./report-date-range";

type ReportId = "summary" | "periods" | "products" | "categories" | "cashiers" | "payments" | "discounts" | "profit";
const REPORTS: { id: ReportId; label: string; cost?: boolean }[] = [
  { id: "summary", label: "Summary" },
  { id: "periods", label: "By period" },
  { id: "products", label: "By product" },
  { id: "categories", label: "By category" },
  { id: "cashiers", label: "By cashier" },
  { id: "payments", label: "Payment methods" },
  { id: "discounts", label: "Discounts & refunds" },
  { id: "profit", label: "Gross profit", cost: true },
];
const GROUPS: { value: GroupBy; label: string }[] = [
  { value: "day", label: "Daily" },
  { value: "week", label: "Weekly" },
  { value: "month", label: "Monthly" },
];
const DEFAULT_PERIOD: ReportPeriod = "month";

const money = (v: number | undefined) => formatCentavos(v ?? 0);
const pct = (v: number | null | undefined) => (v === null || v === undefined ? "—" : `${v.toFixed(1)}%`);
const pesos = (centavos: number) => centavos / 100;
/** "Nov 2–8", "November 2026": how a period's first day reads for its grouping. */
function periodLabel(start: string, unit: GroupBy) {
  const d = new Date(`${start}T00:00:00`);
  if (unit === "month") return d.toLocaleDateString("en-PH", { month: "long", year: "numeric" });
  if (unit === "week") {
    const end = new Date(d);
    end.setDate(end.getDate() + 6);
    return `${d.toLocaleDateString("en-PH", { month: "short", day: "numeric" })} – ${end.toLocaleDateString("en-PH", { month: "short", day: "numeric" })}`;
  }
  return formatLongDate(start);
}

function useSalesReport<T>(
  name: string,
  params: SalesReportParams | null,
  fetch: (token: string, params: SalesReportParams) => Promise<T>,
): UseQueryResult<T, Error> {
  const { data: session } = useSession();
  return useQuery<T>({
    queryKey: [...salesKey, "reports", name, params],
    queryFn: () => fetch(session!.accessToken, params!),
    enabled: !!session && !!params,
    placeholderData: keepPreviousData,
    retry: false,
  });
}

/**
 * Sales → Sales Reports (REPORTS_VIEW): sales by period, product, category,
 * cashier and payment method, discounts and refunds, and gross profit
 * (COST_VIEW). The report, period, grouping and filters live in the URL.
 * Totals match Sales Transactions for the same dates. Each report exports to
 * Excel, PDF or print (#119).
 */
export function SalesReportsView() {
  const { allowed } = useRequirePermission("REPORTS_VIEW");
  const { data: me } = useMe();
  const canViewCost = !!me?.permissions.includes("COST_VIEW");
  const isAdmin = me?.role === "ADMIN";
  const { data: locations = [] } = useMyLocations();
  const { data: employees } = useEmployees({ pageSize: 100 }, isAdmin);
  const { data: categories = [] } = useCategories();
  const { get, update } = useUrlState();

  const reports = REPORTS.filter((r) => !r.cost || canViewCost);
  const report = pick(
    get("report"),
    reports.map((r) => r.id),
    "summary",
  );
  const range: ReportRange = {
    period: pick(get("range"), [...REPORT_PERIODS.map((p) => p.value), "custom"] as const, DEFAULT_PERIOD),
    from: isDateKey(get("from")) ? get("from") : null,
    to: isDateKey(get("to")) ? get("to") : null,
  };
  const groupBy = pick(
    get("group"),
    GROUPS.map((g) => g.value),
    "day",
  );
  const locationId = locations.some((l) => l.id === get("location")) ? get("location")! : ALL;
  const categoryId = get("category") ?? ALL_CATEGORIES;
  const cashierId = get("cashier") ?? ALL;

  const span = reportWindow(range);
  const params: SalesReportParams | null = span && {
    ...span,
    groupBy,
    locationId: locationId === ALL ? undefined : locationId,
    categoryId: categoryId === ALL_CATEGORIES ? undefined : categoryId,
    cashierId: cashierId === ALL ? undefined : cashierId,
  };
  if (!allowed) return null;

  const phrase = reportPeriodPhrase(range);
  const cashier = employees?.items.find((e) => e.id === cashierId);
  const filters = [
    { label: "Period", value: phrase[0].toUpperCase() + phrase.slice(1) },
    { label: "Location", value: locations.find((l) => l.id === locationId)?.name ?? "All locations" },
    { label: "Category", value: categories.find((c) => c.id === categoryId)?.name ?? "All categories" },
    ...(cashier ? [{ label: "Cashier", value: cashier.name || cashier.email }] : []),
  ];

  return (
    <ExportFilters filters={filters}>
      <div className="flex flex-col gap-4">
        <PageHeader
          title="Sales Reports"
          description="How sales are going: when, what, who sold it, and what it earned."
        />

        <Tabs value={report} onValueChange={(v) => update({ report: v === "summary" ? null : v }, { push: true })}>
          <TabsList className="flex-wrap">
            {reports.map((r) => (
              <TabsTrigger key={r.id} value={r.id}>
                {r.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap items-center gap-2">
          <ReportDateRange
            value={range}
            onChange={(next) =>
              update({ range: next.period === DEFAULT_PERIOD ? null : next.period, from: next.from, to: next.to })
            }
          />
          {(report === "periods" || report === "summary") && (
            <ToggleGroup
              variant="outline"
              spacing={0}
              value={[groupBy]}
              onValueChange={(v) => v[0] && update({ group: v[0] === "day" ? null : v[0] })}
              aria-label="Group by"
            >
              {GROUPS.map((g) => (
                <ToggleGroupItem key={g.value} value={g.value} className="px-3">
                  {g.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          )}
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
          <CategoryFilter value={categoryId} onChange={(v) => update({ category: v === ALL_CATEGORIES ? null : v })} />
          {isAdmin && (
            <Choice
              label="Cashier"
              value={cashierId}
              onChange={(v) => update({ cashier: v === ALL ? null : v })}
              items={[
                { value: ALL, label: "All cashiers" },
                ...(employees?.items ?? []).map((e) => ({ value: e.id, label: e.name || e.email })),
              ]}
            />
          )}
        </div>

        {!params ? (
          <p className="text-sm text-muted-foreground">Pick the first and last day in the calendar.</p>
        ) : (
          <>
            {report === "summary" && <Summary params={params} phrase={phrase} />}
            {report === "periods" && <ByPeriod params={params} />}
            {report === "products" && <ByProduct params={params} />}
            {report === "categories" && <ByCategory params={params} />}
            {report === "cashiers" && <ByCashier params={params} />}
            {report === "payments" && <ByPayment params={params} />}
            {report === "discounts" && <DiscountsRefunds params={params} />}
            {report === "profit" && canViewCost && <GrossProfit params={params} />}
          </>
        )}
      </div>
    </ExportFilters>
  );
}

function Summary({ params, phrase }: { params: SalesReportParams; phrase: string }) {
  const q = useSalesReport("summary", params, salesReportsService.summary);
  return (
    <div className="flex flex-col gap-4">
      <ReportCard
        title="Sales summary"
        description={`What was sold ${phrase}, before and after discounts and refunds.`}
        query={q}
        summary={(d) =>
          `${d.totals.transactions} sales · ${money(d.totals.net)} net · ${money(d.totals.averageSale)} average sale`
        }
        empty={(d) => d.totals.transactions === 0}
        emptyText="No sales in this period."
        exportAs={(d) => ({
          title: "Sales summary",
          tables: [
            table({
              rows: d.rows,
              columns: [
                { header: "", value: (r) => r.label },
                { header: "Amount", type: "money", value: (r) => r.amount },
              ],
            }),
            table({
              title: "Figures",
              rows: [d.totals],
              columns: [
                { header: "Transactions", type: "number", value: (r) => r.transactions },
                { header: "Items sold", type: "number", value: (r) => r.unitsSold },
                { header: "Average sale", type: "money", value: (r) => r.averageSale },
              ],
            }),
          ],
        })}
      >
        {(d) => (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Kpi label="Net sales" value={money(d.totals.net)} detail="After discounts and refunds" />
              <Kpi
                label="Transactions"
                value={String(d.totals.transactions)}
                detail={`${d.totals.unitsSold} items sold`}
              />
              <Kpi label="Average sale" value={money(d.totals.averageSale)} detail="Net ÷ transactions" />
              <Kpi label="Refunds" value={money(d.totals.refunded)} detail="Taken off the sales they belong to" />
            </div>
            <Table>
              <TableBody>
                {d.rows.map((r) => (
                  <TableRow key={r.key}>
                    <TableCell className={r.key === "net" ? "font-medium" : "text-muted-foreground"}>
                      {r.label}
                    </TableCell>
                    <TableCell className={`text-right tabular-nums ${r.key === "net" ? "font-semibold" : ""}`}>
                      {r.amount < 0 ? `−${money(-r.amount)}` : money(r.amount)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </ReportCard>
      <PeriodChart params={params} />
    </div>
  );
}

function Kpi({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-xl tabular-nums">{value}</CardTitle>
      </CardHeader>
      <CardContent className="text-xs text-muted-foreground">{detail}</CardContent>
    </Card>
  );
}

/** The trend chart from the dashboard, fed by day, week or month. */
function PeriodChart({ params }: { params: SalesReportParams }) {
  const q = useSalesReport("by-period", params, salesReportsService.byPeriod);
  if (!q.data || q.data.rows.length === 0) return null;
  const unit = q.data.totals.groupBy;
  const best = q.data.rows.reduce((top, r) => (r.net > top.net ? r : top), q.data.rows[0]);
  return (
    <SalesTrendChart
      title={unit === "day" ? "Sales by day" : unit === "week" ? "Sales by week" : "Sales by month"}
      description={
        best.net > 0
          ? `Net sales. Best ${unit}: ${periodLabel(best.period, unit)}, ${money(best.net)}.`
          : "No sales in this period."
      }
      data={q.data.rows.map((r) => ({ date: r.period, revenue: pesos(r.net), transactions: r.transactions }))}
    />
  );
}

function ByPeriod({ params }: { params: SalesReportParams }) {
  const q = useSalesReport("by-period", params, salesReportsService.byPeriod);
  return (
    <div className="flex flex-col gap-4">
      <PeriodChart params={params} />
      <ReportCard
        title="Sales by period"
        description="Sales, refunds and what was kept, per day, week or month."
        query={q}
        summary={(d) => `${d.totals.transactions} sales · ${money(d.totals.net)} net`}
        empty={(d) => d.totals.transactions === 0}
        emptyText="No sales in this period."
        exportAs={(d) => ({
          title: "Sales by period",
          tables: [
            table({
              rows: d.rows,
              columns: [
                { header: "Period", value: (r) => periodLabel(r.period, d.totals.groupBy) },
                { header: "Sales", type: "number", value: (r) => r.transactions },
                { header: "Sold", type: "money", value: (r) => r.sales },
                { header: "Refunded", type: "money", value: (r) => r.refunded },
                { header: "Net", type: "money", value: (r) => r.net },
                { header: "Average sale", type: "money", value: (r) => r.averageSale },
                { header: "Items sold", type: "number", value: (r) => r.unitsSold },
              ],
              total: [
                "Total",
                d.totals.transactions,
                d.totals.sales,
                d.totals.refunded,
                d.totals.net,
                null,
                d.totals.unitsSold,
              ],
            }),
          ],
        })}
      >
        {(d) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  {d.totals.groupBy === "day" ? "Day" : d.totals.groupBy === "week" ? "Week" : "Month"}
                </TableHead>
                <TableHead className="text-right">Sales</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Transactions</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Refunds</TableHead>
                <TableHead className="hidden text-right md:table-cell">Average</TableHead>
                <TableHead className="text-right">Net</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...d.rows].reverse().map((r) => (
                <TableRow key={r.period}>
                  <TableCell>{periodLabel(r.period, d.totals.groupBy)}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(r.sales)}</TableCell>
                  <TableCell className="hidden text-right tabular-nums sm:table-cell">{r.transactions}</TableCell>
                  <TableCell className="hidden text-right tabular-nums sm:table-cell">
                    {r.refunded ? `−${money(r.refunded)}` : "—"}
                  </TableCell>
                  <TableCell className="hidden text-right tabular-nums md:table-cell">{money(r.averageSale)}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{money(r.net)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell>Total</TableCell>
                <TableCell className="text-right tabular-nums">{money(d.totals.sales)}</TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">{d.totals.transactions}</TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">
                  −{money(d.totals.refunded)}
                </TableCell>
                <TableCell className="hidden md:table-cell" />
                <TableCell className="text-right tabular-nums">{money(d.totals.net)}</TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        )}
      </ReportCard>
    </div>
  );
}

function ByProduct({ params }: { params: SalesReportParams }) {
  const q = useSalesReport("by-product", params, salesReportsService.byProduct);
  return (
    <div className="flex flex-col gap-4">
      {q.data && q.data.rows.length > 0 && (
        <TopProductsCard
          products={q.data.rows.slice(0, 5).map((r) => ({
            name: r.item,
            category: r.category,
            quantity: Number(r.quantity),
            revenue: pesos(r.net),
          }))}
        />
      )}
      <ReportCard
        title="Sales by product"
        description="Every item sold, what was kept after refunds, and its share of sales."
        query={q}
        summary={(d) => `${d.totals.items} items · ${money(d.totals.net)} net`}
        empty={(d) => d.rows.length === 0}
        emptyText="Nothing sold in this period."
        exportAs={(d) => ({
          title: "Sales by product",
          tables: [
            table({
              rows: d.rows,
              columns: [
                { header: "Item", value: (r) => r.item },
                { header: "Category", value: (r) => r.category },
                { header: "Sold", type: "quantity", value: (r) => r.quantity, unit: (r) => r.unit },
                { header: "Unit", value: (r) => r.unit },
                { header: "Sales", type: "number", value: (r) => r.transactions },
                { header: "Net", type: "money", value: (r) => r.net },
                { header: "Share", type: "percent", value: (r) => r.share },
              ],
              total: ["Total", null, null, null, null, d.totals.net, 100],
            }),
          ],
        })}
      >
        {(d) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead className="hidden md:table-cell">Category</TableHead>
                <TableHead className="text-right">Sold</TableHead>
                <TableHead className="text-right">Net</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Share</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {d.rows.map((r) => (
                <TableRow key={r.variantId}>
                  <TableCell className="max-w-56 truncate font-medium">{r.item}</TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">{r.category}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {r.quantity} {r.unit}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{money(r.net)}</TableCell>
                  <TableCell className="hidden text-right tabular-nums sm:table-cell">{pct(r.share)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </ReportCard>
    </div>
  );
}

function ByCategory({ params }: { params: SalesReportParams }) {
  const q = useSalesReport("by-category", params, salesReportsService.byCategory);
  return (
    <div className="flex flex-col gap-4">
      {q.data && q.data.rows.length > 0 && (
        <CategorySalesChart data={q.data.rows.map((r) => ({ category: r.category, revenue: pesos(r.net) }))} />
      )}
      <ReportCard
        title="Sales by category"
        description="Net sales and items sold per category."
        query={q}
        summary={(d) => `${d.totals.categories} categories · ${money(d.totals.net)} net`}
        empty={(d) => d.rows.length === 0}
        emptyText="Nothing sold in this period."
        exportAs={(d) => ({
          title: "Sales by category",
          tables: [
            table({
              rows: d.rows,
              columns: [
                { header: "Category", value: (r) => r.category },
                { header: "Items sold", type: "number", value: (r) => r.unitsSold },
                { header: "Sales", type: "number", value: (r) => r.transactions },
                { header: "Net", type: "money", value: (r) => r.net },
                { header: "Share", type: "percent", value: (r) => r.share },
              ],
              total: ["Total", d.totals.unitsSold, null, d.totals.net, 100],
            }),
          ],
        })}
      >
        {(d) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Items sold</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Transactions</TableHead>
                <TableHead className="text-right">Net</TableHead>
                <TableHead className="text-right">Share</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {d.rows.map((r) => (
                <TableRow key={r.categoryId ?? "none"}>
                  <TableCell className="font-medium">{r.category}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.unitsSold}</TableCell>
                  <TableCell className="hidden text-right tabular-nums sm:table-cell">{r.transactions}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(r.net)}</TableCell>
                  <TableCell className="text-right tabular-nums">{pct(r.share)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </ReportCard>
    </div>
  );
}

function ByCashier({ params }: { params: SalesReportParams }) {
  const q = useSalesReport("by-cashier", params, salesReportsService.byCashier);
  return (
    <ReportCard
      title="Sales by cashier"
      description="What each person rang up, and what was kept after refunds."
      query={q}
      summary={(d) => `${d.totals.cashiers} cashiers · ${d.totals.transactions} sales · ${money(d.totals.net)} net`}
      empty={(d) => d.rows.length === 0}
      emptyText="No sales in this period."
      exportAs={(d) => ({
        title: "Sales by cashier",
        tables: [
          table({
            rows: d.rows,
            columns: [
              { header: "Cashier", value: (r) => r.cashier },
              { header: "Sales", type: "number", value: (r) => r.transactions },
              { header: "Sold", type: "money", value: (r) => r.sales },
              { header: "Refunded", type: "money", value: (r) => r.refunded },
              { header: "Net", type: "money", value: (r) => r.net },
              { header: "Average sale", type: "money", value: (r) => r.averageSale },
              { header: "Share", type: "percent", value: (r) => r.share },
            ],
            total: ["Total", d.totals.transactions, d.totals.sales, d.totals.refunded, d.totals.net, null, 100],
          }),
        ],
      })}
    >
      {(d) => (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Cashier</TableHead>
              <TableHead className="text-right">Sales</TableHead>
              <TableHead className="hidden text-right sm:table-cell">Refunds</TableHead>
              <TableHead className="hidden text-right md:table-cell">Average</TableHead>
              <TableHead className="text-right">Net</TableHead>
              <TableHead className="hidden text-right sm:table-cell">Share</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {d.rows.map((r) => (
              <TableRow key={r.cashierId}>
                <TableCell className="font-medium">{r.cashier}</TableCell>
                <TableCell className="text-right tabular-nums">{r.transactions}</TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">
                  {r.refunded ? `−${money(r.refunded)}` : "—"}
                </TableCell>
                <TableCell className="hidden text-right tabular-nums md:table-cell">{money(r.averageSale)}</TableCell>
                <TableCell className="text-right tabular-nums">{money(r.net)}</TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">{pct(r.share)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </ReportCard>
  );
}

function ByPayment({ params }: { params: SalesReportParams }) {
  const q = useSalesReport("by-payment-method", params, salesReportsService.byPaymentMethod);
  return (
    <div className="flex flex-col gap-4">
      {q.data && q.data.rows.length > 0 && (
        <PaymentMixCard
          data={q.data.rows.map((r) => ({
            method: r.method.toLowerCase() as ChartMethod,
            revenue: pesos(r.collected),
            transactions: r.transactions,
          }))}
        />
      )}
      <ReportCard
        title="Payment methods"
        description="What each method brought in (cash less change) and what was paid back with it."
        query={q}
        summary={(d) =>
          `${money(d.totals.collected)} collected · ${money(d.totals.refunded)} refunded` +
          (d.totals.wholeSales ? " · whole sales with an item in the category" : "")
        }
        empty={(d) => d.rows.length === 0}
        emptyText="No payments in this period."
        exportAs={(d) => ({
          title: "Payment methods",
          tables: [
            table({
              rows: d.rows,
              columns: [
                { header: "Method", value: (r) => PAYMENT_LABELS[r.method] },
                { header: "Sales", type: "number", value: (r) => r.transactions },
                { header: "Collected", type: "money", value: (r) => r.collected },
                { header: "Refunded", type: "money", value: (r) => r.refunded },
                { header: "Net", type: "money", value: (r) => r.net },
                { header: "Share", type: "percent", value: (r) => r.share },
              ],
              total: ["Total", null, d.totals.collected, d.totals.refunded, d.totals.net, 100],
            }),
          ],
          notes: d.totals.wholeSales
            ? ["With a category picked, payments are those of whole sales that had an item in it."]
            : undefined,
        })}
      >
        {(d) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Method</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Sales</TableHead>
                <TableHead className="text-right">Collected</TableHead>
                <TableHead className="text-right">Refunded</TableHead>
                <TableHead className="text-right">Net</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {d.rows.map((r) => (
                <TableRow key={r.method}>
                  <TableCell className="font-medium">{PAYMENT_LABELS[r.method]}</TableCell>
                  <TableCell className="hidden text-right tabular-nums sm:table-cell">{r.transactions}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(r.collected)}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {r.refunded ? `−${money(r.refunded)}` : "—"}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{money(r.net)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </ReportCard>
    </div>
  );
}

function DiscountsRefunds({ params }: { params: SalesReportParams }) {
  const q = useSalesReport("discounts-refunds", params, salesReportsService.discountsRefunds);
  return (
    <ReportCard
      title="Discounts and refunds"
      description="Discounts given by kind, and refunds by why the items came back."
      query={q}
      summary={(d) =>
        `${money(d.totals.discounts)} in discounts · ${d.totals.refunds} refunds, ${money(d.totals.refunded)}` +
        (d.totals.lessVat ? ` · ${money(d.totals.lessVat)} VAT removed for Senior/PWD` : "")
      }
      empty={(d) => d.totals.discounts === 0 && d.totals.refunds === 0}
      emptyText="No discounts or refunds in this period."
      exportAs={(d) => ({
        title: "Discounts and refunds",
        tables: [
          table({
            title: "Discounts",
            rows: d.rows,
            columns: [
              { header: "Kind", value: (r) => r.label },
              { header: "Sales", type: "number", value: (r) => r.sales },
              { header: "Amount", type: "money", value: (r) => r.amount },
            ],
            total: ["Total", null, d.totals.discounts],
          }),
          table({
            title: "Refunds",
            rows: d.refunds,
            columns: [
              { header: "Reason", value: (r) => r.label },
              { header: "Refunds", type: "number", value: (r) => r.refunds },
              { header: "Amount", type: "money", value: (r) => r.amount },
              { header: "Restocked", type: "number", value: (r) => r.lines.restocked },
              { header: "Damaged", type: "number", value: (r) => r.lines.damaged },
              { header: "Not returned", type: "number", value: (r) => r.lines.notReturned },
            ],
            total: ["Total", d.totals.refunds, d.totals.refunded, null, null, null],
          }),
        ],
        notes: d.totals.lessVat ? [`${money(d.totals.lessVat)} VAT removed for Senior/PWD.`] : undefined,
      })}
    >
      {(d) => (
        <div className="flex flex-col gap-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Discount</TableHead>
                <TableHead className="text-right">Sales with one</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {d.rows.map((r) => (
                <TableRow key={r.kind}>
                  <TableCell>{r.label}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.sales}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.amount ? money(r.amount) : "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell>Total</TableCell>
                <TableCell />
                <TableCell className="text-right tabular-nums">{money(d.totals.discounts)}</TableCell>
              </TableRow>
            </TableFooter>
          </Table>
          {d.refunds.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Refund reason</TableHead>
                  <TableHead className="text-right">Refunds</TableHead>
                  <TableHead className="hidden text-right sm:table-cell">Lines restocked / damaged / kept</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {d.refunds.map((r) => (
                  <TableRow key={r.reasonCode}>
                    <TableCell>{r.label}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.refunds}</TableCell>
                    <TableCell className="hidden text-right tabular-nums sm:table-cell">
                      {r.lines.restocked} / {r.lines.damaged} / {r.lines.notReturned}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{money(r.amount)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      )}
    </ReportCard>
  );
}

function GrossProfit({ params }: { params: SalesReportParams }) {
  const q = useSalesReport("gross-profit", params, salesReportsService.grossProfit);
  return (
    <ReportCard
      title="Gross profit"
      description="Net sales less what the items cost when they were sold."
      query={q}
      summary={(d) =>
        `${money(d.totals.profit)} profit on ${money(d.totals.net)} · ${pct(d.totals.margin)} margin` +
        (d.totals.withoutCostItems
          ? ` · ${d.totals.withoutCostItems} items without a cost (${money(d.totals.withoutCostNet)}) left out`
          : "")
      }
      empty={(d) => d.rows.length === 0 && d.withoutCost.length === 0}
      emptyText="Nothing sold in this period."
      exportAs={(d) => ({
        title: "Gross profit",
        tables: [
          table({
            title: "By item",
            rows: d.rows,
            columns: [
              { header: "Item", value: (r) => r.item },
              { header: "Category", value: (r) => r.category },
              { header: "Net sales", type: "money", value: (r) => r.net },
              { header: "Cost", type: "money", value: (r) => r.cost },
              { header: "Profit", type: "money", value: (r) => r.profit },
              { header: "Margin", type: "percent", value: (r) => r.margin },
            ],
            total: ["Total", null, d.totals.net, d.totals.cost, d.totals.profit, d.totals.margin],
          }),
          table({
            title: "By category",
            rows: d.byCategory,
            columns: [
              { header: "Category", value: (r) => r.category },
              { header: "Net sales", type: "money", value: (r) => r.net },
              { header: "Cost", type: "money", value: (r) => r.cost },
              { header: "Profit", type: "money", value: (r) => r.profit },
              { header: "Margin", type: "percent", value: (r) => r.margin },
            ],
          }),
          ...(d.withoutCost.length
            ? [
                table({
                  title: "Sold without a cost (left out)",
                  rows: d.withoutCost,
                  columns: [
                    { header: "Item", value: (r) => r.item },
                    { header: "Net sales", type: "money", value: (r) => r.net },
                  ],
                  total: ["Total", d.totals.withoutCostNet],
                }),
              ]
            : []),
        ],
      })}
    >
      {(d) => (
        <div className="flex flex-col gap-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Category</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Net</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Cost</TableHead>
                <TableHead className="text-right">Profit</TableHead>
                <TableHead className="text-right">Margin</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {d.byCategory.map((c) => (
                <TableRow key={c.category}>
                  <TableCell className="font-medium">{c.category}</TableCell>
                  <TableCell className="hidden text-right tabular-nums sm:table-cell">{money(c.net)}</TableCell>
                  <TableCell className="hidden text-right tabular-nums sm:table-cell">{money(c.cost)}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(c.profit)}</TableCell>
                  <TableCell className="text-right tabular-nums">{pct(c.margin)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell>Total</TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">{money(d.totals.net)}</TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">{money(d.totals.cost)}</TableCell>
                <TableCell className="text-right tabular-nums">{money(d.totals.profit)}</TableCell>
                <TableCell className="text-right tabular-nums">{pct(d.totals.margin)}</TableCell>
              </TableRow>
            </TableFooter>
          </Table>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Net</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Cost</TableHead>
                <TableHead className="text-right">Profit</TableHead>
                <TableHead className="text-right">Margin</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {d.rows.map((r) => (
                <TableRow key={r.variantId}>
                  <TableCell className="max-w-56 truncate">{r.item}</TableCell>
                  <TableCell className="hidden text-right tabular-nums sm:table-cell">{money(r.net)}</TableCell>
                  <TableCell className="hidden text-right tabular-nums sm:table-cell">{money(r.cost)}</TableCell>
                  <TableCell className={`text-right tabular-nums ${r.profit < 0 ? "text-destructive" : ""}`}>
                    {money(r.profit)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{pct(r.margin)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {d.withoutCost.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="text-sm text-muted-foreground">
                Sold before they had a cost, so left out of the profit. Set their cost on the product to include them in
                future sales.
              </p>
              <Table>
                <TableBody>
                  {d.withoutCost.map((r) => (
                    <TableRow key={r.variantId}>
                      <TableCell>{r.item}</TableCell>
                      <TableCell className="text-right tabular-nums">{money(r.net)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      )}
    </ReportCard>
  );
}
