"use client";

import Link from "next/link";
import type { KeyboardEvent } from "react";
import { motion } from "motion/react";
import {
  Ban,
  Banknote,
  CircleCheck,
  CircleDashed,
  CreditCard,
  Printer,
  RotateCcw,
  Smartphone,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { formatCentavos } from "@/features/products/lib/format";
import {
  formatReceiptNo,
  PAYMENT_LABELS,
  STATUS_LABELS,
  type PaymentMethod,
  type SaleStatus,
  type SaleSummary,
} from "@/features/register/types";
import { EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { toDateKey } from "../lib/filters";

export const PAYMENT_ICONS: Record<PaymentMethod, LucideIcon> = {
  CASH: Banknote,
  GCASH: Smartphone,
  CARD: CreditCard,
  OTHER: Wallet,
};

const STATUS_ICONS: Record<SaleStatus, LucideIcon> = {
  COMPLETED: CircleCheck,
  PARTIALLY_REFUNDED: CircleDashed,
  REFUNDED: RotateCcw,
  VOIDED: Ban,
};

/** Status with an icon, so it's never told by color alone. */
export function StatusBadge({ status, className }: { status: SaleStatus; className?: string }) {
  const Icon = STATUS_ICONS[status];
  return (
    <Badge
      variant={status === "VOIDED" ? "destructive" : status === "COMPLETED" ? "outline" : "secondary"}
      className={cn("gap-1", status === "COMPLETED" && "text-muted-foreground", className)}
    >
      <Icon className="size-3" />
      {STATUS_LABELS[status]}
    </Badge>
  );
}

export function PaymentIcons({ methods }: { methods: PaymentMethod[] }) {
  return (
    <span className="flex items-center gap-1" aria-label={methods.map((m) => PAYMENT_LABELS[m]).join(" + ")}>
      {methods.map((m) => {
        const Icon = PAYMENT_ICONS[m];
        return (
          <span
            key={m}
            title={PAYMENT_LABELS[m]}
            className="flex size-6 items-center justify-center rounded-md bg-muted text-muted-foreground"
          >
            <Icon className="size-3.5" />
          </span>
        );
      })}
    </span>
  );
}

const relative = new Intl.RelativeTimeFormat("en-PH", { numeric: "auto" });

/** "Just now" / "12 min ago" within the hour, otherwise the time of day. */
function timeLabel(iso: string, now: number) {
  const date = new Date(iso);
  const minutes = Math.round((now - date.getTime()) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return relative.format(-minutes, "minute");
  return date.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" });
}

function dayLabel(key: string, todayKey: string, yesterdayKey: string) {
  if (key === todayKey) return "Today";
  if (key === yesterdayKey) return "Yesterday";
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-PH", { weekday: "short", month: "short", day: "numeric" });
}

/** The sales on this page, by local day, in the order they came. */
function groupByDay(sales: SaleSummary[]) {
  const groups: { key: string; sales: SaleSummary[] }[] = [];
  for (const sale of sales) {
    const key = toDateKey(new Date(sale.createdAt));
    const last = groups[groups.length - 1];
    if (last?.key === key) last.sales.push(sale);
    else groups.push({ key, sales: [sale] });
  }
  return groups;
}

/**
 * The sales, newest first, grouped by day under headers that stay in view
 * while you scroll the day. Rows are links (to `?sale=`), so they open with a
 * click, Enter, or in a new tab; ↑/↓ move between them. Phones get cards.
 *
 * Motion: rows that weren't on screen before fade up into place (a page or
 * filter change, or new sales arriving); rows newer than `highlightAbove` get
 * a highlight that fades out.
 */
export function SalesList({
  sales,
  showCashier,
  openId,
  hrefFor,
  highlightAbove,
  onReprint,
  reprintingId,
  now,
}: {
  sales: SaleSummary[];
  showCashier: boolean;
  openId: string | null;
  hrefFor: (id: string) => string;
  highlightAbove: number | null;
  onReprint: (id: string) => void;
  reprintingId: string | null;
  /** When "5 min ago" is measured from (re-rendered as time passes). */
  now: number;
}) {
  const today = new Date(now);
  const todayKey = toDateKey(today);
  today.setDate(today.getDate() - 1);
  const yesterdayKey = toDateKey(today);
  const columns = showCashier
    ? "sm:grid-cols-[5.5rem_6rem_minmax(0,1fr)_minmax(0,1fr)_3.5rem_6rem_10rem_7rem_2rem]"
    : "sm:grid-cols-[5.5rem_6rem_minmax(0,1fr)_3.5rem_6rem_10rem_7rem_2rem]";

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const links = [...event.currentTarget.querySelectorAll<HTMLAnchorElement>("[data-sale-link]")];
    const index = links.indexOf(document.activeElement as HTMLAnchorElement);
    const next = links[index + (event.key === "ArrowDown" ? 1 : -1)] ?? (index === -1 ? links[0] : null);
    if (next) {
      event.preventDefault();
      next.focus();
    }
  }

  let index = 0;

  return (
    <div className="flex flex-col gap-4" onKeyDown={onKeyDown}>
      {/* Column names, from sm up. */}
      <div
        aria-hidden
        className={cn(
          "hidden gap-3 px-4 text-xs font-medium text-muted-foreground sm:grid",
          columns,
        )}
      >
        <span>Receipt</span>
        <span>Time</span>
        {showCashier && <span>Cashier</span>}
        <span>Customer</span>
        <span className="text-right">Items</span>
        <span>Paid by</span>
        <span>Status</span>
        <span className="text-right">Total</span>
        <span />
      </div>

      {groupByDay(sales).map((group) => {
        const kept = group.sales.filter((s) => s.status !== "VOIDED");
        const subtotal = kept.reduce((sum, s) => sum + s.total, 0);
        return (
          <section key={group.key} aria-label={dayLabel(group.key, todayKey, yesterdayKey)} className="flex flex-col">
            <h3 className="sticky top-[var(--app-header-height,0px)] z-10 -mx-1 flex items-baseline justify-between gap-2 bg-background/95 px-1 py-2 text-sm font-semibold backdrop-blur supports-backdrop-filter:bg-background/80">
              {dayLabel(group.key, todayKey, yesterdayKey)}
              <span className="text-xs font-normal text-muted-foreground tabular-nums">
                {group.sales.length} {group.sales.length === 1 ? "sale" : "sales"} · {formatCentavos(subtotal)}
              </span>
            </h3>
            <div className="flex flex-col divide-y overflow-hidden rounded-2xl border bg-card">
              {group.sales.map((sale) => {
                const i = index++;
                const isNew = highlightAbove !== null && sale.receiptNo > highlightAbove;
                const open = sale.id === openId;
                return (
                  <motion.div
                    key={sale.id}
                    initial={{ opacity: 0, y: isNew ? -10 : 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, ease: EASE, delay: isNew ? 0 : Math.min(i, 12) * 0.025 }}
                    className={cn(
                      "group relative transition-colors has-[a:focus-visible]:bg-muted/60 hover:bg-muted/40",
                      open && "bg-muted",
                    )}
                  >
                    {isNew && (
                      <motion.span
                        aria-hidden
                        className="pointer-events-none absolute inset-0 bg-primary/10"
                        initial={{ opacity: 1 }}
                        animate={{ opacity: 0 }}
                        transition={{ duration: 1.2, delay: 0.6 }}
                      />
                    )}
                    <Link
                      href={hrefFor(sale.id)}
                      scroll={false}
                      data-sale-link
                      aria-current={open ? "true" : undefined}
                      title={new Date(sale.createdAt).toLocaleString("en-PH", { dateStyle: "full", timeStyle: "short" })}
                      className="absolute inset-0 z-0 outline-none"
                    >
                      <span className="sr-only">
                        Receipt {formatReceiptNo(sale.receiptNo)}, {formatCentavos(sale.total)},{" "}
                        {STATUS_LABELS[sale.status]}
                      </span>
                    </Link>

                    {/* Phones: a card. */}
                    <div aria-hidden className="pointer-events-none flex flex-col gap-1.5 px-4 py-3 sm:hidden">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="font-medium tabular-nums">#{formatReceiptNo(sale.receiptNo)}</span>
                        <span
                          className={cn(
                            "font-semibold tabular-nums",
                            sale.status === "VOIDED" && "text-muted-foreground line-through",
                          )}
                        >
                          {formatCentavos(sale.total)}
                        </span>
                      </div>
                      <div className="truncate text-xs text-muted-foreground">
                        {timeLabel(sale.createdAt, now)}
                        {showCashier && ` · ${sale.cashier.name}`}
                        {sale.customer && ` · ${sale.customer.name}`} · {sale.itemCount}{" "}
                        {sale.itemCount === 1 ? "item" : "items"}
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <StatusBadge status={sale.status} />
                        <PaymentIcons methods={sale.paymentMethods} />
                      </div>
                    </div>

                    {/* sm and up: a row. */}
                    <div
                      aria-hidden
                      className={cn("pointer-events-none hidden items-center gap-3 px-4 py-2.5 text-sm sm:grid", columns)}
                    >
                      <span className="font-medium tabular-nums">#{formatReceiptNo(sale.receiptNo)}</span>
                      <span className="text-muted-foreground">{timeLabel(sale.createdAt, now)}</span>
                      {showCashier && <span className="truncate">{sale.cashier.name}</span>}
                      <span className={cn("truncate", !sale.customer && "text-muted-foreground")}>
                        {sale.customer?.name ?? "—"}
                      </span>
                      <span className="text-right text-muted-foreground tabular-nums">{sale.itemCount}</span>
                      <PaymentIcons methods={sale.paymentMethods} />
                      <span>
                        <StatusBadge status={sale.status} />
                      </span>
                      <span
                        className={cn(
                          "text-right font-medium tabular-nums",
                          sale.status === "VOIDED" && "text-muted-foreground line-through",
                        )}
                      >
                        {formatCentavos(sale.total)}
                      </span>
                      <span />
                    </div>

                    {/* Quick reprint on hover/focus, without opening the receipt (sm and up). */}
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Reprint receipt ${formatReceiptNo(sale.receiptNo)}`}
                      title="Reprint"
                      disabled={reprintingId === sale.id}
                      onClick={() => onReprint(sale.id)}
                      className={cn(
                        "absolute top-1/2 right-3 z-10 hidden -translate-y-1/2 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 sm:inline-flex",
                        reprintingId === sale.id && "opacity-100",
                      )}
                    >
                      {reprintingId === sale.id ? <Spinner /> : <Printer />}
                    </Button>
                  </motion.div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
