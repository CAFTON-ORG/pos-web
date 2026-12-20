import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CookieSettingsButton } from "@/components/shared/cookie-consent";
import { ROUTES } from "@/constants/routes";
import { LegalContact, LegalFacts, LegalLink, LegalPage, LegalSection } from "./legal-page";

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
 * Essential or Preferences follows `lib/consent.ts` (PREFERENCE_KEYS). No
 * analytics, advertising or tracking of any kind: adding any needs a row
 * here and its own category in Cookie settings first.
 */
const STORAGE: { name: string; kind: string; category: "Essential" | "Preferences"; why: string; kept: string }[] = [
  {
    name: "refreshToken",
    kind: "Cookie",
    category: "Essential",
    why: "Keeps you signed in. It can't be read by scripts on the page and is only sent when signing in or staying signed in.",
    kept: "7 days, or until you sign out",
  },
  {
    name: "cafton.consent",
    kind: "Local storage",
    category: "Essential",
    why: "Your choice in Cookie settings, so we don't ask again.",
    kept: "Until you clear site data",
  },
  {
    name: "cafton.register.cart, cafton.register.held",
    kind: "Local storage",
    category: "Essential",
    why: "The sale being rung up and sales put on hold at the Register, so a reload doesn't lose them. Kept per business.",
    kept: "Until the sale is charged or cleared",
  },
  {
    name: "cafton.location",
    kind: "Local storage",
    category: "Essential",
    why: "The store or warehouse this device sells and counts stock from. Kept per business.",
    kept: "Until you pick another or clear site data",
  },
  {
    name: "cafton.pending-business-name",
    kind: "Session storage",
    category: "Essential",
    why: 'The business name typed on our home page, carried to "Set up your business".',
    kept: "Until the business is created or the tab is closed",
  },
  {
    name: "theme, cafton.appearance",
    kind: "Local storage",
    category: "Preferences",
    why: "The mode, colors, fonts and text size you picked in Customize or Settings.",
    kept: "Until you change them, turn Preferences off, or clear site data",
  },
  {
    name: "cafton.printer, cafton.register.sound, cafton.register.fullscreen",
    kind: "Local storage",
    category: "Preferences",
    why: "This device's receipt printer settings, scan sound and full-screen choice.",
    kept: "Until you change them, turn Preferences off, or clear site data",
  },
  {
    name: "cafton.sidebar.open-group, cafton.settings.category",
    kind: "Local storage",
    category: "Preferences",
    why: "Which part of the sidebar and of Settings you had open last.",
    kept: "Until you turn Preferences off or clear site data",
  },
];

/**
 * Privacy & cookies: what Cafton POS keeps about people and on their device,
 * why, who else handles it, and how to have it removed. Every statement is
 * about what the app does today; keep it that way when the app changes.
 */
export function PrivacyPage({ contactEmail }: { contactEmail: string | null }) {
  return (
    <LegalPage
      title="Privacy & cookies"
      updated={UPDATED}
      intro={
        <>
          What Cafton POS keeps about you and on your device, why, and how to have it removed. We keep only what the app
          needs to work. We don&apos;t sell data, show ads, or use analytics or tracking cookies. Using Cafton POS is
          also covered by our <LegalLink href={ROUTES.terms}>Terms of Service</LegalLink>.
        </>
      }
    >
      <LegalSection id="collect" title="What we keep">
        <LegalFacts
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
              label: "Your agreement",
              text: "When you agreed to the Terms of Service and this Privacy Policy, and which version of them.",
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
      </LegalSection>

      <LegalSection id="use" title="How we use it">
        <p>
          To run the app: signing you in, keeping each business&apos;s records separate, and sending the emails the app
          needs (sign-up codes, password resets, invitations, and answers to requests for another business). Cafton POS
          staff may look at account and business details to keep the service running and to review requests for another
          business.
        </p>
      </LegalSection>

      <LegalSection id="others" title="Who else handles it">
        <LegalFacts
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
      </LegalSection>

      <LegalSection id="cookies" title="Cookies and storage on your device">
        <p>
          Cafton POS uses one cookie and your browser&apos;s storage, in two kinds. <strong>Essential</strong> ones keep
          you signed in and your sales safe, and are always on. <strong>Preferences</strong> remember choices you made,
          such as your appearance and printer; they&apos;re saved only if you allow them, and without them your choices
          last until you reload the page. The short-lived token that proves who you are is held in memory only, and gone
          when the tab closes.
        </p>
        <div>
          <CookieSettingsButton />
        </div>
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
                      <span className="flex flex-wrap gap-1.5">
                        <Badge variant={item.category === "Essential" ? "default" : "outline"}>{item.category}</Badge>
                        <Badge variant="secondary">{item.kind}</Badge>
                      </span>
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
          On the sign-in and sign-up pages, the Sign in with Google button is loaded from Google, and Google may set its
          own cookies there. Clearing this site&apos;s data in your browser removes everything above and signs you out.
        </p>
      </LegalSection>

      <LegalSection id="keep" title="How long we keep it">
        <p>
          Your account and its details stay until you ask us to delete them. An owner can delete a business in Settings:
          nobody can open it from then on, and its records are kept for at least 30 days in case it was a mistake. After
          that, ask us to remove them for good. Photos no longer used by any product are deleted within two days.
        </p>
      </LegalSection>

      <LegalSection id="rights" title="Your rights">
        <p>
          Under the Data Privacy Act of 2012, you can ask what we keep about you, have it corrected, or have it deleted,
          and object to how it&apos;s used. You can change your password yourself in Settings, and a business&apos;s
          admin can correct your name. For anything else, <LegalContact email={contactEmail} />. If you&apos;re a
          customer or employee of a business using Cafton POS, the business decides what it records about you: ask them
          first, and we&apos;ll help them.
        </p>
        <p>If you think we&apos;ve mishandled your data, you can also complain to the National Privacy Commission.</p>
      </LegalSection>

      <LegalSection id="changes" title="Changes to this page">
        <p>
          If the app starts keeping something new, or anything here changes, we&apos;ll update this page and its date
          first. Anything new that needs your permission will ask for it in Cookie settings before it starts.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
