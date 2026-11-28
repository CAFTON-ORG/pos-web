import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { LandingRow, SECTION_Y, SectionHeading } from "./landing-frame";

/**
 * The questions an owner asks before trying a POS (#158), answered only with
 * what the app does today. The facts each answer rests on:
 *
 * - barcodes: products' variants carry them, and the Register's search box
 *   adds an item when a scanner types the code and presses Enter
 *   (`features/register/components/item-browser.tsx`)
 * - several locations: stores and warehouses of one business, stock per
 *   location, transfers (`/locations`, `/inventory/transfers`)
 * - printers: the receipt is printed from the browser at 58 or 80 mm
 * - GCash: a payment method recorded with the sale; no gateway
 * - employees: admins invite them (`/accept-invite`); each signs in on their
 *   own, with their own permissions in each business
 * - accounts: anyone signs up (`/sign-up`) and creates businesses; one account
 *   switches between its businesses, each with its own data and staff
 * - offline: none; it needs a connection
 */
const FAQS: { q: string; a: string }[] = [
  {
    q: "What is Cafton POS?",
    a: "A point-of-sale system for cafés and small shops. Besides the Register, it keeps your inventory, your purchasing from suppliers and your sales and business reports in one place.",
  },
  {
    q: "How do I get started?",
    a: "Create an account with your email (or Google), confirm the code we email you, and set up your business: its name, your first store and whether you're VAT-registered. Then add your products and ring up your first sale.",
  },
  {
    q: "Is it for small businesses?",
    a: "Yes. It's made for one business with one or more stores, run by a few people or a bigger team.",
  },
  {
    q: "Can I use it on a tablet?",
    a: "Yes. Cafton POS runs in the browser, and the Register lays itself out for phones, tablets and desktops.",
  },
  {
    q: "Does it support barcode scanners?",
    a: "Yes. Products and their variants carry barcodes. Scanners that type the code and press Enter, as most USB and Bluetooth scanners do, add the item to the sale at the Register.",
  },
  {
    q: "Can I manage multiple stores?",
    a: "Yes. One business can have several stores and warehouses, with stock kept per location and transfers between them.",
  },
  {
    q: "Can I run more than one business?",
    a: "Yes. One account can own or work in several businesses and switch between them from the sidebar. Each business keeps its own products, stock, sales and staff, and nobody in one sees another's.",
  },
  {
    q: "Does it support thermal printers?",
    a: "Receipts are laid out for 58 mm or 80 mm thermal rolls and printed from the browser, with your BIR details when you've set them.",
  },
  {
    q: "Does it support GCash?",
    a: "You can record GCash as the payment method of a sale, next to Cash and Card. Cafton POS isn't connected to GCash and doesn't take the payment itself.",
  },
  {
    q: "Can several employees use it?",
    a: "Yes. An admin invites each employee, who signs in with their own account. What each one can see and do is set per employee, such as cost prices, purchasing or reports. Someone who works at two businesses uses the same account for both.",
  },
  {
    q: "Does it work offline?",
    a: "No. Cafton POS needs an internet connection to ring up sales and keep stock up to date.",
  },
];

/**
 * FAQ (#158), just before the final call to action: an accordion with one
 * answer open at a time. Its triggers are h3s under the section's h2, and
 * they take Tab, Enter and Space.
 */
export function FaqSection() {
  return (
    <LandingRow
      id="faq"
      aria-labelledby="faq-title"
      innerClassName={`grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16 ${SECTION_Y}`}
    >
      <SectionHeading id="faq-title" eyebrow="FAQ" title="Questions, answered.">
        What owners ask before they try a new point of sale.
      </SectionHeading>
      <Accordion className="h-fit">
        {FAQS.map(({ q, a }) => (
          <AccordionItem key={q} value={q}>
            <AccordionTrigger className="text-base hover:no-underline">{q}</AccordionTrigger>
            <AccordionContent className="text-base text-pretty text-muted-foreground">
              <p>{a}</p>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </LandingRow>
  );
}
