"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/shared/page-header";
import { useRequirePermission } from "@/features/auth/hooks/use-require-permission";
import { useMyLocations } from "@/features/locations/hooks/use-locations";
import { ALL_CATEGORIES, CategoryFilter } from "@/features/products/components/catalog-toolbar";
import { useCategories } from "@/features/products/hooks/use-products";
import { useStoreSettings } from "@/features/products/hooks/use-store-settings";
import { ExportFilters } from "@/features/reports/components/export-menu";
import { ReportCard } from "@/features/reports/components/report-card";
import { table } from "@/features/reports/lib/report-export";
import { useCatalogAccess } from "@/features/products/hooks/use-catalog-access";
import { formatCentavos } from "@/features/products/lib/format";
import { MOVEMENT_LABELS, reasonLabel } from "@/features/products/types";
import { pick, useUrlState } from "@/hooks/use-url-state";
import { useInventoryReport } from "../hooks/use-inventory";
import { inventoryService } from "../services/inventory.service";
import type { MoverRow, ReportParams } from "../types";

const ALL = "ALL";
const PERIODS = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
  { value: "365", label: "Last 12 months" },
];

type ReportId = "valuation" | "status" | "fast" | "slow" | "movements" | "adjustments";
const REPORTS: { id: ReportId; label: string; cost?: boolean }[] = [
  { id: "valuation", label: "Valuation", cost: true },
  { id: "status", label: "Low & out" },
  { id: "fast", label: "Fast movers" },
  { id: "slow", label: "Slow movers" },
  { id: "movements", label: "Movements" },
  { id: "adjustments", label: "Adjustments" },
];

/**
 * Storage / Inventory → Inventory Reports: stock valuation (costs), low and out
 * of stock with days of cover, fast and slow movers, movement history and
 * adjustments by reason. One report at a time, with the period, location and
 * category in the URL. Consolidated figures (profit, cash flow) are Business
 * Reports'. Each report exports to Excel, PDF or print (#119). Slow movers look
 * back the store's slow-mover window (Settings) unless another period is picked.
 */
export function InventoryReportsView() {
  const { allowed } = useRequirePermission("INVENTORY_VIEW", "REPORTS_VIEW");
  const { canViewCost } = useCatalogAccess();
  const { data: locations = [] } = useMyLocations();
  const { data: categories = [] } = useCategories();
  const { data: settings } = useStoreSettings();
  const { get, update } = useUrlState();
  const [openedAt] = useState(() => Date.now());

  const reports = REPORTS.filter((r) => !r.cost || canViewCost);
  const report = pick(
    get("report"),
    reports.map((r) => r.id),
    reports[0].id,
  );
  // Slow movers start from the store's window ("days without a sale"); everything else from 30 days.
  const slowDays = String(settings?.preferences.slowMoverDays ?? 30);
  const periods =
    report === "slow" && !PERIODS.some((p) => p.value === slowDays)
      ? [...PERIODS, { value: slowDays, label: `Last ${slowDays} days` }].sort((a, b) => +a.value - +b.value)
      : PERIODS;
  const defaultPeriod = report === "slow" ? slowDays : "30";
  const period = pick(
    get("period"),
    periods.map((p) => p.value),
    defaultPeriod,
  );
  const locationId = locations.some((l) => l.id === get("location")) ? get("location")! : ALL;
  const categoryId = get("category") ?? ALL_CATEGORIES;

  if (!allowed) return null;

  const params: ReportParams = {
    from: new Date(openedAt - Number(period) * 86_400_000).toISOString(),
    to: new Date(openedAt).toISOString(),
    locationId: locationId === ALL ? undefined : locationId,
    categoryId: categoryId === ALL_CATEGORIES ? undefined : categoryId,
  };
  const usesPeriod = report !== "valuation";
  const filters = [
    ...(usesPeriod ? [{ label: "Period", value: periods.find((p) => p.value === period)!.label }] : []),
    {
      label: "Location",
      value: locations.find((l) => l.id === locationId)?.name ?? "All locations",
    },
    { label: "Category", value: categories.find((c) => c.id === categoryId)?.name ?? "All categories" },
  ];

  return (
    <ExportFilters filters={filters}>
      <div className="flex flex-col gap-4">
        <PageHeader
          title="Inventory Reports"
          description="What stock is worth, what's moving, and what's going missing."
        />

        <Tabs value={report} onValueChange={(v) => update({ report: v }, { push: true })}>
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
              onChange={(v) => update({ period: v === defaultPeriod ? null : v })}
              items={periods}
            />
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
        </div>

        {report === "valuation" && <Valuation params={params} />}
        {report === "status" && <StockStatus params={params} />}
        {(report === "fast" || report === "slow") && <Movers params={{ ...params, order: report }} />}
        {report === "movements" && <Movements params={params} canViewCost={canViewCost} />}
        {report === "adjustments" && <Adjustments params={params} canViewCost={canViewCost} />}
      </div>
    </ExportFilters>
  );
}

function Valuation({ params }: { params: ReportParams }) {
  const q = useInventoryReport("valuation", params, (t) => inventoryService.report.valuation(t, params));
  return (
    <ReportCard
      title="Stock valuation"
      description="On hand × cost, most valuable first. Stock below zero is worth nothing."
      query={q}
      summary={(d) =>
        `${formatCentavos(d.totals.value)} across ${d.totals.inStock} items in stock` +
        (d.totals.withoutCost ? ` · ${d.totals.withoutCost} in stock without a cost (not counted)` : "")
      }
      empty={(d) => d.rows.length === 0}
      exportAs={(d) => ({
        title: "Stock valuation",
        tables: [
          table({
            rows: d.rows,
            columns: [
              { header: "Item", value: (r) => r.item },
              { header: "Category", value: (r) => r.category ?? "" },
              { header: "On hand", type: "quantity", value: (r) => r.onHand },
              { header: "Unit", value: (r) => r.unit },
              { header: "Cost", type: "money", value: (r) => r.cost },
              { header: "Value", type: "money", value: (r) => r.value },
            ],
            total: ["Total", null, null, null, null, d.totals.value],
          }),
        ],
      })}
    >
      {(d) => (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Item</TableHead>
              <TableHead className="hidden sm:table-cell">Category</TableHead>
              <TableHead className="text-right">On hand</TableHead>
              <TableHead className="hidden text-right sm:table-cell">Cost</TableHead>
              <TableHead className="text-right">Value</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {d.rows.map((r) => (
              <TableRow key={r.variantId}>
                <TableCell className="max-w-48 truncate font-medium">{r.item}</TableCell>
                <TableCell className="hidden text-muted-foreground sm:table-cell">{r.category ?? "—"}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {r.onHand} {r.unit}
                </TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">
                  {r.cost === null ? "—" : formatCentavos(r.cost)}
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatCentavos(r.value)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell colSpan={2} className="sm:hidden">
                Total
              </TableCell>
              <TableCell colSpan={4} className="hidden sm:table-cell">
                Total
              </TableCell>
              <TableCell className="text-right tabular-nums">{formatCentavos(d.totals.value)}</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      )}
    </ReportCard>
  );
}

function StockStatus({ params }: { params: ReportParams }) {
  const q = useInventoryReport("status", params, (t) => inventoryService.report.stockStatus(t, params));
  return (
    <ReportCard
      title="Low and out of stock"
      description="What needs ordering, with how long what's left lasts at the period's pace of sales."
      query={q}
      summary={(d) => `${d.totals.out} out of stock · ${d.totals.low} low`}
      empty={(d) => d.rows.length === 0}
      exportAs={(d) => ({
        title: "Low and out of stock",
        tables: [
          table({
            rows: d.rows,
            columns: [
              { header: "Item", value: (r) => r.item },
              { header: "Category", value: (r) => r.category ?? "" },
              { header: "Status", value: (r) => (r.status === "OUT" ? "Out" : "Low") },
              { header: "On hand", type: "quantity", value: (r) => r.onHand, unit: (r) => r.unit },
              { header: "Alert at", type: "quantity", value: (r) => r.threshold },
              { header: "Sold / day", type: "number", value: (r) => r.soldPerDay },
              {
                header: "Lasts (days)",
                value: (r) => (r.daysOfCover === null ? "No sales" : r.daysOfCover === 0 ? "Out" : r.daysOfCover),
              },
            ],
          }),
        ],
      })}
      emptyText="Nothing is low or out of stock."
    >
      {(d) => (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Item</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">On hand</TableHead>
              <TableHead className="hidden text-right sm:table-cell">Alert at</TableHead>
              <TableHead className="hidden text-right sm:table-cell">Sold / day</TableHead>
              <TableHead className="text-right">Lasts</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {d.rows.map((r) => (
              <TableRow key={r.variantId}>
                <TableCell className="max-w-48 truncate font-medium">{r.item}</TableCell>
                <TableCell>
                  <Badge variant={r.status === "OUT" ? "destructive" : "outline"}>
                    {r.status === "OUT" ? "Out" : "Low"}
                  </Badge>
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {r.onHand} {r.unit}
                </TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">{r.threshold ?? "—"}</TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">{r.soldPerDay}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {r.daysOfCover === null ? "No sales" : r.daysOfCover === 0 ? "Out" : `${r.daysOfCover} d`}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </ReportCard>
  );
}

function Movers({ params }: { params: ReportParams & { order: "fast" | "slow" } }) {
  const q = useInventoryReport(`movers-${params.order}`, params, (t) => inventoryService.report.movers(t, params));
  const fast = params.order === "fast";
  return (
    <ReportCard
      title={fast ? "Fast movers" : "Slow movers"}
      description={
        fast
          ? "What sold most in the period (less returns)."
          : "What sold least, then what's gone longest without a sale."
      }
      query={q}
      summary={(d) =>
        `${d.totals.notSold} of ${d.totals.items} items didn't sell in the period · ${formatCentavos(d.totals.revenue)} sold`
      }
      empty={(d) => d.rows.length === 0}
      exportAs={(d) => ({
        title: fast ? "Fast movers" : "Slow movers",
        tables: [
          table<MoverRow>({
            rows: d.rows,
            columns: [
              { header: "Item", value: (r) => r.item },
              { header: "Category", value: (r) => r.category ?? "" },
              { header: "Sold", type: "quantity", value: (r) => r.unitsSold, unit: (r) => r.unit },
              { header: "Sales", type: "money", value: (r) => r.revenue },
              { header: "On hand", type: "quantity", value: (r) => r.onHand, unit: (r) => r.unit },
              { header: "Last sale", type: "date", value: (r) => r.lastSoldAt },
            ],
          }),
        ],
        notes: d.rows.some((r) => !r.lastSoldAt) ? ["A blank last sale: never sold."] : undefined,
      })}
    >
      {(d) => (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Item</TableHead>
              <TableHead className="text-right">Sold</TableHead>
              <TableHead className="hidden text-right sm:table-cell">Sales</TableHead>
              <TableHead className="hidden text-right sm:table-cell">On hand</TableHead>
              <TableHead className="text-right">Last sale</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {d.rows.map((r) => (
              <TableRow key={r.variantId}>
                <TableCell className="max-w-48 truncate font-medium">{r.item}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {r.unitsSold} {r.unit}
                </TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">
                  {formatCentavos(r.revenue)}
                </TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">{r.onHand}</TableCell>
                <TableCell className="text-right text-muted-foreground tabular-nums">
                  {r.daysSinceLastSale === null
                    ? "Never"
                    : r.daysSinceLastSale === 0
                      ? "Today"
                      : `${r.daysSinceLastSale} d ago`}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </ReportCard>
  );
}

function Movements({ params, canViewCost }: { params: ReportParams; canViewCost: boolean }) {
  const q = useInventoryReport("movements", params, (t) => inventoryService.report.movements(t, params));
  return (
    <ReportCard
      title="Stock movements"
      description="Every kind of stock change in the period, added up."
      query={q}
      summary={(d) => `${d.totals.count} movements`}
      empty={(d) => d.rows.length === 0}
      exportAs={(d) => ({
        title: "Stock movements",
        tables: [
          table({
            rows: d.rows,
            columns: [
              { header: "Kind", value: (r) => MOVEMENT_LABELS[r.type] },
              { header: "Movements", type: "number", value: (r) => r.count },
              ...(canViewCost
                ? [{ header: "Value at cost", type: "money" as const, value: (r: (typeof d.rows)[number]) => r.value }]
                : []),
            ],
            total: ["Total", d.totals.count, ...(canViewCost ? [null] : [])],
          }),
        ],
      })}
    >
      {(d) => (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kind</TableHead>
              <TableHead className="text-right">Movements</TableHead>
              {canViewCost && <TableHead className="text-right">Value at cost</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {d.rows.map((r) => (
              <TableRow key={r.type}>
                <TableCell>{MOVEMENT_LABELS[r.type]}</TableCell>
                <TableCell className="text-right tabular-nums">{r.count}</TableCell>
                {canViewCost && (
                  <TableCell className="text-right tabular-nums">
                    {r.value === null || r.value === undefined ? "—" : formatCentavos(r.value)}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </ReportCard>
  );
}

function Adjustments({ params, canViewCost }: { params: ReportParams; canViewCost: boolean }) {
  const q = useInventoryReport("adjustments", params, (t) => inventoryService.report.adjustments(t, params));
  return (
    <ReportCard
      title="Adjustments by reason"
      description="Counts, corrections and waste in the period, and the stock value lost or found."
      query={q}
      summary={(d) =>
        `${d.totals.count} adjustments` +
        (d.totals.lost !== undefined
          ? ` · ${formatCentavos(d.totals.lost)} lost · ${formatCentavos(d.totals.gained ?? 0)} found`
          : "")
      }
      empty={(d) => d.rows.length === 0}
      emptyText="No adjustments in this period."
      exportAs={(d) => ({
        title: "Adjustments by reason",
        tables: [
          table({
            rows: d.rows,
            columns: [
              { header: "Reason", value: (r) => reasonLabel(r.reasonCode) ?? "No reason given" },
              { header: "Adjustments", type: "number", value: (r) => r.count },
              ...(canViewCost
                ? [
                    { header: "Lost", type: "money" as const, value: (r: (typeof d.rows)[number]) => r.lost ?? 0 },
                    { header: "Found", type: "money" as const, value: (r: (typeof d.rows)[number]) => r.gained ?? 0 },
                  ]
                : []),
            ],
            total: ["Total", d.totals.count, ...(canViewCost ? [d.totals.lost ?? 0, d.totals.gained ?? 0] : [])],
          }),
        ],
      })}
    >
      {(d) => (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Reason</TableHead>
              <TableHead className="text-right">Adjustments</TableHead>
              {canViewCost && <TableHead className="text-right">Lost</TableHead>}
              {canViewCost && <TableHead className="text-right">Found</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {d.rows.map((r) => (
              <TableRow key={r.reasonCode ?? "none"}>
                <TableCell>{reasonLabel(r.reasonCode) ?? "No reason given"}</TableCell>
                <TableCell className="text-right tabular-nums">{r.count}</TableCell>
                {canViewCost && (
                  <TableCell className="text-right tabular-nums">{formatCentavos(r.lost ?? 0)}</TableCell>
                )}
                {canViewCost && (
                  <TableCell className="text-right tabular-nums">{formatCentavos(r.gained ?? 0)}</TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </ReportCard>
  );
}

function Choice({
  label,
  value,
  onChange,
  items,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  items: { value: string; label: string }[];
}) {
  return (
    <Select items={items} value={value} onValueChange={(v) => v && onChange(v)}>
      <SelectTrigger aria-label={label} className="w-44">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {items.map((i) => (
            <SelectItem key={i.value} value={i.value}>
              {i.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
