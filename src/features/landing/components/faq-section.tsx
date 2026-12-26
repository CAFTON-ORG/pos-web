import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import {
  COLUMN,
  EYEBROW,
  LEAD,
  PANEL,
  SCROLL_MARGIN,
  SECTION_Y,
  SPLIT,
  SPLIT_TEXT,
  SectionTitle,
} from "./landing-frame";

/**
 * The questions an owner asks before trying a POS (#158), answered only with
 * what the app does today. The facts each answer rests on:
 *
 * - screens: the Register's phone, tablet and desktop layouts
 * - GCash: a payment method recorded with the sale; no gateway
 * - printers: the receipt is printed from the browser at 58 or 80 mm, with
 *   the store's BIR details when they're set (`StoreProfile`)
 * - several locations: stores and warehouses of one business, stock per
 *   location, transfers (`/locations`, `/inventory/transfers`)
 */
const FAQS: { q: string; a: string }[] = [
  {
    q: "Can I use it on a tablet or a phone?",
    a: "Yes. The Register works on phones, tablets and desktops, so you can use the screen you already have at the counter.",
  },
  {
    q: "Does it support GCash?",
    a: "Cash, GCash and card are recorded as each sale's payment method. Cafton doesn't process the payment itself.",
  },
  {
    q: "Does it print receipts?",
    a: "Yes, on 58 or 80 mm thermal paper, with your BIR details on every receipt once you've set them.",
  },
  {
    q: "Can I manage more than one store?",
    a: "Yes. Stock is kept per store and warehouse, and you can transfer it between them.",
  },
];

/**
 * FAQ (#158), just before the final call to action: the questions as cards
 * that open one at a time, the first open.
 */
export function FaqSection() {
  return (
    <section
      id="faq"
      tabIndex={-1}
      aria-labelledby="faq-title"
      className={cn(SECTION_Y, SCROLL_MARGIN, "pt-[64px] outline-none lg:pt-[104px]")}
    >
      <div className={cn(COLUMN, SPLIT, "items-start")}>
        <div data-reveal="text" className={SPLIT_TEXT}>
          <p className={EYEBROW}>FAQ</p>
          <SectionTitle id="faq-title">Questions before you start.</SectionTitle>
          <p className={cn(LEAD, "max-w-[400px]")}>
            Something else on your mind? Get started and try the Register at your own counter.
          </p>
        </div>
        <Accordion multiple defaultValue={[FAQS[0].q]} className="grid gap-3 overflow-visible rounded-none border-0">
          {FAQS.map(({ q, a }) => (
            <AccordionItem
              key={q}
              value={q}
              data-reveal="block"
              className={cn(PANEL, "overflow-hidden data-open:bg-transparent")}
            >
              <AccordionTrigger className="min-h-[68px] items-center px-6 text-base font-medium hover:no-underline">
                {q}
              </AccordionTrigger>
              <AccordionContent className="px-2 pb-6 text-base text-muted-foreground">{a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
