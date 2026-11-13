import { ROUTES } from "@/constants/routes";
import { formatLongDate, formatShortDate } from "@/features/analytics/lib/format";
import type { OverviewWindow } from "../types";

/** What the comparison covers, after "vs": "yesterday", "the day before", "previous 12 days". */
export function previousLabel(w: OverviewWindow) {
  if (w.preset === "today") return "yesterday";
  if (w.days === 1) return "the day before";
  return `previous ${w.days} days`;
}

/** The query string that opens a report or list on exactly the dashboard's days. */
export const sameDays = (w: OverviewWindow) => `range=custom&from=${w.from}&to=${w.to}`;

export const salesListHref = (w: OverviewWindow) => `${ROUTES.sales}?${sameDays(w)}`;

/** A chart bucket's label: "Nov 4" for a day, "Nov 2 – Nov 8" for a week (dated by its Monday). */
export function bucketLabel(start: string, groupBy: OverviewWindow["groupBy"], long = false) {
  if (groupBy === "day") return long ? formatLongDate(start) : formatShortDate(start);
  const [y, m, d] = start.split("-").map(Number);
  const end = new Date(y, m - 1, d + 6);
  const endKey = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, "0")}-${String(end.getDate()).padStart(2, "0")}`;
  return long ? `${formatShortDate(start)} – ${formatShortDate(endKey)}` : formatShortDate(start);
}
