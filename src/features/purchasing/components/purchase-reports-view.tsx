"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/shared/page-header";
import { formatPesoCompact } from "@/features/analytics/lib/format";
import { useRequirePermission } from "@/features/auth/hooks/use-require-permission";
import { ReportCard } from "@/features/reports/components/report-card";
import { useMyLocations } from "@/features/locations/hooks/use-locations";
import { ALL_CATEGORIES, CategoryFilter } from "@/features/products/components/catalog-toolbar";
import { useCategories } from "@/features/products/hooks/use-products";
import { ExportFilters } from "@/features/reports/components/export-menu";
import { table } from "@/features/reports/lib/report-export";
import { formatCentavos } from "@/features/products/lib/format";
import { pick, useUrlState } from "@/hooks/use-url-state";
import { usePurchaseReport, usePurchasingAccess, useSupplierOptions } from "../hooks/use-purchasing";
import { purchasingService } from "../services/purchasing.service";
import { RETURN_REASON_LABELS, type PurchaseReportParams } from "../types";
import { ALL, Choice, SupplierSelect } from "./purchasing-ui";

const PERIODS = [
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
  { value: "180", label: "Last 6 months" },
  { value: "365", label: "Last 12 months" },
];

type ReportId = "summary" | "suppliers" | "products" | "balances" | "returns" | "trend";
const REPORTS: { id: ReportId; label: string; pay?: boolean }[] = [
  { id: "summary", label: "Summary" },
  { id: "suppliers", label: "By supplier" },
  { id: "products", label: "By product" },
  { id: "balances", label: "Balances", pay: true },
  { id: "returns", label: "Returns" },
  { id: "trend", label: "Monthly trend" },
];

/** "2026-03" → "Mar 2026". */
const monthLabel = (month: string) =>
  new Date(`${month}-01T00:00:00`).toLocaleDateString("en-PH", { month: "short", year: "numeric" });
const money = (v: number | undefined) => formatCentavos(v ?? 0);

/**
 * Purchasing → Purchase Reports: totals across the purchasing cycle, by
 * supplier and product, what's owed and how late (SUPPLIER_PAYMENTS), returns
 * and the monthly trend. Period, location, supplier and category live in the
 * URL. Money needs COST_VIEW. Each report exports to Excel, PDF or print (#119).
 */
export function PurchaseReportsView() {
  const { allowed } = useRequirePermission("PURCHASING_VIEW", "REPORTS_VIEW");
  const { canPay, canViewCost } = usePurchasingAccess();
  const { data: locations = [] } = useMyLocations();
  const { data: categories = [] } = useCategories();
  const { suppliers } = useSupplierOptions();
  const { get, update } = useUrlState();
  const [openedAt] = useState(() => Date.now());

  const reports = REPORTS.filter((r) => !r.pay || canPay);
  const report = pick(
    get("report"),
    reports.map((r) => r.id),
    "summary",
  );
  const period = pick(
    get("period"),
    PERIODS.map((p) => p.value),
    "30",
  );
  const locationId = locations.some((l) => l.id === get("location")) ? get("location")! : ALL;
  const supplierId = get("supplier") ?? ALL;
  const categoryId = get("category") ?? ALL_CATEGORIES;
  if (!allowed) return null;

  const params: PurchaseReportParams = {
    from: new Date(openedAt - Number(period) * 86_400_000).toISOString(),
    to: new Date(openedAt).toISOString(),
    locationId: locationId === ALL ? undefined : locationId,
    supplierId: supplierId === ALL ? undefined : supplierId,
    categoryId: categoryId === ALL_CATEGORIES ? undefined : categoryId,
  };
  const usesPeriod = report !== "balances";
  const usesStock = report !== "balances";
  const filters = [
    ...(usesPeriod ? [{ label: "Period", value: PERIODS.find((p) => p.value === period)!.label }] : []),
    { label: "Supplier", value: suppliers.find((s) => s.id === supplierId)?.name ?? "All suppliers" },
    ...(usesStock
      ? [
          { label: "Location", value: locations.find((l) => l.id === locationId)?.name ?? "All locations" },
          { label: "Category", value: categories.find((c) => c.id === categoryId)?.name ?? "All categories" },
        ]
      : []),
  ];

  return (
    <ExportFilters filters={filters}>
      <div className="flex flex-col gap-4">
        <PageHeader title="Purchase Reports" description="What you buy, from whom, what it costs, and what you owe." />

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
          {usesPeriod && (
            <Choice
              label="Period"
              value={period}
              onChange={(v) => update({ period: v === "30" ? null : v })}
              items={PERIODS}
            />
          )}
          <SupplierSelect all value={supplierId} onChange={(v) => update({ supplier: v === ALL ? null : v })} />
          {usesStock && locations.length > 1 && (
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
          {usesStock && (
            <CategoryFilter
              value={categoryId}
              onChange={(v) => update({ category: v === ALL_CATEGORIES ? null : v })}
            />
          )}
        </div>

        {report === "summary" && <Summary params={params} canViewCost={canViewCost} />}
        {report === "suppliers" && <BySupplier params={params} canViewCost={canViewCost} />}
        {report === "products" && <ByProduct params={params} canViewCost={canViewCost} />}
        {report === "balances" && <Balances params={params} />}
        {report === "returns" && <Returns params={params} canViewCost={canViewCost} />}
        {report === "trend" && <Trend params={params} canViewCost={canViewCost} />}
      </div>
    </ExportFilters>
  );
}

function Summary({ params, canViewCost }: { params: PurchaseReportParams; canViewCost: boolean }) {
  const q = usePurchaseReport("summary", params, (t) => purchasingService.report.summary(t, params));
  return (
    <ReportCard
      title="Purchasing summary"
      description="Ordered, received, returned, invoiced and paid in the period."
      query={q}
      summary={() =>
        canViewCost
          ? "At cost. Received counts accepted goods only."
          : "How many of each. Amounts need permission to see costs."
      }
      empty={(d) => d.rows.every((r) => r.count === 0)}
      emptyText="No purchasing in this period."
      exportAs={(d) => ({
        title: "Purchasing summary",
        tables: [
          table({
            rows: d.rows,
            columns: [
              { header: "", value: (r) => r.label },
              { header: "Documents", type: "number", value: (r) => r.count },
              ...(canViewCost
                ? [{ header: "Value", type: "money" as const, value: (r: (typeof d.rows)[number]) => r.value }]
                : []),
            ],
          }),
        ],
      })}
    >
      {(d) => (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {d.rows.map((r) => (
            <Card key={r.key} size="sm">
              <CardHeader>
                <CardDescription>{r.label}</CardDescription>
                <CardTitle className="text-xl tabular-nums">{canViewCost ? money(r.value) : r.count}</CardTitle>
              </CardHeader>
              {canViewCost && (
                <CardContent className="text-xs text-muted-foreground">
                  {r.count} {r.key === "paid" ? "payments" : r.key === "invoiced" ? "invoices" : "documents"}
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      )}
    </ReportCard>
  );
}

function BySupplier({ params, canViewCost }: { params: PurchaseReportParams; canViewCost: boolean }) {
  const q = usePurchaseReport("by-supplier", params, (t) => purchasingService.report.bySupplier(t, params));
  return (
    <ReportCard
      title="Purchases by supplier"
      description="Orders sent, goods accepted and returned per supplier."
      query={q}
      summary={(d) =>
        `${d.totals.suppliers} suppliers · ${d.totals.orders} orders · ${d.totals.receipts} deliveries` +
        (canViewCost ? ` · ${money(d.totals.received)} received` : "")
      }
      empty={(d) => d.rows.length === 0}
      exportAs={(d) => ({
        title: "Purchases by supplier",
        tables: [
          table({
            rows: d.rows,
            columns: [
              { header: "Supplier", value: (r) => r.supplier },
              { header: "Orders", type: "number", value: (r) => r.orders },
              { header: "Deliveries", type: "number", value: (r) => r.receipts },
              ...(canViewCost
                ? (["ordered", "received", "returned"] as const).map((key) => ({
                    header: key[0].toUpperCase() + key.slice(1),
                    type: "money" as const,
                    value: (r: (typeof d.rows)[number]) => r[key],
                  }))
                : []),
            ],
            total: [
              "Total",
              d.totals.orders,
              d.totals.receipts,
              ...(canViewCost ? [d.totals.ordered, d.totals.received, d.totals.returned] : []),
            ],
          }),
        ],
      })}
    >
      {(d) => (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Supplier</TableHead>
              <TableHead className="text-right">Orders</TableHead>
              <TableHead className="hidden text-right sm:table-cell">Deliveries</TableHead>
              {canViewCost && <TableHead className="hidden text-right sm:table-cell">Ordered</TableHead>}
              {canViewCost && <TableHead className="text-right">Received</TableHead>}
              {canViewCost && <TableHead className="hidden text-right sm:table-cell">Returned</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {d.rows.map((r) => (
              <TableRow key={r.supplierId}>
                <TableCell className="max-w-48 truncate font-medium">{r.supplier}</TableCell>
                <TableCell className="text-right tabular-nums">{r.orders}</TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">{r.receipts}</TableCell>
                {canViewCost && (
                  <TableCell className="hidden text-right tabular-nums sm:table-cell">{money(r.ordered)}</TableCell>
                )}
                {canViewCost && <TableCell className="text-right tabular-nums">{money(r.received)}</TableCell>}
                {canViewCost && (
                  <TableCell className="hidden text-right tabular-nums sm:table-cell">{money(r.returned)}</TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </ReportCard>
  );
}

function ByProduct({ params, canViewCost }: { params: PurchaseReportParams; canViewCost: boolean }) {
  const q = usePurchaseReport("by-product", params, (t) => purchasingService.report.byProduct(t, params));
  return (
    <ReportCard
      title="Purchases by product"
      description="What was ordered and accepted of each item, and the average cost paid."
      query={q}
      summary={(d) => `${d.totals.items} items` + (canViewCost ? ` · ${money(d.totals.receivedValue)} received` : "")}
      empty={(d) => d.rows.length === 0}
      exportAs={(d) => ({
        title: "Purchases by product",
        tables: [
          table({
            rows: d.rows,
            columns: [
              { header: "Item", value: (r) => r.item },
              { header: "Unit", value: (r) => r.unit },
              { header: "Ordered", type: "quantity", value: (r) => r.ordered },
              { header: "Received", type: "quantity", value: (r) => r.received },
              ...(canViewCost
                ? [
                    {
                      header: "Avg cost",
                      type: "money" as const,
                      value: (r: (typeof d.rows)[number]) => r.averageUnitCost,
                    },
                    { header: "Value", type: "money" as const, value: (r: (typeof d.rows)[number]) => r.receivedValue },
                  ]
                : []),
            ],
            total: ["Total", null, null, null, ...(canViewCost ? [null, d.totals.receivedValue] : [])],
          }),
        ],
      })}
    >
      {(d) => (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Item</TableHead>
              <TableHead className="hidden text-right sm:table-cell">Ordered</TableHead>
              <TableHead className="text-right">Received</TableHead>
              {canViewCost && <TableHead className="hidden text-right sm:table-cell">Avg cost</TableHead>}
              {canViewCost && <TableHead className="text-right">Value</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {d.rows.map((r) => (
              <TableRow key={r.variantId}>
                <TableCell className="max-w-48 truncate font-medium">{r.item}</TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">
                  {r.ordered} {r.unit}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {r.received} {r.unit}
                </TableCell>
                {canViewCost && (
                  <TableCell className="hidden text-right tabular-nums sm:table-cell">
                    {r.averageUnitCost == null ? "—" : formatCentavos(r.averageUnitCost)}
                  </TableCell>
                )}
                {canViewCost && <TableCell className="text-right tabular-nums">{money(r.receivedValue)}</TableCell>}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </ReportCard>
  );
}

function Balances({ params }: { params: PurchaseReportParams }) {
  const q = usePurchaseReport("balances", params, (t) => purchasingService.report.balances(t, params));
  const buckets = [
    { key: "current", label: "Not yet due" },
    { key: "d1to30", label: "1–30 days" },
    { key: "d31to60", label: "31–60" },
    { key: "d61to90", label: "61–90" },
    { key: "over90", label: "Over 90" },
  ] as const;
  return (
    <ReportCard
      title="Outstanding supplier balances"
      description="What you owe each supplier today, by how late it is."
      query={q}
      summary={(d) =>
        `${money(d.totals.net)} owed to ${d.totals.suppliers} suppliers` +
        (d.totals.over90 > 0 ? ` · ${money(d.totals.over90)} over 90 days late` : "")
      }
      empty={(d) => d.rows.length === 0}
      emptyText="Nothing is owed to any supplier."
      exportAs={(d) => ({
        title: "Outstanding supplier balances",
        tables: [
          table({
            rows: d.rows,
            columns: [
              { header: "Supplier", value: (r) => r.supplier },
              ...buckets.map((b) => ({
                header: b.key === "d31to60" || b.key === "d61to90" ? `${b.label} days` : b.label,
                type: "money" as const,
                value: (r: (typeof d.rows)[number]) => r[b.key],
              })),
              { header: "Credits", type: "money", value: (r) => -r.unappliedCredit },
              { header: "Owed", type: "money", value: (r) => r.net },
            ],
            total: ["Total", ...buckets.map((b) => d.totals[b.key]), -d.totals.unappliedCredit, d.totals.net],
          }),
        ],
      })}
    >
      {(d) => (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Supplier</TableHead>
              {buckets.map((b) => (
                <TableHead
                  key={b.key}
                  className={b.key === "current" ? "text-right" : "hidden text-right md:table-cell"}
                >
                  {b.label}
                </TableHead>
              ))}
              <TableHead className="hidden text-right sm:table-cell">Credits</TableHead>
              <TableHead className="text-right">Owed</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {d.rows.map((r) => (
              <TableRow key={r.supplierId}>
                <TableCell className="max-w-40 truncate font-medium">{r.supplier}</TableCell>
                {buckets.map((b) => (
                  <TableCell
                    key={b.key}
                    className={
                      (b.key === "current" ? "text-right" : "hidden text-right md:table-cell") +
                      " tabular-nums" +
                      (b.key !== "current" && r[b.key] > 0 ? " text-destructive" : "")
                    }
                  >
                    {r[b.key] ? money(r[b.key]) : "—"}
                  </TableCell>
                ))}
                <TableCell className="hidden text-right tabular-nums sm:table-cell">
                  {r.unappliedCredit ? `−${money(r.unappliedCredit)}` : "—"}
                </TableCell>
                <TableCell className="text-right font-medium tabular-nums">{money(r.net)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell>Total</TableCell>
              {buckets.map((b) => (
                <TableCell
                  key={b.key}
                  className={(b.key === "current" ? "text-right" : "hidden text-right md:table-cell") + " tabular-nums"}
                >
                  {money(d.totals[b.key])}
                </TableCell>
              ))}
              <TableCell className="hidden text-right tabular-nums sm:table-cell">
                −{money(d.totals.unappliedCredit)}
              </TableCell>
              <TableCell className="text-right tabular-nums">{money(d.totals.net)}</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      )}
    </ReportCard>
  );
}

function Returns({ params, canViewCost }: { params: PurchaseReportParams; canViewCost: boolean }) {
  const q = usePurchaseReport("returns", params, (t) => purchasingService.report.returns(t, params));
  return (
    <ReportCard
      title="Purchase returns"
      description="Goods sent back in the period, by supplier and reason."
      query={q}
      summary={(d) =>
        `${d.totals.returns} returns · ${d.totals.lines} lines` + (canViewCost ? ` · ${money(d.totals.value)}` : "")
      }
      empty={(d) => d.rows.length === 0}
      emptyText="Nothing went back to a supplier in this period."
      exportAs={(d) => ({
        title: "Purchase returns",
        tables: [
          table({
            rows: d.rows,
            columns: [
              { header: "Supplier", value: (r) => r.supplier },
              { header: "Reason", value: (r) => RETURN_REASON_LABELS[r.reason] },
              { header: "Returns", type: "number", value: (r) => r.returns },
              { header: "Lines", type: "number", value: (r) => r.lines },
              { header: "From stock", type: "number", value: (r) => r.fromStock },
              ...(canViewCost
                ? [{ header: "Value", type: "money" as const, value: (r: (typeof d.rows)[number]) => r.value }]
                : []),
            ],
            total: ["Total", null, d.totals.returns, d.totals.lines, null, ...(canViewCost ? [d.totals.value] : [])],
          }),
        ],
      })}
    >
      {(d) => (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Supplier</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead className="text-right">Returns</TableHead>
              <TableHead className="hidden text-right sm:table-cell">From stock</TableHead>
              {canViewCost && <TableHead className="text-right">Value</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {d.rows.map((r) => (
              <TableRow key={`${r.supplierId}-${r.reason}`}>
                <TableCell className="max-w-40 truncate font-medium">{r.supplier}</TableCell>
                <TableCell>{RETURN_REASON_LABELS[r.reason]}</TableCell>
                <TableCell className="text-right tabular-nums">{r.returns}</TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">
                  {r.fromStock} of {r.lines} lines
                </TableCell>
                {canViewCost && <TableCell className="text-right tabular-nums">{money(r.value)}</TableCell>}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </ReportCard>
  );
}

function Trend({ params, canViewCost }: { params: PurchaseReportParams; canViewCost: boolean }) {
  const q = usePurchaseReport("trend", params, (t) => purchasingService.report.trend(t, params));
  // Two series: chart slots 1 and 2. Values in pesos for the axis.
  const config: ChartConfig = canViewCost
    ? {
        ordered: { label: "Ordered", color: "var(--chart-1)" },
        received: { label: "Received", color: "var(--chart-2)" },
      }
    : {
        orders: { label: "Orders", color: "var(--chart-1)" },
        receipts: { label: "Deliveries", color: "var(--chart-2)" },
      };
  const keys = Object.keys(config);

  return (
    <ReportCard
      title="Monthly purchasing"
      description="What was ordered and accepted each month."
      query={q}
      summary={(d) =>
        canViewCost
          ? `${money(d.totals.ordered)} ordered · ${money(d.totals.received)} received`
          : `${d.totals.orders} orders · ${d.totals.receipts} deliveries`
      }
      empty={(d) => d.rows.every((r) => r.orders === 0 && r.receipts === 0)}
      emptyText="No purchasing in this period."
      exportAs={(d) => ({
        title: "Monthly purchasing",
        tables: [
          table({
            rows: d.rows,
            columns: [
              { header: "Month", type: "month", value: (r) => r.month },
              { header: "Orders", type: "number", value: (r) => r.orders },
              { header: "Deliveries", type: "number", value: (r) => r.receipts },
              ...(canViewCost
                ? [
                    { header: "Ordered", type: "money" as const, value: (r: (typeof d.rows)[number]) => r.ordered },
                    { header: "Received", type: "money" as const, value: (r: (typeof d.rows)[number]) => r.received },
                  ]
                : []),
            ],
            total: [
              "Total",
              d.totals.orders,
              d.totals.receipts,
              ...(canViewCost ? [d.totals.ordered, d.totals.received] : []),
            ],
          }),
        ],
      })}
    >
      {(d) => {
        const data = d.rows.map((r) => ({
          month: r.month,
          orders: r.orders,
          receipts: r.receipts,
          ordered: (r.ordered ?? 0) / 100,
          received: (r.received ?? 0) / 100,
        }));
        return (
          <div className="flex flex-col gap-4">
            <ChartContainer config={config} className="aspect-auto h-64 w-full">
              <BarChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} tickFormatter={monthLabel} />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={canViewCost ? 56 : 32}
                  tickFormatter={canViewCost ? formatPesoCompact : undefined}
                  allowDecimals={false}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      labelFormatter={(_, payload) => monthLabel(String(payload?.[0]?.payload?.month ?? ""))}
                    />
                  }
                />
                <ChartLegend content={<ChartLegendContent />} />
                {keys.map((key) => (
                  <Bar key={key} dataKey={key} fill={`var(--color-${key})`} radius={[4, 4, 0, 0]} maxBarSize={28} />
                ))}
              </BarChart>
            </ChartContainer>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Month</TableHead>
                  <TableHead className="text-right">Orders</TableHead>
                  <TableHead className="text-right">Deliveries</TableHead>
                  {canViewCost && <TableHead className="hidden text-right sm:table-cell">Ordered</TableHead>}
                  {canViewCost && <TableHead className="text-right">Received</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...d.rows].reverse().map((r) => (
                  <TableRow key={r.month}>
                    <TableCell>{monthLabel(r.month)}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.orders}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.receipts}</TableCell>
                    {canViewCost && (
                      <TableCell className="hidden text-right tabular-nums sm:table-cell">{money(r.ordered)}</TableCell>
                    )}
                    {canViewCost && <TableCell className="text-right tabular-nums">{money(r.received)}</TableCell>}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        );
      }}
    </ReportCard>
  );
}
