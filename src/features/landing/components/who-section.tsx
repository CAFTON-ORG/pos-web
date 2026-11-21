import type { ReactNode } from "react";
import { ArrowLeftRight, BookOpen, Coffee, Croissant, CupSoda, ScanBarcode, Shapes, Store, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { LandingRow, SECTION_Y, SectionHeading } from "./landing-frame";

/** One line of a little scene: a name on the left, a figure on the right. */
const Line = ({ left, right, muted }: { left: ReactNode; right?: ReactNode; muted?: boolean }) => (
  <span className={cn("flex items-baseline justify-between gap-3", muted && "text-muted-foreground")}>
    <span className="min-w-0 truncate">{left}</span>
    {right && <span className="shrink-0 tabular-nums">{right}</span>}
  </span>
);

/** A small card from the app, sitting on the scene's backdrop. */
const Card = ({ children, className }: { children: ReactNode; className?: string }) => (
  <span className={cn("flex w-full max-w-64 flex-col gap-1.5 rounded-xl border bg-card p-3.5 text-sm shadow-sm", className)}>
    {children}
  </span>
);

/**
 * Kinds of counter, each with something the app does that suits it, and a
 * small scene of that thing as the app shows it. The scenes are drawn from
 * the app's own parts instead of photos: they follow the theme, and they show
 * the feature rather than a stock picture. No customer names: we have none
 * to show yet.
 */
const COUNTERS: { icon: LucideIcon; title: string; text: string; scene: ReactNode }[] = [
  {
    icon: Coffee,
    title: "Cafés",
    text: "Choices for milk and extra shots, priced as you tap them, so an oat-milk latte is one line.",
    scene: (
      <Card>
        <Line left={<span className="font-medium">Caffè Latte</span>} right="₱200.00" />
        <Line left="Oat milk" right="+₱20.00" muted />
        <Line left="Extra shot" right="+₱30.00" muted />
      </Card>
    ),
  },
  {
    icon: Croissant,
    title: "Bakeries",
    text: "Sell by the piece or by the kilo. Stock goes down with every sale and up with every delivery.",
    scene: (
      <Card>
        <Line left={<span className="font-medium">Ensaymada</span>} right="6 pc" />
        <Line left={<span className="font-medium">Banana Bread</span>} right="0.5 kg" />
        <Line left="On hand after the sale" right="12 pc" muted />
      </Card>
    ),
  },
  {
    icon: CupSoda,
    title: "Milk tea shops",
    text: "Sizes as variants and add-ons as choices, so the menu board and the Register say the same thing.",
    scene: (
      <Card>
        <span className="font-medium">Wintermelon Milk Tea</span>
        <span className="flex gap-1.5">
          <Badge variant="outline">Regular</Badge>
          <Badge>Large</Badge>
        </span>
        <Line left="Pearls" right="+₱15.00" muted />
      </Card>
    ),
  },
  {
    icon: BookOpen,
    title: "Bookshops",
    text: "Scan barcodes at the counter, keep stock by location, and move it between branches.",
    scene: (
      <Card>
        <span className="flex items-center gap-1.5 font-medium">
          <ScanBarcode aria-hidden className="size-3.5" />
          9789715429874
        </span>
        <Line left="Noli Me Tángere" right="₱350.00" />
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <ArrowLeftRight aria-hidden className="size-3.5" />
          5 to Branch 2
        </span>
      </Card>
    ),
  },
  {
    icon: Store,
    title: "Small shops",
    text: "Receipts with your BIR details, and staff permissions that keep cost prices and reports to the people who need them.",
    scene: (
      <Card className="items-center text-center font-mono text-xs">
        <span className="font-semibold">SALES INVOICE</span>
        <span className="text-muted-foreground">VAT Reg TIN: 000-123-456-00000</span>
        <span className="text-muted-foreground">Total ₱460.00 · VAT ₱49.29</span>
      </Card>
    ),
  },
  {
    icon: Shapes,
    title: "Something else?",
    text: "If you ring things up at a counter, it fits. Try the Register above and see.",
    scene: (
      <Card>
        <Line left={<span className="font-medium">Your products</span>} right="₱0.00" />
        <Line left="Your prices, your categories" muted />
        <Line left="Your receipt" muted />
      </Card>
    ),
  },
];

/**
 * Who it's for (#144, #155): the kinds of counters Cafton is made for, each
 * with a scene of what helps them and one line. Three columns on desktop,
 * two on tablets, one on phones, equal heights; scenes share a 4:3 frame.
 */
export function WhoSection() {
  return (
    <LandingRow id="who" aria-labelledby="who-title" innerClassName={`flex flex-col gap-8 ${SECTION_Y}`}>
      <SectionHeading id="who-title" eyebrow="Who it's for" title="Built for counters like yours.">
        From a two-person café to a shop with a few branches.
      </SectionHeading>
      <ul className="grid gap-px overflow-hidden rounded-3xl border bg-border sm:grid-cols-2 lg:grid-cols-3">
        {COUNTERS.map(({ icon: Icon, title, text, scene }) => (
          <li key={title} className="group/who flex flex-col gap-4 bg-background p-5 sm:p-6">
            <div
              aria-hidden
              className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl bg-muted/60 p-4"
            >
              <span className="flex w-full justify-center transition-transform duration-300 ease-out group-hover/who:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover/who:scale-100">
                {scene}
              </span>
              <Icon className="absolute top-3 left-3 size-4 text-muted-foreground" />
            </div>
            <div className="flex flex-col gap-1.5">
              <h3 className="font-semibold">{title}</h3>
              <p className="text-sm text-pretty text-muted-foreground">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </LandingRow>
  );
}
