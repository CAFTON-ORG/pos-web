"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { History, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/shared/page-header";
import { RecordsEmpty, RecordsResults } from "@/components/shared/records/records-results";
import { RECORD_PAGE_SIZES } from "@/components/shared/records/use-record-filters";
import { CatalogSearch } from "@/features/products/components/catalog-toolbar";
import { MovementTypeBadge } from "@/features/products/components/catalog-badges";
import { useCatalogAccess } from "@/features/products/hooks/use-catalog-access";
import { formatCentavos } from "@/features/products/lib/format";
import { MOVEMENT_LABELS, REASON_CODES, reasonLabel, type StockMovementType } from "@/features/products/types";
import { useMyLocations } from "@/features/locations/hooks/use-locations";
import { ROUTES } from "@/constants/routes";
import { pageFrom, pick, useUrlSearch, useUrlState } from "@/hooks/use-url-state";
import { cn } from "@/lib/utils";
import { useLedger } from "../hooks/use-inventory";
import type { LedgerEntry, LedgerSource } from "../types";

const ALL = "ALL";
const PERIODS = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
  { value: "all", label: "All time" },
] as const;
type Period = (typeof PERIODS)[number]["value"];

const SOURCES: { value: LedgerSource; label: string }[] = [
  { value: "SALE", label: "Sales" },
  { value: "REFUND", label: "Refunds" },
  { value: "TRANSFER", label: "Transfers" },
  { value: "RECEIPT", label: "Goods received" },
  { value: "PURCHASE_RETURN", label: "Returns to suppliers" },
  { value: "MANUAL", label: "By hand" },
];

/** Where a movement's source document lives. */
function sourceHref(source: NonNullable<LedgerEntry["source"]>) {
  switch (source.type) {
    case "TRANSFER":
      return `${ROUTES.inventoryTransfers}?transfer=${source.id}`;
    case "RECEIPT":
      return `${ROUTES.goodsReceipts}?receipt=${source.id}`;
    case "PURCHASE_RETURN":
      return `${ROUTES.purchaseReturns}?return=${source.id}`;
    default:
      return `${ROUTES.sales}?sale=${source.id}`;
  }
}

const when = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/**
 * The stock ledger as a page: Stock Movements (everything) or Stock
 * Adjustments (only hand corrections, with reason codes and value). Filters,
 * period, location and page live in the URL. Rows link to the document behind
 * them (receipt, transfer). A table from lg up, cards below.
 */
export function LedgerView({
  kind,
  title,
  description,
  actions,
}: {
  kind: "movements" | "adjustments";
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  const adjustments = kind === "adjustments";
  const { canViewCost } = useCatalogAccess();
  const { get, update } = useUrlState();
  const searchParams = useSearchParams();
  // When the page opened: the period counts back from here, so the query stays put while it's open.
  const [openedAt] = useState(() => Date.now());
  const search = useUrlSearch("q", "page");
  const { data: locations = [] } = useMyLocations();

  const typeOptions: StockMovementType[] = adjustments
    ? ["ADJUSTMENT", "COUNT", "WASTE"]
    : (Object.keys(MOVEMENT_LABELS) as StockMovementType[]);
  const type = pick(get("type"), [ALL, ...typeOptions], ALL);
  const source = pick(get("source"), [ALL, ...SOURCES.map((s) => s.value)], ALL);
  const reason = pick(get("reason"), [ALL, ...REASON_CODES.map((r) => r.value)], ALL);
  const period: Period = pick(
    get("period"),
    PERIODS.map((p) => p.value),
    "30",
  );
  const locationId = locations.some((l) => l.id === get("location")) ? get("location")! : ALL;
  const page = pageFrom(get("page"));
  const sizeParam = Number(get("size"));
  const pageSize = (RECORD_PAGE_SIZES as readonly number[]).includes(sizeParam) ? sizeParam : RECORD_PAGE_SIZES[0];
  const from = period === "all" ? undefined : new Date(openedAt - Number(period) * 86_400_000).toISOString();

  const list = useLedger(kind, {
    page,
    pageSize,
    search: search.value || undefined,
    type: type === ALL ? undefined : type,
    source: !adjustments && source !== ALL ? (source as LedgerSource) : undefined,
    reasonCode: adjustments && reason !== ALL ? (reason as LedgerEntry["reasonCode"] & string) : undefined,
    locationId: locationId === ALL ? undefined : locationId,
    from,
  });

  const set = (patch: Record<string, string | null>) => update({ ...patch, page: null });
  const filtered = !!search.value || type !== ALL || source !== ALL || reason !== ALL || locationId !== ALL;
  const clear = () => {
    search.setText("");
    update({ q: null, type: null, source: null, reason: null, location: null, page: null });
  };

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={title} description={description} action={actions} />

      <div className="flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-center">
        <CatalogSearch
          value={search.text}
          onChange={search.setText}
          placeholder="Search item or SKU"
          label="Search movements"
        />
        <div className="flex flex-wrap items-center gap-2">
          <Filter
            label="Type"
            value={type}
            onChange={(v) => set({ type: v === ALL ? null : v })}
            items={[
              { value: ALL, label: "All types" },
              ...typeOptions.map((t) => ({ value: t, label: MOVEMENT_LABELS[t] })),
            ]}
          />
          {adjustments ? (
            <Filter
              label="Reason"
              value={reason}
              onChange={(v) => set({ reason: v === ALL ? null : v })}
              items={[
                { value: ALL, label: "All reasons" },
                ...REASON_CODES.map((r) => ({ value: r.value, label: r.label })),
              ]}
            />
          ) : (
            <Filter
              label="Source"
              value={source}
              onChange={(v) => set({ source: v === ALL ? null : v })}
              items={[{ value: ALL, label: "All sources" }, ...SOURCES]}
            />
          )}
          {locations.length > 1 && (
            <Filter
              label="Location"
              value={locationId}
              onChange={(v) => set({ location: v === ALL ? null : v })}
              items={[
                { value: ALL, label: "All locations" },
                ...locations.map((l) => ({ value: l.id, label: l.name })),
              ]}
            />
          )}
          <Filter
            label="Period"
            value={period}
            onChange={(v) => set({ period: v === "30" ? null : v })}
            items={[...PERIODS]}
          />
          {filtered && (
            <Button variant="ghost" onClick={clear} className="text-muted-foreground">
              <X data-icon="inline-start" /> Clear filters
            </Button>
          )}
        </div>
      </div>

      <RecordsResults
        query={list}
        noun={adjustments ? "adjustments" : "movements"}
        filtered={filtered}
        search={search.value}
        onClear={clear}
        page={page}
        pageSize={pageSize}
        onPage={(p) => update({ page: p > 1 ? p : null }, { push: true })}
        onPageSize={(size) => update({ size: size === RECORD_PAGE_SIZES[0] ? null : size, page: null })}
        hrefForPage={(p) => {
          const next = new URLSearchParams(searchParams.toString());
          if (p > 1) next.set("page", String(p));
          else next.delete("page");
          return `?${next.toString()}`;
        }}
        empty={
          <RecordsEmpty
            icon={<History />}
            title={adjustments ? "No adjustments in this period" : "No stock movements in this period"}
            description={
              adjustments
                ? "Counts, corrections and waste show up here, with who made them and why."
                : "Every delivery, sale, return, transfer and correction shows up here."
            }
          />
        }
      >
        {(rows) => <LedgerRows rows={rows} adjustments={adjustments} canViewCost={canViewCost} />}
      </RecordsResults>
    </div>
  );
}

function LedgerRows({
  rows,
  adjustments,
  canViewCost,
}: {
  rows: LedgerEntry[];
  adjustments: boolean;
  canViewCost: boolean;
}) {
  const qty = (e: LedgerEntry) => (
    <span className={cn("tabular-nums", e.quantity.startsWith("-") ? "text-destructive" : "text-success")}>
      {e.quantity.startsWith("-") ? e.quantity : `+${e.quantity}`} {e.item.unit}
    </span>
  );
  const why = (e: LedgerEntry) =>
    e.source ? (
      <Link href={sourceHref(e.source)} className="underline-offset-4 hover:underline">
        {e.source.label}
      </Link>
    ) : (
      <span className="flex flex-wrap items-center gap-1.5">
        {e.reasonCode && <Badge variant="outline">{reasonLabel(e.reasonCode)}</Badge>}
        <span className="text-muted-foreground">{e.reason ?? "—"}</span>
      </span>
    );

  return (
    <>
      {/* Phones and tablets: cards. */}
      <ul className="flex flex-col divide-y overflow-hidden rounded-2xl border bg-card lg:hidden">
        {rows.map((e) => (
          <li key={e.id} className="flex flex-col gap-1.5 px-4 py-3 text-sm">
            <div className="flex items-start justify-between gap-3">
              <span className="min-w-0 truncate font-medium">{e.item.label}</span>
              {qty(e)}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <MovementTypeBadge type={e.type} />
              <span>{when(e.createdAt)}</span>
              <span>· {e.location.name}</span>
              <span>· {e.createdBy.name}</span>
            </div>
            <div className="text-xs">{why(e)}</div>
          </li>
        ))}
      </ul>

      {/* lg and up: a table. */}
      <div className="hidden overflow-hidden rounded-2xl border bg-card lg:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>When</TableHead>
              <TableHead>Item</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="text-right">Change</TableHead>
              <TableHead className="text-right">After</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>{adjustments ? "Reason" : "Source / reason"}</TableHead>
              <TableHead>By</TableHead>
              {canViewCost && <TableHead className="text-right">Value</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((e) => (
              <TableRow key={e.id}>
                <TableCell className="whitespace-nowrap text-muted-foreground tabular-nums">
                  {when(e.createdAt)}
                </TableCell>
                <TableCell className="max-w-56 truncate font-medium">{e.item.label}</TableCell>
                <TableCell>
                  <MovementTypeBadge type={e.type} />
                </TableCell>
                <TableCell className="text-right">{qty(e)}</TableCell>
                <TableCell className="text-right text-muted-foreground tabular-nums">{e.balance}</TableCell>
                <TableCell className="whitespace-nowrap">{e.location.name}</TableCell>
                <TableCell className="max-w-72">{why(e)}</TableCell>
                <TableCell className="whitespace-nowrap">
                  {e.createdBy.name}
                  {e.approvedBy && (
                    <span className="block text-xs text-muted-foreground">approved by {e.approvedBy}</span>
                  )}
                </TableCell>
                {canViewCost && (
                  <TableCell className="text-right tabular-nums">
                    {e.value === null || e.value === undefined ? "—" : formatCentavos(e.value)}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}

function Filter({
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
    <Select items={items} value={value} onValueChange={(next) => next && onChange(next)}>
      <SelectTrigger aria-label={label} className={cn("w-40", value !== ALL && value !== "30" && "border-ring")}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
