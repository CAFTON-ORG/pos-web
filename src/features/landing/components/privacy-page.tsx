import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CaftonLogo } from "@/components/shared/cafton-logo";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { COLUMN, GUTTER, SURFACE } from "./landing-frame";
import { LandingFooter } from "./landing-footer";
import { GetStartedCta } from "./session-cta";

/** When this page last changed in substance. Update it with the page. */
const UPDATED = "December 20, 2026";

/**
 * Everything kept on the visitor's device, checked against the code:
 *
 * - `refreshToken`: pos-api's `CookieUtil` (httpOnly, path /api/auth, REFRESH_TOKEN_EXPIRY = 7 days)
 * - the access token is held in memory only (`features/auth`), never stored
 * - `theme`: next-themes; `cafton.appearance`: `lib/appearance.ts`
 * - per business (`businessKey`): `cafton.register.cart`, `cafton.register.held`, `cafton.location`
 * - `cafton.printer`, `cafton.register.sound`, `cafton.register.fullscreen`,
 *   `cafton.sidebar.open-group`, `cafton.settings.category`
 * - sessionStorage `cafton.pending-business-name` (`features/businesses/lib`)
 *
 * No analytics, advertising or tracking of any kind. Add a row here (and a
 * consent prompt) before adding any.
 */
const STORAGE: { name: string; kind: string; why: string; kept: string }[] = [
  {
    name: "refreshToken",
    kind: "Cookie",
    why: "Keeps you signed in. It can't be read by scripts on the page and is only sent when signing in or staying signed in.",
    kept: "7 days, or until you sign out",
  },
  {
    name: "theme, cafton.appearance",
    kind: "Local storage",
    why: "The mode, colors, fonts and text size you picked in Customize or Settings.",
    kept: "Until you change them or clear site data",
  },
  {
    name: "cafton.register.cart, cafton.register.held",
    kind: "Local storage",
    why: "The sale being rung up and sales put on hold at the Register, so a reload doesn't lose them. Kept per business.",
    kept: "Until the sale is charged or cleared",
  },
  {
    name: "cafton.location, cafton.printer, cafton.register.sound, cafton.register.fullscreen",
    kind: "Local storage",
    why: "This device's store or warehouse, receipt printer settings, scan sound and full-screen choice.",
    kept: "Until you change them or clear site data",
  },
  {
    name: "cafton.sidebar.open-group, cafton.settings.category",
    kind: "Local storage",
    why: "Which part of the sidebar and of Settings you had open last.",
    kept: "Until you clear site data",
  },
  {
    name: "cafton.pending-business-name",
    kind: "Session storage",
    why: 'The business name typed on our home page, carried to "Set up your business".',
    kept: "Until the business is created or the tab is closed",
  },
];

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <h2 id={id} className="text-2xl font-bold tracking-tight sm:text-[28px]">
        {title}
      </h2>
      <div className="flex flex-col gap-4 text-base leading-relaxed text-pretty text-muted-foreground">{children}</div>
    </section>
  );
}

/** A list in running text, with the label of each item in the text's own color. */
function Facts({ items }: { items: { label: string; text: ReactNode }[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {items.map(({ label, text }) => (
        <li key={label} className="flex flex-col gap-0.5 sm:flex-row sm:gap-2">
          <span className="font-semibold text-foreground sm:w-48 sm:flex-none">{label}</span>
          <span>{text}</span>
        </li>
      ))}
    </ul>
  );
}

function Contact({ email }: { email: string | null }) {
  return email ? (
    <>
      email{" "}
      <a href={`mailto:${email}`} className="font-medium text-primary underline underline-offset-4">
        {email}
      </a>
    </>
  ) : (
    <>reply to any email Cafton POS has sent you</>
  );
}

/**
 * Privacy & cookies: what Cafton POS keeps about people and on their device,
 * why, who else handles it, and how to have it removed. Every statement is
 * about what the app does today; keep it that way when the app changes.
 */
export function PrivacyPage({ contactEmail }: { contactEmail: string | null }) {
  return (
    <div className="flex min-h-svh flex-col bg-muted">
      <header className={cn("flex justify-center pt-[12px] sm:pt-[24px]", GUTTER)}>
        <div
          className={cn(
            "flex h-[60px] w-full items-center justify-between gap-3 rounded-full border border-border/60 bg-background/75 py-2 pr-2 pl-4 shadow-xl shadow-shade/10 backdrop-blur-md sm:pl-5",
            COLUMN,
          )}
        >
          <Link href={ROUTES.home} className="shrink-0 rounded-xl" aria-label="Cafton POS home">
            <CaftonLogo size={32} withWordmark preload wordmarkClassName="max-[419px]:sr-only" />
          </Link>
          <div className="flex items-center gap-2">
            <Button variant="ghost" nativeButton={false} render={<Link href={ROUTES.home} />} className="rounded-full">
              <ArrowLeft data-icon="inline-start" />
              Home
            </Button>
            <GetStartedCta arrow={false} className="rounded-full" />
          </div>
        </div>
      </header>

      <main className={cn("flex flex-1 justify-center pt-[56px]", GUTTER)}>
        <article
          className={cn("flex w-full max-w-[860px] flex-col gap-12 rounded-[32px] p-6 sm:p-12", SURFACE)}
          aria-labelledby="privacy-title"
        >
          <div className="flex flex-col gap-4">
            <h1 id="privacy-title" className="text-[40px] leading-[1.05] font-bold tracking-tight sm:text-[52px]">
              Privacy &amp; cookies
            </h1>
            <p className="text-lg leading-relaxed text-pretty text-muted-foreground">
              What Cafton POS keeps about you and on your device, why, and how to have it removed. We keep only what the
              app needs to work. We don&apos;t sell data, show ads, or use analytics or tracking cookies.
            </p>
            <p className="text-sm text-muted-foreground">Last updated {UPDATED}</p>
          </div>

          <Section id="collect" title="What we keep">
            <Facts
              items={[
                {
                  label: "Your account",
                  text: "Your name and email. Your password is stored only as a one-way hash, never as typed. If you sign in with Google, we keep the email, name and Google account ID Google sends us.",
                },
                {
                  label: "Sign-ins",
                  text: "For each signed-in device: the browser it used, its IP address and when the sign-in ends. Expired sign-ins are deleted every night.",
                },
                {
                  label: "Your business's records",
                  text: "Whatever you and your staff enter: products and photos, prices, stock, sales and receipts, suppliers and purchases, the employees you invite (name and email), and the customers you add (name and, if you enter them, phone, email, address, TIN and notes).",
                },
              ]}
            />
            <p>
              A business&apos;s records belong to that business. Cafton POS keeps them so the business can use them, and
              only people the business has added can see them.
            </p>
          </Section>

          <Section id="use" title="How we use it">
            <p>
              To run the app: signing you in, keeping each business&apos;s records separate, and sending the emails the
              app needs (sign-up codes, password resets, invitations, and answers to requests for another business).
              Cafton POS staff may look at account and business details to keep the service running and to review
              requests for another business.
            </p>
          </Section>

          <Section id="others" title="Who else handles it">
            <Facts
              items={[
                {
                  label: "Hosting",
                  text: "Cloud providers run our servers and database, in Singapore. Product photos are stored with Cloudflare R2.",
                },
                { label: "Email", text: "An email service delivers the emails the app sends." },
                {
                  label: "Google",
                  text: "Only if you use Sign in with Google: Google confirms who you are, under Google's own privacy policy.",
                },
              ]}
            />
            <p>They handle data only to provide their service to us. Nobody else gets it, and we never sell it.</p>
          </Section>

          <Section id="cookies" title="Cookies and storage on your device">
            <p>
              Cafton POS uses one cookie and your browser&apos;s storage, all needed for the app to work or holding
              choices you made. That&apos;s why there&apos;s no cookie banner: there&apos;s nothing to switch off. The
              short-lived token that proves who you are is held in memory only, and gone when the tab closes.
            </p>
            <div className="overflow-x-auto rounded-2xl border bg-card">
              <Table className="min-w-[640px]">
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Why</TableHead>
                    <TableHead>Kept for</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {STORAGE.map((item) => (
                    <TableRow key={item.name}>
                      <TableCell className="align-top whitespace-normal">
                        <span className="flex flex-col items-start gap-1.5">
                          <code className="font-mono text-xs break-all text-foreground">{item.name}</code>
                          <Badge variant="secondary">{item.kind}</Badge>
                        </span>
                      </TableCell>
                      <TableCell className="align-top whitespace-normal text-muted-foreground">{item.why}</TableCell>
                      <TableCell className="align-top whitespace-normal text-muted-foreground">{item.kept}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <p>
              On the sign-in and sign-up pages, the Sign in with Google button is loaded from Google, and Google may set
              its own cookies there. Clearing this site&apos;s data in your browser removes everything above and signs
              you out.
            </p>
          </Section>

          <Section id="keep" title="How long we keep it">
            <p>
              Your account and its details stay until you ask us to delete them. An owner can delete a business in
              Settings: nobody can open it from then on, and its records are kept for at least 30 days in case it was a
              mistake. After that, ask us to remove them for good. Photos no longer used by any product are deleted
              within two days.
            </p>
          </Section>

          <Section id="rights" title="Your rights">
            <p>
              Under the Data Privacy Act of 2012, you can ask what we keep about you, have it corrected, or have it
              deleted, and object to how it&apos;s used. You can change your password yourself in Settings, and a
              business&apos;s admin can correct your name. For anything else, <Contact email={contactEmail} />. If
              you&apos;re a customer or employee of a business using Cafton POS, the business decides what it records
              about you: ask them first, and we&apos;ll help them.
            </p>
            <p>
              If you think we&apos;ve mishandled your data, you can also complain to the National Privacy Commission.
            </p>
          </Section>

          <Section id="changes" title="Changes to this page">
            <p>
              If the app starts keeping something new, or anything here changes, we&apos;ll update this page and its
              date first. Anything that needs your permission, such as analytics, will ask for it before it starts.
            </p>
          </Section>
        </article>
      </main>

      <LandingFooter />
    </div>
  );
}
