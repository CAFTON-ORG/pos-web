import Link from "next/link";
import { CaftonLogo } from "@/components/shared/cafton-logo";
import { ROUTES } from "@/constants/routes";
import { SETTINGS_PARAM } from "@/features/settings/lib/categories";
import { cn } from "@/lib/utils";
import { CustomizeLink } from "./customize-panel";
import { COLUMN, GUTTER } from "./landing-frame";

const LINK = "rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground";

/** App pages need a sign-in: a signed-out visitor is taken there first. */
const COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "Register", href: ROUTES.register },
      { label: "Sales", href: ROUTES.sales },
      { label: "Inventory", href: ROUTES.inventory },
      { label: "Business reports", href: ROUTES.businessReports },
    ],
  },
  {
    title: "This device",
    links: [{ label: "Printer & Register", href: `${ROUTES.dashboard}?${SETTINGS_PARAM}=printer` }],
    customize: true,
  },
  {
    title: "Account",
    links: [
      { label: "Sign in", href: ROUTES.login },
      { label: "Forgot password", href: ROUTES.forgotPassword },
    ],
  },
];

/** The landing page's footer (#137): the brand, three link columns, the copyright line. */
export function LandingFooter() {
  return (
    <footer className="border-b">
      <div className={cn("mx-auto flex flex-col gap-12 bg-background py-[56px] min-[1200px]:border-x", COLUMN, GUTTER)}>
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <div className="flex flex-col gap-3">
            <CaftonLogo size={28} withWordmark />
            <p className="max-w-xs text-sm text-muted-foreground">
              Checkout, stock and the day&apos;s numbers in one place, for everyone on shift.
            </p>
          </div>
          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title} className="flex flex-col gap-3">
              <h2 className="text-sm font-medium">{column.title}</h2>
              <ul className="flex flex-col gap-2">
                {column.customize && (
                  <li>
                    <CustomizeLink className={LINK}>Appearance</CustomizeLink>
                  </li>
                )}
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link href={link.href} className={LINK}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <p className="border-t pt-6 text-xs text-muted-foreground">© {new Date().getFullYear()} Cafton · Point of sale</p>
      </div>
    </footer>
  );
}
