import type { LucideIcon } from "lucide-react";
import { Box, ChartLine, FileText, LayoutGrid, Smartphone } from "lucide-react";
import { cn } from "@/lib/utils";
import { COLUMN, EYEBROW, ICON_TILE, LEAD, PANEL, SCROLL_MARGIN, SECTION_Y, SectionTitle } from "./landing-frame";

/** The five parts of the app, each checked against it (#149). */
const PARTS: { number: string; name: string; title: string; text: string; icon: LucideIcon }[] = [
  {
    number: "01",
    name: "Register",
    title: "The Register",
    text: "Photo tiles by category, a live cart, discounts and one-key charge.",
    icon: LayoutGrid,
  },
  {
    number: "02",
    name: "Dashboard",
    title: "Admin dashboard",
    text: "Sales, gross profit and stock in one view.",
    icon: ChartLine,
  },
  {
    number: "03",
    name: "Mobile",
    title: "On a phone",
    text: "The full Register, sized for one hand.",
    icon: Smartphone,
  },
  {
    number: "04",
    name: "Inventory",
    title: "Stock that adds up",
    text: "Low and out-of-stock items flagged before the rush.",
    icon: Box,
  },
  {
    number: "05",
    name: "Reports",
    title: "Sales reports",
    text: "By product, category, cashier and payment method.",
    icon: FileText,
  },
];

/** The sample café's sales summary for Dec 20, as the Sales Reports page shows it. */
const SUMMARY = [
  { label: "Net sales", value: "₱2,565" },
  { label: "Transactions", value: "5" },
  { label: "Average sale", value: "₱513" },
];

/**
 * What it runs (#parts): the headline and a sales summary on the left, and the five
 * parts of the app down the right, each with its icon. The cards slide in
 * from the right as they reach the screen.
 */
export function ProductBento() {
  return (
    <section
      id="parts"
      tabIndex={-1}
      aria-labelledby="parts-title"
      className={cn(SECTION_Y, SCROLL_MARGIN, "pt-[56px] outline-none lg:pt-[84px]")}
    >
      <div
        className={cn(
          COLUMN,
          "grid grid-cols-1 items-stretch gap-[36px] sm:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] sm:gap-[44px] lg:gap-[88px]",
        )}
      >
        <div className="flex flex-col items-center justify-between gap-10 text-center sm:items-start sm:text-left">
          <div data-reveal="text" className="flex flex-col items-center gap-5 sm:items-start">
            <SectionTitle id="parts-title">One system, every part of the counter.</SectionTitle>
            <p className={cn(LEAD, "max-w-[420px]")}>
              The same clean screens from the till to the stockroom, so your staff learn it once.
            </p>
          </div>
          {/* A real report's numbers, as the app shows them. Hidden on a phone, where the list says enough. */}
          <div
            data-reveal="panel"
            className={cn(PANEL, "w-full max-w-[430px] p-[22px] text-left text-[13px] max-sm:hidden")}
          >
            <p className="text-[15px] font-medium">Sales summary</p>
            <p className="text-muted-foreground">5 sales · ₱2,565.00 net · ₱513.00 average sale</p>
            <dl className="mt-4 grid grid-cols-1 gap-1.5 lg:grid-cols-3 lg:gap-2.5">
              {SUMMARY.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between rounded-[10px] bg-landing-tile px-3 py-2 lg:block lg:p-3"
                >
                  <dt className="text-muted-foreground">{item.label}</dt>
                  <dd className="text-[17px] font-medium">{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <ul className="flex flex-col gap-3">
          {PARTS.map((part) => (
            <li
              key={part.number}
              data-reveal="panel"
              className={cn(PANEL, "flex gap-[18px] bg-linear-to-r px-[22px] py-5 text-left")}
            >
              <span className={ICON_TILE}>
                <part.icon aria-hidden className="size-5" strokeWidth={1.7} />
              </span>
              <div className="flex-1">
                <p className={cn(EYEBROW, "text-[11px]")}>
                  {part.number} · {part.name}
                </p>
                <h3 className="text-lg font-medium">{part.title}</h3>
                <p className="text-[15px] text-muted-foreground">{part.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
