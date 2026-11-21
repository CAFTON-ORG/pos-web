import type { ReactNode } from "react";
import { ArrowRight, Check } from "lucide-react";
import { LandingRow, SectionHeading } from "./landing-frame";
import { DashboardPreview } from "./previews/dashboard-preview";
import { InventoryPreview } from "./previews/inventory-preview";
import { PreviewFrame } from "./previews/preview-frame";
import { PurchasingPreview } from "./previews/purchasing-preview";
import { SaleReceiptPreview } from "./previews/sale-receipt-preview";

type Benefit = {
  id: string;
  title: string;
  text: string;
  /** Only what the app does today; checked against its routes and screens. */
  points: string[];
  preview: { title: string; description: string; node: ReactNode };
  more?: { href: string; label: string };
};

const BENEFITS: Benefit[] = [
  {
    id: "checkout",
    title: "Ring up orders without the wait",
    text: "An organized Register for the counter, on whatever screen you have there.",
    points: [
      "Products by category, with sizes and choices like oat milk or an extra shot",
      "Order discounts, and Senior Citizen and PWD discounts priced with the VAT",
      "Cash, GCash or Card, recorded with each sale",
      "A receipt on 58 or 80 mm paper, with your BIR details",
    ],
    preview: {
      title: "Receipt",
      description: "A Cafton POS receipt for the example café: four items, ₱460.00 with VAT, paid in cash.",
      node: <SaleReceiptPreview />,
    },
    more: { href: "#register", label: "Try the Register" },
  },
  {
    id: "inventory",
    title: "Know what's on the shelf before it runs out",
    text: "Every sale and delivery updates the stock, so the numbers match what's in the back.",
    points: [
      "Stock at each store and warehouse",
      "Adjustments with a reason, and stock counts",
      "Transfers between locations",
      "Low and out-of-stock items on the dashboard, with each item's history",
    ],
    preview: {
      title: "Inventory",
      description: "The inventory list for the example café: six items, two running low and one out of stock.",
      node: <InventoryPreview />,
    },
    more: { href: "#workflow", label: "See stock move from order to sale" },
  },
  {
    id: "purchasing",
    title: "Order from suppliers and keep the books straight",
    text: "From the purchase order to the delivery and the bill, in the order it happens.",
    points: [
      "Suppliers and purchase orders",
      "Goods received add the stock where they arrive",
      "Supplier invoices and payments",
      "Returns to the supplier",
    ],
    preview: {
      title: "Purchasing",
      description: "A purchase order of espresso beans, milk and ensaymada from a supplier, ₱11,860, received in full.",
      node: <PurchasingPreview />,
    },
    more: { href: "#workflow", label: "Follow an order to the shelf" },
  },
  {
    id: "reports",
    title: "See how the day went, and the month",
    text: "Today's numbers on the dashboard, and reports for any period you pick.",
    points: [
      "Sales, inventory and purchase reports",
      "Business reports, up to gross profit",
      "Export to Excel or PDF, or print",
    ],
    preview: {
      title: "Dashboard",
      description: "The dashboard for the example café: ₱18,240 in sales today, sales by hour and the top products.",
      node: <DashboardPreview />,
    },
    more: { href: "#workflow", label: "See where the numbers come from" },
  },
];

/**
 * What Cafton POS runs for a business (#149), right after the hero: checkout,
 * inventory, purchasing and reports. Each card is a benefit, a sentence, what
 * it covers, and a glimpse of the real screen (#146). Two by two from md,
 * stacked on phones; hairlines between, as elsewhere on the page.
 */
export function BusinessBenefits() {
  return (
    <LandingRow
      id="features"
      aria-labelledby="features-title"
      className="scroll-mt-[64px]"
      innerClassName="flex flex-col gap-8 py-[48px] sm:py-[64px] lg:py-[72px]"
    >
      <SectionHeading id="features-title" eyebrow="What it runs" title="Everything behind the counter, in one place.">
        Checkout is where the day shows. Cafton POS keeps the stock, the orders to suppliers and the numbers behind it
        in step, so you&apos;re not juggling a notebook and three apps.
      </SectionHeading>

      <div className="grid gap-px overflow-hidden rounded-3xl border bg-border md:grid-cols-2">
        {BENEFITS.map((benefit) => (
          <article
            key={benefit.id}
            aria-labelledby={`benefit-${benefit.id}`}
            className="flex min-w-0 flex-col gap-6 bg-background p-5 sm:p-6"
          >
            <div className="flex flex-col gap-3">
              <h3 id={`benefit-${benefit.id}`} className="text-xl font-semibold tracking-tight text-balance">
                {benefit.title}
              </h3>
              <p className="text-pretty text-muted-foreground">{benefit.text}</p>
              <ul className="flex flex-col gap-2 text-sm">
                {benefit.points.map((point) => (
                  <li key={point} className="flex gap-2.5">
                    <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              {benefit.more && (
                <a
                  href={benefit.more.href}
                  className="flex w-fit items-center gap-1 rounded-sm text-sm font-medium underline-offset-4 hover:underline"
                >
                  {benefit.more.label}
                  <ArrowRight aria-hidden className="size-4" />
                </a>
              )}
            </div>
            <PreviewFrame
              title={benefit.preview.title}
              description={benefit.preview.description}
              height={320}
              className="mt-auto shadow-sm"
            >
              {benefit.preview.node}
            </PreviewFrame>
          </article>
        ))}
      </div>
    </LandingRow>
  );
}
