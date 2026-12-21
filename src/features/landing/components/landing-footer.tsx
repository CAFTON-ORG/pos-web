import Link from "next/link";
import { Separator } from "@/components/ui/separator";
import { CaftonLogo } from "@/components/shared/cafton-logo";
import { CookieSettingsLink } from "@/components/shared/cookie-consent";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { COLUMN, GUTTER } from "./landing-frame";
import { GetStartedCta, SessionCta, SessionLink } from "./session-cta";

const LINK = "rounded-sm text-[15px] text-muted-foreground transition-colors hover:text-foreground";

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
 * page's sections, the account links, the copyright line. It's always dark:
 * the `dark` class gives it the app's own dark-mode tokens, whatever the
 * page's mode.
 */
export function LandingFooter() {
  return (
    <footer
      className={cn("dark mt-[64px] flex justify-center bg-background pt-[56px] pb-[32px] text-foreground", GUTTER)}
    >
      <div className={cn("flex w-full flex-col gap-14", COLUMN)}>
        {/* Tighter across on phones, so two link columns sit side by side even at 320 px. */}
        <div className="flex flex-wrap gap-x-6 gap-y-10 sm:gap-12">
          <div className="flex min-w-0 flex-[2_1_320px] flex-col gap-[18px]">
            <CaftonLogo size={34} withWordmark wordmarkClassName="text-xl" />
            <p className="max-w-[360px] text-[15px] leading-relaxed text-muted-foreground">
              Checkout, stock and the day&apos;s numbers in one place, for cafés and small shops in the Philippines.
            </p>
            <div className="mt-1.5 flex flex-wrap gap-2.5">
              <GetStartedCta size="lg" arrow={false} className="rounded-full px-5" />
              <SessionCta size="lg" variant="outline" arrow={false} className="rounded-full px-5" />
            </div>
          </div>
          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title} className="min-w-0 flex-[1_1_130px]">
              <h2 className="mb-4 text-[13px] font-semibold tracking-[0.08em] uppercase">{column.title}</h2>
              <ul className="flex flex-col gap-3">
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
          <nav aria-label="Account" className="min-w-0 flex-[1_1_130px]">
            <h2 className="mb-4 text-[13px] font-semibold tracking-[0.08em] uppercase">Account</h2>
            <ul className="flex flex-col gap-3">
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
        <div className="flex flex-col gap-7">
          <Separator />
          <div className="flex flex-wrap justify-between gap-4 text-sm text-muted-foreground">
            <span>© {new Date().getFullYear()} Cafton · Point of sale</span>
            <span>Made for counters in the Philippines</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
