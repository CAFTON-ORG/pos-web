"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PackageCheck, PackageX, RotateCcw, Undo2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/shared/page-header";
import { ListPagination } from "@/components/shared/list-pagination";
import { useRequireRole } from "@/features/auth/hooks/use-require-role";
import { useEmployees } from "@/features/employees/hooks/use-employees";
import { useMyLocations } from "@/features/locations/hooks/use-locations";
import { formatCentavos, formatDateTime } from "@/features/products/lib/format";
import { useReceiptPrinter } from "@/features/receipts/hooks/use-receipt-printer";
import {
  DISPOSITION_LABELS,
  formatReceiptNo,
  itemName,
  PAYMENT_LABELS,
  REFUND_REASON_LABELS,
  type RefundReason,
  type ReturnDisposition,
} from "@/features/register/types";
import { ALL, Choice } from "@/features/purchasing/components/purchasing-ui";
import { pageFrom, pick, useUrlState } from "@/hooks/use-url-state";
import { ApiError } from "@/lib/api/client";
import { useSale, useSalesReturns } from "../hooks/use-sales";
import { ReceiptLookup } from "./receipt-lookup";
import { RefundSaleDialog } from "./refund-sale-dialog";
import { SaleSheet } from "./sale-sheet";

const PERIODS = [
  { value: "today", label: "Today", days: 1 },
  { value: "week", label: "Last 7 days", days: 7 },
  { value: "month", label: "Last 30 days", days: 30 },
  { value: "quarter", label: "Last 90 days", days: 90 },
  { value: "all", label: "All time", days: null },
] as const;
type Period = (typeof PERIODS)[number]["value"];
const DEFAULT_PERIOD: Period = "month";
const PAGE_SIZES = [20, 50, 100] as const;

const REASON_ITEMS = [
  { value: ALL, label: "Any reason" },
  ...(Object.keys(REFUND_REASON_LABELS) as RefundReason[]).map((r) => ({ value: r, label: REFUND_REASON_LABELS[r] })),
];
const DISPOSITION_ITEMS = [
  { value: ALL, label: "Any handling" },
  ...(Object.keys(DISPOSITION_LABELS) as ReturnDisposition[]).map((d) => ({ value: d, label: DISPOSITION_LABELS[d] })),
];

/** "3", "1.5": units added up across items, for the totals. */
const units = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(3).replace(/0+$/, ""));

/** Local midnight `days - 1` days ago, as pos-api takes it. */
function since(days: number) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (days - 1));
  return start.toISOString();
}

/**
 * Sales → Sales Returns (admin only): every return across sales, with why it
 * came back and what happened to the goods, and where new returns start.
 * Scan or type the receipt number to process one; it opens the same refund
 * dialog as a sale's sheet. Filters, the page and the open receipt live in
 * the URL.
 */
export function SalesReturnsView() {
  const { allowed } = useRequireRole("ADMIN");
  const { get, update } = useUrlState();
  const searchParams = useSearchParams();
  const { data: locations = [] } = useMyLocations();
  const { data: employees } = useEmployees({ pageSize: 100 }, allowed);
  const printer = useReceiptPrinter();

  const period = pick(
    get("range"),
    PERIODS.map((p) => p.value),
    DEFAULT_PERIOD,
  );
  const reason = pick(get("reason"), [ALL, ...(Object.keys(REFUND_REASON_LABELS) as RefundReason[])], ALL);
  const disposition = pick(get("handling"), [ALL, ...(Object.keys(DISPOSITION_LABELS) as ReturnDisposition[])], ALL);
  const cashier = get("cashier") ?? ALL;
  const location = locations.some((l) => l.id === get("location")) ? get("location")! : ALL;
  const page = pageFrom(get("page"));
  const size = Number(get("size"));
  const pageSize = (PAGE_SIZES as readonly number[]).includes(size) ? size : PAGE_SIZES[0];
  const openSaleId = get("sale");

  // Worked out once per filter change, so "today" doesn't move under an open page.
  const days = PERIODS.find((p) => p.value === period)?.days ?? null;
  const from = useMemo(() => (days ? since(days) : undefined), [days]);
  const list = useSalesReturns({
    page,
    pageSize,
    from,
    reasonCode: reason === ALL ? undefined : reason,
    disposition: disposition === ALL ? undefined : disposition,
    cashierId: cashier === ALL ? undefined : cashier,
    locationId: location === ALL ? undefined : location,
  });

  // A new return: the receipt is looked up, then the refund dialog opens on it.
  const [returningId, setReturningId] = useState<string | null>(null);
  const [lookupOpen, setLookupOpen] = useState(false);
  const returning = useSale(returningId);

  if (!allowed) return null;

  const filter = (patch: Record<string, string | null>) => update({ ...patch, page: null });
  const hrefWith = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    const query = next.toString();
    return query ? `?${query}` : "?";
  };
  const cashierItems = [
    { value: ALL, label: "Any cashier" },
    ...(employees?.items ?? []).map((e) => ({ value: e.id, label: e.name || e.email })),
  ];
  const data = list.data;
  const filtered = reason !== ALL || disposition !== ALL || cashier !== ALL || location !== ALL;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Sales Returns"
        description="What came back, why, and whether it went back on the shelf."
        action={
          <Button onClick={() => setLookupOpen(true)}>
            <Undo2 data-icon="inline-start" />
            New return
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <Choice
          label="Period"
          value={period}
          onChange={(v) => filter({ range: v === DEFAULT_PERIOD ? null : v })}
          items={PERIODS.map((p) => ({ value: p.value, label: p.label }))}
        />
        <Choice
          label="Reason"
          value={reason}
          onChange={(v) => filter({ reason: v === ALL ? null : v })}
          items={REASON_ITEMS}
        />
        <Choice
          label="Handling"
          value={disposition}
          onChange={(v) => filter({ handling: v === ALL ? null : v })}
          items={DISPOSITION_ITEMS}
        />
        <Choice
          label="Cashier"
          value={cashier}
          onChange={(v) => filter({ cashier: v === ALL ? null : v })}
          items={cashierItems}
        />
        {locations.length > 1 && (
          <Choice
            label="Location"
            value={location}
            onChange={(v) => filter({ location: v === ALL ? null : v })}
            items={[{ value: ALL, label: "All locations" }, ...locations.map((l) => ({ value: l.id, label: l.name }))]}
          />
        )}
      </div>

      {data && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Refunded" value={formatCentavos(data.totals.amount)} detail={`${data.totals.returns} returns`} />
          <Stat
            label="Back in stock"
            value={units(data.totals.restocked)}
            detail="units restocked"
            icon={PackageCheck}
          />
          <Stat
            label="Written off"
            value={units(data.totals.damaged)}
            detail="units came back damaged"
            icon={PackageX}
          />
          <Stat label="Not returned" value={units(data.totals.notReturned)} detail="units kept by the customer" />
        </div>
      )}

      {list.isLoading ? (
        <div className="flex flex-col gap-2" aria-busy aria-label="Loading returns">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : list.isError && !data ? (
        <p className="text-sm text-destructive">
          {list.error instanceof ApiError ? list.error.message : "Couldn't load returns. Try again."}
        </p>
      ) : !data || data.items.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <RotateCcw />
            </EmptyMedia>
            <EmptyTitle>{filtered ? "No returns match these filters" : "No returns in this period"}</EmptyTitle>
            <EmptyDescription>
              Returns made here or from a sale&apos;s receipt show up in this list. Start one with New return.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div
          className="flex flex-col gap-4"
          style={{ opacity: list.isPlaceholderData ? 0.6 : 1, transition: "opacity 150ms" }}
        >
          <div className="overflow-x-auto rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>When</TableHead>
                  <TableHead>Receipt</TableHead>
                  <TableHead className="hidden md:table-cell">Customer</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead className="text-right">Refunded</TableHead>
                  <TableHead className="hidden sm:table-cell">Reason</TableHead>
                  <TableHead className="hidden lg:table-cell">Processed by</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDateTime(r.createdAt)}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="link"
                        size="sm"
                        className="h-auto px-0 tabular-nums"
                        nativeButton={false}
                        render={<a href={hrefWith({ sale: r.sale.id })} />}
                        onClick={(event) => {
                          event.preventDefault();
                          update({ sale: r.sale.id }, { push: true });
                        }}
                      >
                        #{formatReceiptNo(r.sale.receiptNo)}
                      </Button>
                    </TableCell>
                    <TableCell className="hidden max-w-40 truncate md:table-cell">
                      {r.sale.customer?.name ?? <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="max-w-72">
                      <ul className="flex flex-col gap-0.5">
                        {r.items.map((i) => (
                          <li key={i.saleItemId} className="flex flex-wrap items-center gap-1.5 text-sm">
                            <span className="truncate">
                              {i.quantity}
                              {i.unitSymbol === "pc" ? "×" : ` ${i.unitSymbol}`}{" "}
                              {itemName(i.productName, i.variantName)}
                            </span>
                            <Badge
                              variant={
                                i.disposition === "RESTOCK"
                                  ? "outline"
                                  : i.disposition === "DAMAGED"
                                    ? "destructive"
                                    : "secondary"
                              }
                            >
                              {DISPOSITION_LABELS[i.disposition]}
                            </Badge>
                          </li>
                        ))}
                      </ul>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      <div className="font-medium">{formatCentavos(r.amount)}</div>
                      <div className="text-xs text-muted-foreground">{PAYMENT_LABELS[r.method]}</div>
                    </TableCell>
                    <TableCell className="hidden max-w-48 sm:table-cell">
                      <div>{REFUND_REASON_LABELS[r.reasonCode]}</div>
                      {r.note && <div className="truncate text-xs text-muted-foreground">{r.note}</div>}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">{r.processedBy.name}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <ListPagination
            page={page}
            pageSize={pageSize}
            total={data.total}
            pageSizes={PAGE_SIZES}
            sizeLabel="Returns per page"
            hrefFor={(p) => hrefWith({ page: p > 1 ? String(p) : null })}
            onPage={(p) => update({ page: p > 1 ? String(p) : null }, { push: true })}
            onPageSize={(s) => update({ size: s === PAGE_SIZES[0] ? null : String(s), page: null })}
          />
        </div>
      )}

      {/* New return: find the receipt (typed, or scanned off its barcode). */}
      <Dialog open={lookupOpen} onOpenChange={setLookupOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New return</DialogTitle>
            <DialogDescription>
              Scan the receipt&apos;s barcode or type its number. Any day&apos;s receipt works.
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <ReceiptLookup
              isAdmin
              onFound={(id) => {
                setLookupOpen(false);
                setReturningId(id);
              }}
            />
          </DialogBody>
        </DialogContent>
      </Dialog>
      <RefundSaleDialog
        key={returning.data ? `return-${returning.data.id}-${returning.data.refunds.length}` : "return-closed"}
        sale={returningId && returning.data ? returning.data : null}
        onOpenChange={(open) => !open && setReturningId(null)}
        onPrint={(updated) => printer.print(updated, { reprint: true })}
      />
      {/* A receipt picked from the list: the same sheet as Sales Transactions. */}
      <SaleSheet
        id={openSaleId}
        siblings={data?.items.map((r) => r.sale.id) ?? []}
        onNavigate={(id) => update({ sale: id }, { push: !!id })}
      />
      {printer.printArea}
    </div>
  );
}

function Stat({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string;
  value: string;
  detail: string;
  icon?: typeof PackageCheck;
}) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardDescription className="flex items-center gap-1.5">
          {Icon && <Icon className="size-3.5" />}
          {label}
        </CardDescription>
        <CardTitle className="text-xl tabular-nums">{value}</CardTitle>
        <CardDescription className="text-xs">{detail}</CardDescription>
      </CardHeader>
    </Card>
  );
}
