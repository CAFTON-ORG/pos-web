"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Ban, Check, ChevronLeft, ChevronRight, Copy, Printer, ReceiptText, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useMe } from "@/features/auth/hooks/use-me";
import { useStoreSettings } from "@/features/products/hooks/use-store-settings";
import { formatCentavos, formatDateTime } from "@/features/products/lib/format";
import { Receipt } from "@/features/receipts/components/receipt";
import { useReceiptPrinter } from "@/features/receipts/hooks/use-receipt-printer";
import { usePrinterPrefs } from "@/features/receipts/lib/printer-prefs";
import {
  DISPOSITION_LABELS,
  formatReceiptNo,
  PAYMENT_LABELS,
  REFUND_REASON_LABELS,
  type ReturnDisposition,
  type Sale,
} from "@/features/register/types";
import { DURATION, EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useSale } from "../hooks/use-sales";
import { PaymentIcons, StatusBadge } from "./sales-list";
import { RefundSaleDialog } from "./refund-sale-dialog";
import { VoidSaleDialog } from "./void-sale-dialog";

/** Arrow keys shouldn't steal from a field (or a dialog's field). */
function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  return !!el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));
}

/**
 * One sale: a summary on top (total, status, payment, items), what happened
 * to it (sold, refunds, void), then the receipt as it prints. Previous/Next
 * (and ← →) step through the list without closing. Reprint is the main
 * action; admins also get Refund and Void, with the reason when they don't
 * apply. After a refund or void everything updates in place.
 */
export function SaleSheet({
  id,
  siblings,
  onNavigate,
}: {
  id: string | null;
  /** The ids in the list on screen, in order, for Previous/Next. */
  siblings: string[];
  onNavigate: (id: string | null) => void;
}) {
  const { data: sale, isLoading } = useSale(id);
  const { data: settings } = useStoreSettings();
  const { data: me } = useMe();
  const { paperWidth } = usePrinterPrefs();
  const printer = useReceiptPrinter();
  const [voiding, setVoiding] = useState(false);
  const [refunding, setRefunding] = useState(false);
  // Which way the content slides: +1 to the next (older) sale, -1 back.
  const [direction, setDirection] = useState(0);
  const isAdmin = me?.role === "ADMIN";

  const index = id ? siblings.indexOf(id) : -1;
  const prevId = index > 0 ? siblings[index - 1] : null;
  const nextId = index >= 0 && index < siblings.length - 1 ? siblings[index + 1] : null;
  const step = (target: string | null, dir: number) => {
    if (!target) return;
    setDirection(dir);
    onNavigate(target);
  };

  useEffect(() => {
    if (!id) return;
    function onKey(event: KeyboardEvent) {
      if (voiding || refunding || isTyping(event.target)) return;
      if (event.key === "ArrowLeft") step(prevId, -1);
      if (event.key === "ArrowRight") step(nextId, 1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const voidBlock = !sale
    ? "Loading…"
    : sale.status === "VOIDED"
      ? "Already voided."
      : sale.status !== "COMPLETED"
        ? "Only a sale with no refunds can be voided."
        : null;
  const refundBlock = !sale
    ? "Loading…"
    : sale.status === "VOIDED"
      ? "A voided sale can't be refunded."
      : sale.status === "REFUNDED"
        ? "Everything on it has been refunded."
        : null;

  return (
    <Sheet open={!!id} onOpenChange={(open) => !open && onNavigate(null)}>
      <SheetContent className="data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        <SheetHeader className="border-b">
          <div className="flex items-center justify-between gap-2 pr-8">
            <SheetTitle className="flex items-center gap-1">
              {sale ? `Receipt #${formatReceiptNo(sale.receiptNo)}` : "Receipt"}
              {sale && <CopyReceiptNo receiptNo={formatReceiptNo(sale.receiptNo)} />}
            </SheetTitle>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Previous sale"
                title="Previous sale (←)"
                disabled={!prevId}
                onClick={() => step(prevId, -1)}
              >
                <ChevronLeft />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Next sale"
                title="Next sale (→)"
                disabled={!nextId}
                onClick={() => step(nextId, 1)}
              >
                <ChevronRight />
              </Button>
            </div>
          </div>
          <SheetDescription>
            {sale ? `${formatDateTime(sale.createdAt)} · ${sale.cashier.name}` : " "}
            <span className="ml-2 hidden sm:inline">
              <Kbd>←</Kbd> <Kbd>→</Kbd>
            </span>
          </SheetDescription>
        </SheetHeader>

        <div className="relative flex-1 overflow-x-hidden overflow-y-auto">
          <AnimatePresence mode="popLayout" initial={false} custom={direction}>
            <motion.div
              key={id ?? "none"}
              custom={direction}
              variants={{
                enter: (dir: number) => ({ opacity: 0, x: dir * 32 }),
                center: { opacity: 1, x: 0 },
                exit: (dir: number) => ({ opacity: 0, x: dir * -32 }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: DURATION.base, ease: EASE }}
              className="flex flex-col"
            >
              {isLoading || !sale || !settings ? (
                <SheetSkeleton />
              ) : (
                <>
                  <SaleSummaryHeader sale={sale} />
                  <SaleHistory sale={sale} />
                  <div className="bg-muted p-4">
                    {/* Out of the printer: the paper slides up into view. */}
                    <motion.div
                      initial={{ opacity: 0, y: 24 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.35, ease: EASE, delay: 0.05 }}
                    >
                      <Receipt sale={sale} store={settings.store} paperWidth={paperWidth} className="mx-auto p-3 shadow-sm" />
                    </motion.div>
                  </div>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <SheetFooter className="border-t">
          {isAdmin && (
            <div className="flex gap-2">
              <Blocked reason={refundBlock}>
                <Button variant="outline" className="w-full" disabled={!!refundBlock} onClick={() => setRefunding(true)}>
                  <Undo2 data-icon="inline-start" />
                  Refund
                </Button>
              </Blocked>
              <Blocked reason={voidBlock}>
                <Button
                  variant="outline"
                  className="w-full text-destructive"
                  disabled={!!voidBlock}
                  onClick={() => setVoiding(true)}
                >
                  <Ban data-icon="inline-start" />
                  Void
                </Button>
              </Blocked>
            </div>
          )}
          <ReprintButton disabled={!sale || !printer.ready} onPrint={() => sale && printer.print(sale, { reprint: true })} />
        </SheetFooter>
        {printer.printArea}
      </SheetContent>

      <VoidSaleDialog
        key={voiding ? `void-${sale?.id}` : "void-closed"}
        sale={voiding && sale ? sale : null}
        onOpenChange={setVoiding}
        onPrint={(updated) => printer.print(updated, { reprint: true })}
      />
      <RefundSaleDialog
        key={refunding ? `refund-${sale?.id}-${sale?.refunds.length}` : "refund-closed"}
        sale={refunding && sale ? sale : null}
        onOpenChange={setRefunding}
        onPrint={(updated) => printer.print(updated, { reprint: true })}
      />
    </Sheet>
  );
}

/** A disabled action, with why, on hover or focus. */
function Blocked({ reason, children }: { reason: string | null; children: ReactNode }) {
  if (!reason) return <div className="flex-1">{children}</div>;
  return (
    <Tooltip>
      <TooltipTrigger render={<div tabIndex={0} className="flex-1 rounded-2xl" aria-label={reason} />}>
        {children}
      </TooltipTrigger>
      <TooltipContent>{reason}</TooltipContent>
    </Tooltip>
  );
}

function SaleSummaryHeader({ sale }: { sale: Sale }) {
  const refunded = sale.refunds.reduce((sum, r) => sum + r.amount, 0);
  return (
    <div className="flex flex-col gap-2 border-b px-4 py-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col">
          <span
            className={cn(
              "text-3xl font-semibold tracking-tight tabular-nums",
              sale.status === "VOIDED" && "text-muted-foreground line-through",
            )}
          >
            {formatCentavos(sale.total)}
          </span>
          {refunded > 0 && (
            <span className="text-sm text-muted-foreground tabular-nums">
              {formatCentavos(refunded)} refunded · {formatCentavos(sale.total - refunded)} kept
            </span>
          )}
        </div>
        <StatusBadge status={sale.status} />
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
        <PaymentIcons methods={[...new Set(sale.payments.map((p) => p.method))]} />
        <span>{sale.payments.map((p) => PAYMENT_LABELS[p.method]).join(" + ")}</span>
        <span>·</span>
        <span>
          {sale.items.length} {sale.items.length === 1 ? "item" : "items"}
        </span>
        {sale.customer && (
          <>
            <span>·</span>
            <span className="truncate">{sale.customer.name}</span>
          </>
        )}
        {sale.location && (
          <>
            <span>·</span>
            <span className="truncate">{sale.location.name}</span>
          </>
        )}
      </div>
      {/* A split payment, line by line: what each method took (and its reference), then the change. */}
      {(sale.payments.length > 1 || sale.payments.some((p) => p.reference)) && (
        <dl className="mt-1 flex flex-col gap-0.5 rounded-xl bg-muted/50 px-3 py-2 text-sm">
          {sale.payments.map((p, i) => (
            <div key={i} className="flex justify-between gap-3">
              <dt className="truncate text-muted-foreground">
                {PAYMENT_LABELS[p.method]}
                {p.reference && ` · #${p.reference}`}
              </dt>
              <dd className="tabular-nums">{formatCentavos(p.amount)}</dd>
            </div>
          ))}
          {sale.change > 0 && (
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Change</dt>
              <dd className="tabular-nums">−{formatCentavos(sale.change)}</dd>
            </div>
          )}
        </dl>
      )}
    </div>
  );
}

/** "Defective: leaking · 1 restocked, 1 damaged". */
function refundDetail(refund: Sale["refunds"][number]) {
  const why = refund.reasonCode && refund.reasonCode !== "OTHER" ? REFUND_REASON_LABELS[refund.reasonCode] : null;
  const reason = [why, refund.reason].filter(Boolean).join(": ") || "No reason given";
  const counts = new Map<ReturnDisposition, number>();
  for (const item of refund.items) {
    const d = item.disposition ?? "RESTOCK";
    counts.set(d, (counts.get(d) ?? 0) + 1);
  }
  const handled = [...counts].map(([d, n]) => `${n} ${DISPOSITION_LABELS[d].toLowerCase()}`).join(", ");
  return `${reason} · ${handled}`;
}

type HistoryEntry = { key: string; icon: typeof ReceiptText; title: string; detail: string; at: string; tone?: "danger" };

/** Sold → refunds → void, oldest first. */
function SaleHistory({ sale }: { sale: Sale }) {
  const entries: HistoryEntry[] = [
    {
      key: "sold",
      icon: ReceiptText,
      title: `Sold by ${sale.cashier.name}`,
      detail: `${formatCentavos(sale.total)}, paid by ${sale.payments.map((p) => PAYMENT_LABELS[p.method]).join(" + ")}`,
      at: sale.createdAt,
    },
    ...sale.refunds.map((refund) => ({
      key: refund.id,
      icon: Undo2,
      title: `Refunded ${formatCentavos(refund.amount)} by ${refund.createdBy}`,
      detail: refundDetail(refund),
      at: refund.createdAt,
    })),
    ...(sale.voided
      ? [
          {
            key: "void",
            icon: Ban,
            title: `Voided${sale.voided.by ? ` by ${sale.voided.by}` : ""}`,
            detail: sale.voided.reason ?? "No reason given",
            at: sale.voided.at,
            tone: "danger" as const,
          },
        ]
      : []),
  ];

  if (entries.length === 1) return null;

  return (
    <ol className="flex flex-col gap-3 border-b px-4 py-4" aria-label="What happened to this sale">
      {entries.map((entry, i) => {
        const Icon = entry.icon;
        return (
          <motion.li
            key={entry.key}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: DURATION.base, delay: i * 0.05 }}
            className="relative flex gap-3"
          >
            {i < entries.length - 1 && (
              <span aria-hidden className="absolute top-7 bottom-[-0.75rem] left-3.5 w-px bg-border" />
            )}
            <span
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full border bg-card",
                entry.tone === "danger" && "border-destructive/40 text-destructive",
              )}
            >
              <Icon className="size-3.5" />
            </span>
            <div className="flex min-w-0 flex-col">
              <span className="text-sm font-medium">{entry.title}</span>
              <span className="truncate text-xs text-muted-foreground">{entry.detail}</span>
              <span className="text-xs text-muted-foreground">{formatDateTime(entry.at)}</span>
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}

function CopyReceiptNo({ receiptNo }: { receiptNo: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <Button
      variant="ghost"
      size="icon-xs"
      aria-label={copied ? "Copied" : "Copy receipt number"}
      onClick={() => {
        void navigator.clipboard?.writeText(receiptNo).then(() => {
          setCopied(true);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => setCopied(false), 1500);
        });
      }}
      className="text-muted-foreground"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={copied ? "copied" : "copy"}
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.6 }}
          transition={{ duration: DURATION.fast }}
          className="flex"
        >
          {copied ? <Check className="text-success" /> : <Copy />}
        </motion.span>
      </AnimatePresence>
    </Button>
  );
}

/** Reprint, then a ✓ for a moment so it's clear it went to the printer. */
function ReprintButton({ disabled, onPrint }: { disabled: boolean; onPrint: () => void }) {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <Button
      disabled={disabled || state === "sending"}
      onClick={() => {
        onPrint();
        setState("sending");
        clearTimeout(timer.current);
        timer.current = setTimeout(() => {
          setState("sent");
          timer.current = setTimeout(() => setState("idle"), 1500);
        }, 600);
      }}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={state}
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.7 }}
          transition={{ duration: DURATION.fast }}
          className="flex items-center gap-1.5"
        >
          {state === "sending" ? <Spinner /> : state === "sent" ? <Check /> : <Printer />}
          {state === "sending" ? "Printing…" : state === "sent" ? "Sent to printer" : "Reprint"}
        </motion.span>
      </AnimatePresence>
    </Button>
  );
}

function SheetSkeleton() {
  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-2 border-b px-4 py-4">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-4 w-56" />
      </div>
      <div className="bg-muted p-4">
        {/* Receipt-shaped: a paper strip with lines of text. */}
        <div className="mx-auto flex w-[72mm] max-w-full flex-col gap-2 rounded-sm bg-card p-4 shadow-sm">
          <Skeleton className="mx-auto h-4 w-1/2" />
          <Skeleton className="mx-auto h-3 w-2/3" />
          <div className="my-2 border-t border-dashed" />
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex justify-between gap-4">
              <Skeleton className="h-3 w-2/3" />
              <Skeleton className="h-3 w-12" />
            </div>
          ))}
          <div className="my-2 border-t border-dashed" />
          <div className="flex justify-between">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-4 w-20" />
          </div>
        </div>
      </div>
    </div>
  );
}
