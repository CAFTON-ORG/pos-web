import { cn } from "@/lib/utils";
import { Eyebrow, LandingSection, SURFACE, SectionTitle } from "./landing-frame";
import { Reveal, RevealGroup, RevealItem } from "./reveal";

/**
 * What the app does for stores here, checked against the code (#156):
 *
 * - Philippine peso: en-PH / PHP formatting (`features/products/lib/format.ts`)
 * - VAT 12%: `priceCart` in `features/register/lib/pricing.ts`, for VAT-registered stores
 * - BIR details: `StoreProfile` (TIN, invoice title, MIN, PTU) on the receipt
 * - 58 or 80 mm: the `Receipt`'s `paperWidth` and the printer settings
 * - Senior and PWD: 20% off, VAT-exempt for VAT-registered stores (`discount-dialogs.tsx`, F8)
 * - Cash, GCash, Card: `PaymentMethod`. Recorded only: there's no GCash gateway, and this mustn't suggest one
 *
 * No logos, testimonials, adoption numbers or performance figures: we have none.
 */
const DETAILS = [
  { mark: "₱", title: "Philippine peso", text: "Prices, totals and reports in pesos." },
  { mark: "12%", title: "VAT on every receipt", text: "VATable sales and VAT worked out for VAT-registered stores." },
  { mark: "BIR", title: "Receipt details", text: "TIN, invoice title, MIN and PTU printed when set." },
  { mark: "58 / 80", title: "Thermal receipts", text: "Sized for the roll your printer takes." },
  { mark: "20%", title: "Senior & PWD", text: "Discounts priced correctly with the VAT, one key away." },
  { mark: "GCash", title: "How they paid", text: "Cash, GCash or card recorded with every sale." },
];

/** Made for the Philippines (#156): the local details, as facts about the product. */
export function MadeForPh() {
  return (
    <LandingSection id="ph" aria-labelledby="ph-title" className="pt-[64px]">
      <Reveal>
        <Eyebrow className="mb-4">Made for the Philippines</Eyebrow>
        <SectionTitle id="ph-title" className="mb-10">
          The local details are already there.
        </SectionTitle>
      </Reveal>
      <RevealGroup as="ul" step={0.06} className="flex flex-wrap gap-4">
        {DETAILS.map((detail) => (
          <RevealItem as="li" key={detail.title} className={cn("min-w-0 flex-[1_1_260px] rounded-[22px] p-6", SURFACE)}>
            <p aria-hidden className="mb-2 text-[28px] font-bold text-primary">
              {detail.mark}
            </p>
            <h3 className="mb-1.5 text-lg font-semibold">{detail.title}</h3>
            <p className="text-[15px] leading-normal text-pretty text-muted-foreground">{detail.text}</p>
          </RevealItem>
        ))}
      </RevealGroup>
    </LandingSection>
  );
}
