import { Eyebrow, LandingSection, SectionTitle } from "./landing-frame";
import { Reveal, RevealGroup, RevealItem } from "./reveal";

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

/** FAQ (#158), just before the final call to action: every answer open, one card each. */
export function FaqSection() {
  return (
    <LandingSection id="faq" aria-labelledby="faq-title" innerClassName="flex flex-wrap gap-10">
      <Reveal className="min-w-0 flex-[1_1_300px]">
        <Eyebrow className="mb-4">FAQ</Eyebrow>
        <SectionTitle id="faq-title" className="mb-3.5">
          Questions before you start.
        </SectionTitle>
        <p className="text-[17px] leading-relaxed text-pretty text-muted-foreground">
          Something else on your mind? Get started and try the Register at your own counter.
        </p>
      </Reveal>
      <RevealGroup as="dl" className="flex min-w-0 flex-[1.6_1_480px] flex-col gap-3">
        {FAQS.map(({ q, a }) => (
          <RevealItem
            key={q}
            className="rounded-[20px] border border-border/60 bg-card/80 px-6 py-[22px] backdrop-blur-sm max-md:backdrop-blur-none"
          >
            <dt className="mb-2 text-[17px] font-semibold">{q}</dt>
            <dd className="text-[15px] leading-relaxed text-pretty text-muted-foreground">{a}</dd>
          </RevealItem>
        ))}
      </RevealGroup>
    </LandingSection>
  );
}
