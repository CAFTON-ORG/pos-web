"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Ban, ChevronLeft, ChevronRight, Printer, ReceiptText, ScanBarcode, Undo2 } from "lucide-react";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { ApiError } from "@/lib/api/client";
import { useSession } from "@/features/auth/hooks/use-session";
import { salesService } from "@/features/register/services/sales.service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { PageHeader } from "@/components/shared/page-header";
import { useMe } from "@/features/auth/hooks/use-me";
import { useStoreSettings } from "@/features/products/hooks/use-store-settings";
import { formatCentavos, formatDateTime } from "@/features/products/lib/format";
import { Receipt } from "@/features/receipts/components/receipt";
import { useReceiptPrinter } from "@/features/receipts/hooks/use-receipt-printer";
import { usePrinterPrefs } from "@/features/receipts/lib/printer-prefs";
import {
  formatReceiptNo,
  PAYMENT_LABELS,
  STATUS_LABELS,
  type Sale,
  type SaleStatus,
  type SaleSummary,
} from "@/features/register/types";
import type { SalesPageRange } from "@/features/analytics/types";
import { pick, useUrlState } from "@/hooks/use-url-state";
import { useSale, useSales } from "../hooks/use-sales";
import { RefundSaleDialog } from "./refund-sale-dialog";
import { VoidSaleDialog } from "./void-sale-dialog";

type Range = SalesPageRange;

/** The periods, in order, with how many days each covers (today included). */
const RANGES: { value: Range; label: string; days?: number; empty: string }[] = [
  { value: "today", label: "Today", days: 1, empty: "today" },
  { value: "week", label: "7 days", days: 7, empty: "in the last 7 days" },
  { value: "month", label: "30 days", days: 30, empty: "in the last 30 days" },
  { value: "quarter", label: "90 days", days: 90, empty: "in the last 90 days" },
  { value: "all", label: "All time", empty: "yet" },
];

/** Start of today (local time), or of the first day of the period. */
function rangeStart(range: Range) {
  const days = RANGES.find((r) => r.value === range)?.days;
  if (!days) return undefined;
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (days - 1));
  return start.toISOString();
}

const STATUS_ITEMS = [
  { value: "ALL", label: "All statuses" },
  ...(Object.keys(STATUS_LABELS) as SaleStatus[]).map((s) => ({ value: s, label: STATUS_LABELS[s] })),
];

/** Past sales: find one, see its receipt, print it again. Employees see their own. */
export function SalesView() {
  const { data: me } = useMe();
  const isAdmin = me?.role === "ADMIN";
  // A link (e.g. a dashboard card) can open a period with `?range=`.
  const { get } = useUrlState();
  const [range, setRange] = useState<Range>(() =>
    pick(
      get("range"),
      RANGES.map((r) => r.value),
      "today",
    ),
  );
  const [status, setStatus] = useState<SaleStatus | "ALL">("ALL");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);

  const { data, isLoading } = useSales({
    page,
    from: rangeStart(range),
    status: status === "ALL" ? undefined : status,
  });
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div>
      <PageHeader
        title="Sales"
        description={isAdmin ? "Every sale, newest first. Open one to see or reprint its receipt." : "Your sales, newest first."}
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <ToggleGroup
          variant="outline"
          spacing={0}
          value={[range]}
          onValueChange={(value) => {
            if (!value[0]) return;
            setRange(value[0] as Range);
            setPage(1);
          }}
          aria-label="Period"
        >
          {RANGES.map((r) => (
            <ToggleGroupItem key={r.value} value={r.value} className="px-3">
              {r.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <Select
          items={STATUS_ITEMS}
          value={status}
          onValueChange={(value) => {
            if (!value) return;
            setStatus(value as SaleStatus | "ALL");
            setPage(1);
          }}
        >
          <SelectTrigger className="w-40" aria-label="Status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {STATUS_ITEMS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        <ReceiptLookup isAdmin={isAdmin} onFound={setOpenId} />
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ReceiptText />
            </EmptyMedia>
            <EmptyTitle>No sales {RANGES.find((r) => r.value === range)?.empty}</EmptyTitle>
            <EmptyDescription>Sales rung up on the Register show here.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Receipt</TableHead>
                  <TableHead>When</TableHead>
                  {isAdmin && <TableHead>Cashier</TableHead>}
                  <TableHead className="hidden sm:table-cell">Paid by</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((sale) => (
                  <SaleRow key={sale.id} sale={sale} showCashier={isAdmin} onOpen={() => setOpenId(sale.id)} />
                ))}
              </TableBody>
            </Table>
          </div>
          {pages > 1 && (
            <div className="mt-3 flex items-center justify-end gap-2 text-sm text-muted-foreground">
              <Button size="icon-sm" variant="outline" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                <ChevronLeft />
              </Button>
              Page {page} of {pages}
              <Button size="icon-sm" variant="outline" aria-label="Next page" disabled={page >= pages} onClick={() => setPage(page + 1)}>
                <ChevronRight />
              </Button>
            </div>
          )}
        </>
      )}

      <SaleSheet id={openId} onOpenChange={(open) => !open && setOpenId(null)} />
    </div>
  );
}

/**
 * Finds a sale by its receipt number: typed, or scanned off the receipt's
 * barcode (a USB scanner types the digits and presses Enter). Ignores the
 * period and status filters, since a returned receipt can be from any day.
 */
function ReceiptLookup({ isAdmin, onFound }: { isAdmin: boolean; onFound: (id: string) => void }) {
  const { data: session } = useSession();
  const [value, setValue] = useState("");
  const [looking, setLooking] = useState(false);

  async function lookUp() {
    const receiptNo = value.trim().replace(/^#/, "");
    if (!receiptNo || looking) return;
    if (!/^\d+$/.test(receiptNo)) {
      toast.error("Receipt numbers are digits only, like 000123.");
      return;
    }
    setLooking(true);
    try {
      const sale = await salesService.getByReceiptNo(session!.accessToken, receiptNo);
      onFound(sale.id);
      setValue("");
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        toast.error(`No receipt #${receiptNo.padStart(6, "0")}${isAdmin ? "" : " among your sales"}.`);
      } else {
        toast.error(error instanceof ApiError ? error.message : "Couldn't look that up. Check your connection.");
      }
    } finally {
      setLooking(false);
    }
  }

  return (
    <InputGroup className="w-full sm:ml-auto sm:w-64">
      <InputGroupInput
        value={value}
        inputMode="numeric"
        placeholder="Scan or type a receipt no."
        aria-label="Find a receipt by number"
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            void lookUp();
          }
        }}
      />
      <InputGroupAddon>
        <ScanBarcode />
      </InputGroupAddon>
    </InputGroup>
  );
}

function SaleRow({ sale, showCashier, onOpen }: { sale: SaleSummary; showCashier: boolean; onOpen: () => void }) {
  return (
    <TableRow className="cursor-pointer" onClick={onOpen}>
      <TableCell className="font-medium tabular-nums">
        <Button variant="link" size="sm" className="h-auto p-0 text-foreground" onClick={onOpen}>
          #{formatReceiptNo(sale.receiptNo)}
        </Button>
      </TableCell>
      <TableCell className="text-muted-foreground">{formatDateTime(sale.createdAt)}</TableCell>
      {showCashier && <TableCell>{sale.cashier.name}</TableCell>}
      <TableCell className="hidden text-muted-foreground sm:table-cell">
        {sale.paymentMethods.map((m) => PAYMENT_LABELS[m]).join(" + ")}
      </TableCell>
      <TableCell>
        {sale.status === "COMPLETED" ? (
          <span className="text-muted-foreground">{STATUS_LABELS[sale.status]}</span>
        ) : (
          <Badge variant={sale.status === "VOIDED" ? "destructive" : "secondary"}>{STATUS_LABELS[sale.status]}</Badge>
        )}
      </TableCell>
      <TableCell className="text-right font-medium tabular-nums">{formatCentavos(sale.total)}</TableCell>
    </TableRow>
  );
}

/** One sale's receipt, as it prints, with Reprint — and for admins, Void and Refund. */
function SaleSheet({ id, onOpenChange }: { id: string | null; onOpenChange: (open: boolean) => void }) {
  const { data: sale, isLoading } = useSale(id);
  const { data: settings } = useStoreSettings();
  const { data: me } = useMe();
  const { paperWidth } = usePrinterPrefs();
  const printer = useReceiptPrinter();
  const [voiding, setVoiding] = useState(false);
  const [refunding, setRefunding] = useState(false);
  const isAdmin = me?.role === "ADMIN";
  const canVoid = isAdmin && sale?.status === "COMPLETED";
  const canRefund = isAdmin && (sale?.status === "COMPLETED" || sale?.status === "PARTIALLY_REFUNDED");

  /** Say what to hand back, and offer the updated receipt. */
  function changed(updated: Sale, message: string) {
    toast.success(message, {
      action: { label: "Print receipt", onClick: () => printer.print(updated, { reprint: true }) },
    });
  }

  return (
    <Sheet open={!!id} onOpenChange={onOpenChange}>
      <SheetContent className="data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle>{sale ? `Receipt #${formatReceiptNo(sale.receiptNo)}` : "Receipt"}</SheetTitle>
          <SheetDescription>{sale ? `${formatDateTime(sale.createdAt)} · ${sale.cashier.name}` : " "}</SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto bg-muted p-4">
          {isLoading || !sale || !settings ? (
            <Skeleton className="mx-auto h-96 w-[72mm]" />
          ) : (
            <Receipt sale={sale} store={settings.store} paperWidth={paperWidth} className="mx-auto p-3 shadow-sm" />
          )}
        </div>
        <SheetFooter className="border-t">
          {(canVoid || canRefund) && (
            <div className="flex gap-2">
              {canRefund && (
                <Button variant="outline" className="flex-1" onClick={() => setRefunding(true)}>
                  <Undo2 data-icon="inline-start" />
                  Refund
                </Button>
              )}
              {canVoid && (
                <Button variant="outline" className="flex-1 text-destructive" onClick={() => setVoiding(true)}>
                  <Ban data-icon="inline-start" />
                  Void
                </Button>
              )}
            </div>
          )}
          <Button disabled={!sale || !printer.ready} onClick={() => sale && printer.print(sale, { reprint: true })}>
            <Printer data-icon="inline-start" />
            Reprint
          </Button>
        </SheetFooter>
        {printer.printArea}
      </SheetContent>

      <VoidSaleDialog
        key={voiding ? `void-${sale?.id}` : "void-closed"}
        sale={voiding && sale ? sale : null}
        onVoided={(updated) => {
          setVoiding(false);
          changed(updated, `Voided. Give back ${formatCentavos(updated.total)}.`);
        }}
        onOpenChange={setVoiding}
      />
      <RefundSaleDialog
        key={refunding ? `refund-${sale?.id}-${sale?.refunds.length}` : "refund-closed"}
        sale={refunding && sale ? sale : null}
        onRefunded={(updated, amount) => {
          setRefunding(false);
          changed(updated, `Refunded. Give back ${formatCentavos(amount)}.`);
        }}
        onOpenChange={setRefunding}
      />
    </Sheet>
  );
}
