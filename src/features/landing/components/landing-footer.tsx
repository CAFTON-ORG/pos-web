import Link from "next/link";
import { CaftonLogo } from "@/components/shared/cafton-logo";
import { cn } from "@/lib/utils";
import { COLUMN, GUTTER } from "./landing-frame";
import { ROUTES } from "@/constants/routes";
import { SessionLink } from "./session-cta";

const LINK = "rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground";

/**
 * Only places a visitor can actually go: sections of this page, and Sign in
 * (Open dashboard when signed in). No links into the app, which a signed-out
 * visitor can't open, except creating an account (pos-web#177).
 */
const COLUMNS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "#features" },
      { label: "Register demo", href: "#register" },
      { label: "How it works", href: "#how" },
      { label: "Customization", href: "#customization" },
    ],
  },
  {
    title: "Resources",
    links: [{ label: "FAQ", href: "#faq" }],
  },
];

/** The landing page's footer (#137, #152): the brand, the page's sections, the FAQ, the account action, the copyright line. */
export function LandingFooter() {
  return (
    <footer className="border-b">
      <div className={cn("mx-auto flex flex-col gap-10 bg-background py-[48px] min-[1200px]:border-x", COLUMN, GUTTER)}>
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-[2fr_1fr_1fr_1fr]">
          <div className="col-span-2 flex flex-col gap-3 sm:col-span-1">
            <CaftonLogo size={28} withWordmark />
            <p className="max-w-xs text-sm text-muted-foreground">
              Checkout, stock, purchasing and the day&apos;s numbers in one place, for everyone on shift.
            </p>
          </div>
          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title} className="flex flex-col gap-3">
              <h2 className="text-sm font-medium">{column.title}</h2>
              <ul className="flex flex-col gap-2">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <a href={link.href} className={LINK}>
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          <nav aria-label="Account" className="flex flex-col gap-3">
            <h2 className="text-sm font-medium">Account</h2>
            <ul className="flex flex-col gap-2">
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
        <p className="border-t pt-6 text-xs text-muted-foreground">
          © {new Date().getFullYear()} Cafton · Point of sale
        </p>
      </div>
    </footer>
  );
}
