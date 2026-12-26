import Link from "next/link";
import { CaftonLogo } from "@/components/shared/cafton-logo";
import { CookieSettingsLink } from "@/components/shared/cookie-consent";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { COLUMN, PILL, PILL_QUIET } from "./landing-frame";
import { GetStartedCta, SessionCta, SessionLink } from "./session-cta";

const LINK = "inline-block rounded-sm py-[7px] text-sm text-muted-foreground transition-colors hover:text-foreground";

/**
 * Only places a visitor can actually go: sections of the home page (as
 * `/#id`, so they work from the privacy page too), Privacy & cookies, and Sign in
 * (Open dashboard when signed in). No links into the app, which a signed-out
 * visitor can't open, except creating an account (pos-web#177).
 */
const COLUMNS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Product",
    links: [
      { label: "How it works", href: "/#how" },
      { label: "The Register", href: "/#register" },
      { label: "Dashboard & reports", href: "/#reports" },
      { label: "Made for the Philippines", href: "/#ph" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "FAQ", href: "/#faq" },
      { label: "Contact us", href: ROUTES.contact },
      { label: "Terms of Service", href: ROUTES.terms },
      { label: "Privacy & cookies", href: ROUTES.privacy },
    ],
  },
];

/**
 * The landing page's footer (#137, #152): the brand and the two ways on, the
 * page's sections, the account links, the copyright line. It sits on the
 * page's own ground, in the page's mode.
 */
export function LandingFooter() {
  return (
    <footer className={cn(COLUMN, "pt-14 pb-8")}>
      <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 sm:gap-12 lg:grid-cols-[2.2fr_1fr_1fr_1fr]">
        <div className="col-span-full flex flex-col items-start gap-[18px] lg:col-span-1">
          <CaftonLogo size={34} withWordmark wordmarkClassName="text-[22px] font-medium" />
          <p className="max-w-[340px] text-[15px] text-muted-foreground">
            Checkout, stock and the day&apos;s numbers in one place, for cafés and small shops in the Philippines.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <GetStartedCta arrow={false} className={PILL} />
            <SessionCta variant="outline" arrow={false} className={PILL_QUIET} />
          </div>
        </div>
        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="pb-2 text-[15px] font-medium">{column.title}</h2>
            <ul>
              {column.links.map((link) => (
                <li key={link.label}>
                  <a href={link.href} className={LINK}>
                    {link.label}
                  </a>
                </li>
              ))}
              {column.title === "Resources" && (
                <li>
                  <CookieSettingsLink className={LINK} />
                </li>
              )}
            </ul>
          </nav>
        ))}
        <nav aria-label="Account">
          <h2 className="pb-2 text-[15px] font-medium">Account</h2>
          <ul>
            <li>
              <Link href={ROUTES.signUp} className={LINK}>
                Create account
              </Link>
            </li>
            <li>
              <SessionLink className={LINK} />
            </li>
          </ul>
        </nav>
      </div>
      <div className="mt-11 flex flex-wrap justify-between gap-4 border-t border-foreground/9 pt-6 text-sm text-muted-foreground">
        <span>© {new Date().getFullYear()} Cafton · Point of sale</span>
        <span>Made for counters in the Philippines</span>
      </div>
    </footer>
  );
}
