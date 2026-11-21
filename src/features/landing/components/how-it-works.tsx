import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { formatCentavos } from "@/features/products/lib/format";
import { CAFE_SALE } from "../lib/sample-cafe";
import { CATEGORIES, PAYMENTS, PRODUCTS } from "../lib/sample-register";
import { LandingRow, SECTION_Y, SectionHeading } from "./landing-frame";
import { DashboardGlance } from "./previews/dashboard-glance";
import { PreviewFrame } from "./previews/preview-frame";

const SETUP = ["spanish-latte", "ensaymada", "pesto-sandwich"].map((id) => PRODUCTS.find((p) => p.id === id)!);
const categoryLabel = (id: string) => CATEGORIES.find((c) => c.id === id)!.label;

/** A few of the example café's products, as the catalog lists them. */
function SetupPreview() {
  return (
    <div className="p-3">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Product</TableHead>
            <TableHead>Category</TableHead>
            <TableHead className="text-right">Price</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {SETUP.map((product) => (
            <TableRow key={product.id}>
              <TableCell className="max-w-32 truncate font-medium">{product.name}</TableCell>
              <TableCell className="text-muted-foreground">{categoryLabel(product.category)}</TableCell>
              <TableCell className="text-right tabular-nums">{formatCentavos(product.price)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/** The Register's last step: how they pay, and Charge. */
function SellPreview() {
  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm text-muted-foreground">Total, VAT included</span>
        <span className="text-2xl font-semibold tracking-tight tabular-nums">{formatCentavos(CAFE_SALE.total)}</span>
      </div>
      <ToggleGroup variant="outline" spacing={0} value={["CASH"]} className="grid w-full grid-cols-3">
        {PAYMENTS.map((p) => (
          <ToggleGroupItem key={p.id} value={p.id}>
            {p.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <Button className="w-full">Charge {formatCentavos(CAFE_SALE.total)}</Button>
    </div>
  );
}

const STEPS: { title: string; text: string; preview: { title: string; description: string; node: ReactNode } }[] = [
  {
    title: "Set up your business",
    text: "Add your products, categories and prices, your employees, your suppliers and the stock you have. Everything the Register and the reports work from.",
    preview: {
      title: "Products",
      description: "The example café's products: Iced Spanish Latte, Ensaymada and Chicken Pesto Sandwich, with their categories and prices.",
      node: <SetupPreview />,
    },
  },
  {
    title: "Start selling",
    text: "Ring up orders at the Register and take Cash, GCash or Card. The payment method is recorded with the sale; Cafton doesn't process the payment itself.",
    preview: {
      title: "Register",
      description: "The Register's checkout for the example café: ₱460.00 with VAT, Cash chosen, ready to charge.",
      node: <SellPreview />,
    },
  },
  {
    title: "Keep an eye on it",
    text: "Sales, purchasing, stock and business reports, for today or any period you pick.",
    preview: {
      title: "Dashboard",
      description: "Today's sales for the example café, ₱18,240, up on yesterday, and two items running low.",
      node: <DashboardGlance />,
    },
  },
];

/**
 * How it works (#153): the whole idea in three steps, for someone who's never
 * used a POS. Real numbers here (it's an order to follow), each step with a
 * glimpse of where it happens. Three columns from md, joined by a line
 * through the numbers; stacked cards on phones.
 */
export function HowItWorks() {
  return (
    <LandingRow id="how" aria-labelledby="how-title" innerClassName={`flex flex-col gap-8 ${SECTION_Y}`}>
      <SectionHeading id="how-title" eyebrow="How it works" title="Up and running in three steps.">
        Set it up once, sell all day, and see how it went.
      </SectionHeading>

      <ol className="relative grid gap-4 md:grid-cols-3 md:gap-6">
        {/* The line joining the numbers, behind them. */}
        <span aria-hidden className="absolute top-[18px] right-[16.7%] left-[16.7%] hidden h-px bg-border md:block" />
        {STEPS.map((step, i) => (
          <li key={step.title} className="relative flex min-w-0 flex-col gap-4">
            <span className="flex size-9 items-center justify-center self-start rounded-full border bg-background text-sm font-semibold tabular-nums md:self-center">
              <span className="sr-only">Step </span>
              {i + 1}
            </span>
            <article className="flex flex-1 flex-col gap-3 rounded-3xl border bg-card p-5 sm:p-6">
              <h3 className="text-xl font-semibold tracking-tight">{step.title}</h3>
              <p className="text-pretty text-muted-foreground">{step.text}</p>
              <PreviewFrame
                title={step.preview.title}
                description={step.preview.description}
                height={232}
                fade={false}
                className="mt-auto shadow-sm"
              >
                {step.preview.node}
              </PreviewFrame>
            </article>
          </li>
        ))}
      </ol>
    </LandingRow>
  );
}
