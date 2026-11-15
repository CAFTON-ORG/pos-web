import { BookOpen, Coffee, Croissant, CupSoda, Store } from "lucide-react";
import { LandingRow, SectionHeading } from "./landing-frame";

/** Kinds of counter, each with something the app does that suits it. No customer names: we have none to show yet. */
const COUNTERS = [
  {
    icon: Coffee,
    title: "Cafés",
    text: "Choices for milk, sugar and extra shots, priced as you tap them, so an oat-milk latte is one line.",
  },
  {
    icon: Croissant,
    title: "Bakeries",
    text: "Sell by the piece or by the kilo. Stock goes down with every sale and up with every delivery.",
  },
  {
    icon: CupSoda,
    title: "Milk tea shops",
    text: "Sizes as variants and add-ons as choices, so the menu board and the Register say the same thing.",
  },
  {
    icon: BookOpen,
    title: "Bookshops",
    text: "Scan barcodes at the counter, keep stock by location, and move it between branches.",
  },
  {
    icon: Store,
    title: "Small shops",
    text: "Receipts with your BIR details, and staff permissions that keep cost prices and reports to the people who need them.",
  },
];

/**
 * Who it's for (#144): where tailwindcss.com shows sites built with it, the
 * kinds of counters Cafton is made for, each with what helps them.
 */
export function WhoSection() {
  return (
    <LandingRow
      id="who"
      aria-labelledby="who-title"
      className="scroll-mt-[64px]"
      innerClassName="flex flex-col gap-8 py-[48px] sm:py-[64px] lg:py-[72px]"
    >
      <SectionHeading id="who-title" eyebrow="Who it's for" title="Built for counters like yours.">
        From a two-person café to a shop with a few branches.
      </SectionHeading>
      <ul className="grid gap-px overflow-hidden rounded-3xl border bg-border sm:grid-cols-2 lg:grid-cols-3">
        {COUNTERS.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex flex-col gap-3 bg-background p-5 sm:p-6">
            <span className="flex size-10 items-center justify-center rounded-xl border bg-muted">
              <Icon className="size-5" />
            </span>
            <h3 className="font-semibold">{title}</h3>
            <p className="text-sm text-pretty text-muted-foreground">{text}</p>
          </li>
        ))}
        {/* Fills the last row, so no cell sits empty. */}
        <li className="flex flex-col justify-center gap-2 bg-muted/40 p-5 sm:p-6">
          <p className="font-semibold">Something else?</p>
          <p className="text-sm text-muted-foreground">
            If you ring things up at a counter, it fits. Try the Register above with your own eyes.
          </p>
        </li>
      </ul>
    </LandingRow>
  );
}
