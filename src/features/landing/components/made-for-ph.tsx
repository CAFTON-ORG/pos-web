import Image from "next/image";
import { cn } from "@/lib/utils";
import { COLUMN, EYEBROW, SCROLL_MARGIN, SectionTitle } from "./landing-frame";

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

/**
 * Made for the Philippines (#156): the local details, as facts about the
 * product, on a band of the page's color, with a slowly turning globe of dots
 * behind them.
 */
export function MadeForPh() {
  return (
    <section
      id="ph"
      tabIndex={-1}
      aria-labelledby="ph-title"
      className={cn(
        "relative mt-12 overflow-clip bg-linear-[115deg] from-landing-band-from via-landing-band-via via-55% to-landing-band-to text-landing-band-foreground outline-none",
        SCROLL_MARGIN,
      )}
    >
      <Image
        src="/landing/ph-glyph.svg"
        alt=""
        width={860}
        height={860}
        unoptimized
        className="landing-spin pointer-events-none absolute -top-[640px] -right-[590px] size-[860px] max-w-none opacity-60 sm:-right-[430px] lg:top-auto lg:-right-[360px] lg:-bottom-[330px]"
      />
      <div className={cn(COLUMN, "relative py-[72px]")}>
        <p className={cn(EYEBROW, "landing-from-start text-landing-band-foreground")}>Made for the Philippines</p>
        <SectionTitle id="ph-title" className="landing-from-start mt-3.5 max-w-[520px]">
          The local details are already there.
        </SectionTitle>
        <ul className="mt-11 grid max-w-[800px] grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 sm:gap-x-9 sm:gap-y-11">
          {DETAILS.map((detail, index) => (
            <li key={detail.title} className={cn("landing-rise", index % 3 && `landing-later-${index % 3}`)}>
              <p aria-hidden className="font-heading text-[38px] leading-[1.2] font-medium">
                {detail.mark}
              </p>
              <h3 className="mt-2 text-[17px] font-semibold">{detail.title}</h3>
              <p className="text-[15px] leading-normal">{detail.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
