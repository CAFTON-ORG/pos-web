import type { SalesPageRange } from "@/features/analytics/types";
import { PAYMENT_LABELS, STATUS_LABELS, type PaymentMethod, type SaleStatus } from "@/features/register/types";
import type { SalesFilterParams } from "@/features/register/services/sales.service";

/**
 * The Sales page's filters, all kept in the URL so refresh, Back and shared
 * links keep the exact view:
 * `range`, `from`/`to` (custom dates, YYYY-MM-DD), `status`, `cashier`,
 * `customer`, `location`, `method`, `page`, `size` and `sale` (the open receipt).
 */
export type Period = SalesPageRange | "custom";

export type SalesFilters = {
  period: Period;
  /** Custom period only: first and last day, inclusive (local dates, YYYY-MM-DD). */
  from: string | null;
  to: string | null;
  status: SaleStatus | null;
  cashier: string | null;
  /** A customer's id. */
  customer: string | null;
  /** A location's id (offered when there's more than one). */
  location: string | null;
  method: PaymentMethod | null;
};

export const PERIODS: { value: Period; label: string; days?: number; phrase: string }[] = [
  { value: "today", label: "Today", days: 1, phrase: "today" },
  { value: "week", label: "7 days", days: 7, phrase: "in the last 7 days" },
  { value: "month", label: "30 days", days: 30, phrase: "in the last 30 days" },
  { value: "quarter", label: "90 days", days: 90, phrase: "in the last 90 days" },
  { value: "all", label: "All time", phrase: "yet" },
  { value: "custom", label: "Custom", phrase: "in these dates" },
];

export const DEFAULT_PERIOD: Period = "today";
export const PAGE_SIZES = [20, 50, 100] as const;
export const DEFAULT_PAGE_SIZE = 20;

export const STATUS_OPTIONS = (Object.keys(STATUS_LABELS) as SaleStatus[]).map((s) => ({ value: s, label: STATUS_LABELS[s] }));
export const METHOD_OPTIONS = (Object.keys(PAYMENT_LABELS) as PaymentMethod[]).map((m) => ({
  value: m,
  label: PAYMENT_LABELS[m],
}));

/** "2026-11-01" for a local date. */
export function toDateKey(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Local midnight of a "2026-11-01" key. */
export function fromDateKey(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export const isDateKey = (value: string | null): value is string =>
  !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(fromDateKey(value).getTime());

/** The filters as pos-api takes them: an ISO start (inclusive) and end (exclusive). */
export function toApiFilters(filters: SalesFilters, viewerIsAdmin: boolean): SalesFilterParams {
  const params: SalesFilterParams = {
    status: filters.status ?? undefined,
    method: filters.method ?? undefined,
    cashierId: viewerIsAdmin ? (filters.cashier ?? undefined) : undefined,
    customerId: filters.customer ?? undefined,
    locationId: filters.location ?? undefined,
  };

  if (filters.period === "custom") {
    if (filters.from) params.from = fromDateKey(filters.from).toISOString();
    if (filters.to) {
      const end = fromDateKey(filters.to);
      end.setDate(end.getDate() + 1);
      params.to = end.toISOString();
    }
    return params;
  }

  const days = PERIODS.find((p) => p.value === filters.period)?.days;
  if (days) {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (days - 1));
    params.from = start.toISOString();
  }
  return params;
}

/** Whether new sales rung up now would land in this view (so it's worth watching for them). */
export function includesToday(filters: SalesFilters) {
  if (filters.period !== "custom") return true;
  return !filters.to || filters.to >= toDateKey(new Date());
}

/** "Oct 4 – Oct 10" for the custom period's chip and button. */
export function formatCustomRange(from: string | null, to: string | null) {
  const fmt = (key: string) => fromDateKey(key).toLocaleDateString("en-PH", { month: "short", day: "numeric" });
  if (from && to) return from === to ? fmt(from) : `${fmt(from)} – ${fmt(to)}`;
  if (from) return `From ${fmt(from)}`;
  if (to) return `Until ${fmt(to)}`;
  return "Pick dates";
}

/** How the empty state says the period: "today", "in the last 7 days", "Oct 4 – Oct 10". */
export function periodPhrase(filters: SalesFilters) {
  if (filters.period === "custom") return `for ${formatCustomRange(filters.from, filters.to)}`;
  return PERIODS.find((p) => p.value === filters.period)?.phrase ?? "";
}
