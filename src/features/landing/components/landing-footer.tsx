import Link from "next/link";
import { CaftonLogo } from "@/components/shared/cafton-logo";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { COLUMN, GUTTER } from "./landing-frame";

const LINK = "rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground";

/**
 * Only places a visitor can actually go: sections of this page, and the
 * sign-in pages. No links into the app, which a signed-out visitor can't
 * open. A Resources column (FAQ) joins when the FAQ exists (#158), and Get
 * started when there's a sign-up (#145).
 */
const COLUMNS: { title: string; links: { label: string; href: string; page?: boolean }[] }[] = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "#features" },
      { label: "Register demo", href: "#register" },
      { label: "From order to sale", href: "#workflow" },
      { label: "Customization", href: "#customization" },
      { label: "Who it's for", href: "#who" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Sign in", href: ROUTES.login, page: true },
      { label: "Forgot password", href: ROUTES.forgotPassword, page: true },
    ],
  },
];

/** The landing page's footer (#137, #152): the brand, the page's sections, the account pages, the copyright line. */
export function LandingFooter() {
  return (
    <footer className="border-b">
      <div className={cn("mx-auto flex flex-col gap-10 bg-background py-[48px] min-[1200px]:border-x", COLUMN, GUTTER)}>
        <div className="grid gap-10 sm:grid-cols-[2fr_1fr_1fr]">
          <div className="flex flex-col gap-3">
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
                    {link.page ? (
                      <Link href={link.href} className={LINK}>
                        {link.label}
                      </Link>
                    ) : (
                      <a href={link.href} className={LINK}>
                        {link.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <p className="border-t pt-6 text-xs text-muted-foreground">
          © {new Date().getFullYear()} Cafton · Point of sale
        </p>
      </div>
    </footer>
  );
}
