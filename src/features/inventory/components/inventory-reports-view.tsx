"use client";

import { useState, type ReactNode } from "react";
import { ChartColumn } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/shared/page-header";
import { RecordsEmpty } from "@/components/shared/records/records-results";
import { useRequirePermission } from "@/features/auth/hooks/use-require-permission";
import { useMyLocations } from "@/features/locations/hooks/use-locations";
import { ALL_CATEGORIES, CategoryFilter } from "@/features/products/components/catalog-toolbar";
import { useCatalogAccess } from "@/features/products/hooks/use-catalog-access";
import { formatCentavos } from "@/features/products/lib/format";
import { MOVEMENT_LABELS, reasonLabel } from "@/features/products/types";
import { pick, useUrlState } from "@/hooks/use-url-state";
import { ApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { useInventoryReport } from "../hooks/use-inventory";
import { inventoryService } from "../services/inventory.service";
import type { ReportParams } from "../types";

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
 * Reports'. Export and print come with the shared export (#119).
 */
export function InventoryReportsView() {
  const { allowed } = useRequirePermission("INVENTORY_VIEW", "REPORTS_VIEW");
  const { canViewCost } = useCatalogAccess();
  const { data: locations = [] } = useMyLocations();
  const { get, update } = useUrlState();
  const [openedAt] = useState(() => Date.now());

  const reports = REPORTS.filter((r) => !r.cost || canViewCost);
  const report = pick(
    get("report"),
    reports.map((r) => r.id),
    reports[0].id,
  );
  const period = pick(
    get("period"),
    PERIODS.map((p) => p.value),
    "30",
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

  return (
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
            onChange={(v) => update({ period: v === "30" ? null : v })}
            items={PERIODS}
          />
        )}
        {locations.length > 1 && (
          <Choice
            label="Location"
            value={locationId}
            onChange={(v) => update({ location: v === ALL ? null : v })}
            items={[{ value: ALL, label: "All locations" }, ...locations.map((l) => ({ value: l.id, label: l.name }))]}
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

/** A report's frame: title, a one-line summary from its totals, and loading, error and empty states. Purchase Reports use it too. */
export function ReportCard<T>({
  title,
  description,
  query,
  summary,
  empty,
  emptyText = "Nothing to report for these filters.",
  children,
}: {
  title: string;
  description: string;
  query: {
    data?: T;
    isLoading: boolean;
    isError: boolean;
    error: unknown;
    isPlaceholderData: boolean;
    isFetching: boolean;
  };
  summary: (data: T) => string;
  empty: (data: T) => boolean;
  emptyText?: string;
  children: (data: T) => ReactNode;
}) {
  const data = query.data;
  return (
    <Card className={cn(query.isPlaceholderData && query.isFetching && "opacity-60 transition-opacity")}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{data ? summary(data) : description}</CardDescription>
      </CardHeader>
      <CardContent>
        {query.isLoading ? (
          <div className="flex flex-col gap-2" aria-busy aria-label={`Loading ${title}`}>
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-full" />
            ))}
          </div>
        ) : query.isError || !data ? (
          <p className="text-sm text-destructive">
            {query.error instanceof ApiError ? query.error.message : "Couldn't load this report. Try again."}
          </p>
        ) : empty(data) ? (
          <RecordsEmpty icon={<ChartColumn />} title="Nothing here" description={emptyText} />
        ) : (
          children(data)
        )}
      </CardContent>
    </Card>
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
