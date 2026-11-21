import { Banknote, FileText, MonitorSmartphone, Percent, Printer, ShieldCheck, Wallet, type LucideIcon } from "lucide-react";
import { LandingRow, SectionHeading } from "./landing-frame";

/**
 * What the app does, checked against the code before it went here (#156):
 *
 * - Philippine peso: en-PH / PHP formatting (`features/products/lib/format.ts`)
 * - VAT 12%: `priceCart` in `features/register/lib/pricing.ts`, for VAT-registered stores
 * - BIR details: `StoreProfile` (TIN, invoice title, MIN, serial, PTU, provider) on the receipt
 * - 58 or 80 mm: the `Receipt`'s `paperWidth` and the printer settings
 * - Cash, GCash, Card: `PaymentMethod`. Recorded only: there's no GCash gateway, and this mustn't suggest one
 * - Any screen: the Register's phone, tablet and desktop layouts
 * - Staff permissions: Admin and Employee roles, and the `Permission` list per employee
 *
 * No logos, testimonials, adoption numbers or performance figures: we have none.
 */
const CAPABILITIES: { icon: LucideIcon; label: string; text: string }[] = [
  { icon: Banknote, label: "Philippine peso", text: "Prices, totals and reports in ₱." },
  { icon: Percent, label: "VAT 12%", text: "VATable sales and the VAT on every receipt, for VAT-registered stores." },
  { icon: FileText, label: "BIR receipt details", text: "TIN, invoice title, MIN, PTU and provider details, printed when set." },
  { icon: Printer, label: "58 or 80 mm receipts", text: "Sized for the thermal roll your printer takes." },
  { icon: Wallet, label: "Cash, GCash, Card", text: "Recorded as each sale's payment method." },
  { icon: MonitorSmartphone, label: "Any screen at the counter", text: "The Register works on phones, tablets and desktops." },
  { icon: ShieldCheck, label: "Staff permissions", text: "Admins and employees, with permissions per employee." },
];

/** Built for how it's done here (#156): confidence from facts about the product, not invented proof. */
export function CapabilitiesStrip() {
  return (
    <LandingRow
      id="capabilities"
      aria-labelledby="capabilities-title"
      innerClassName="flex flex-col gap-8 py-[48px] sm:py-[56px]"
    >
      <SectionHeading id="capabilities-title" eyebrow="Made for the Philippines" title="The details are already there." />
      <ul className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-4 xl:grid-cols-7 xl:gap-x-5">
        {CAPABILITIES.map(({ icon: Icon, label, text }) => (
          <li key={label} className="flex min-w-0 flex-col gap-2">
            <span className="flex size-9 items-center justify-center rounded-xl border bg-muted">
              <Icon aria-hidden className="size-4" />
            </span>
            <span className="text-sm font-semibold text-balance">{label}</span>
            <span className="text-sm text-pretty text-muted-foreground">{text}</span>
          </li>
        ))}
      </ul>
    </LandingRow>
  );
}
