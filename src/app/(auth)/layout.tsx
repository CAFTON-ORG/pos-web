import type { ReactNode } from "react";
import Link from "next/link";
import { ChartNoAxesColumn, PackageCheck, ScanBarcode } from "lucide-react";
import { CaftonLogo } from "@/components/shared/cafton-logo";
import { CookieSettingsLink } from "@/components/shared/cookie-consent";
import { ModeSwitch } from "@/components/shared/mode-switch";
import { CustomizeButton, CustomizePanel } from "@/features/landing/components/customize-panel";
import { ROUTES } from "@/constants/routes";

const HIGHLIGHTS = [
  { icon: ScanBarcode, title: "Fast checkout", text: "Ring up sales, discounts and receipts in seconds." },
  { icon: PackageCheck, title: "Live inventory", text: "Every sale and restock keeps stock levels up to date." },
  { icon: ChartNoAxesColumn, title: "Clear numbers", text: "Today's sales, top items and payment mix at a glance." },
];

/**
 * The frame for every guest page (sign in, set up account, reset password).
 * Desktop: a brand panel beside the form. Phones and tablets: one column with
 * the logo above the form. The form side is `bg-card`, which the floating
 * labels' notch relies on.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-svh bg-card lg:grid-cols-2">
      <BrandPanel />

      <main className="flex min-h-svh min-w-0 flex-col">
        <header className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
          <Link href={ROUTES.home} className="rounded-xl lg:invisible" aria-label="Cafton POS home">
            <CaftonLogo size={32} withWordmark preload />
          </Link>
          {/* As on the landing page's header: Customize (icon-only on phones) and the mode switch. */}
          <div className="flex items-center gap-2">
            <CustomizeButton variant="ghost" labelClassName="max-sm:sr-only" />
            <ModeSwitch />
          </div>
        </header>

        <div className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
          <div className="w-full max-w-sm">{children}</div>
        </div>

        <footer className="px-4 py-5 text-center text-xs text-muted-foreground sm:px-6">
          © {new Date().getFullYear()} Cafton · Point of sale ·{" "}
          <Link href={ROUTES.terms} className="underline-offset-4 hover:text-foreground hover:underline">
            Terms
          </Link>{" "}
          ·{" "}
          <Link href={ROUTES.privacy} className="underline-offset-4 hover:text-foreground hover:underline">
            Privacy &amp; cookies
          </Link>{" "}
          · <CookieSettingsLink className="text-xs text-muted-foreground hover:text-foreground" />
        </footer>
      </main>
      <CustomizePanel />
    </div>
  );
}

function BrandPanel() {
  return (
    <aside className="relative hidden overflow-hidden border-r bg-muted lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-14">
      <TrianglePattern />

      <Link href={ROUTES.home} className="relative w-fit rounded-xl" aria-label="Cafton POS home">
        <CaftonLogo size={40} withWordmark preload wordmarkClassName="text-xl" />
      </Link>

      <div className="relative flex max-w-md flex-col gap-10">
        <div className="flex flex-col gap-3">
          <h2 className="text-3xl font-semibold tracking-tight text-balance xl:text-4xl">
            Run the counter, not the software.
          </h2>
          <p className="text-base text-muted-foreground text-pretty">
            Cafton POS keeps checkout, stock and the day&apos;s numbers in one place, for everyone on shift.
          </p>
        </div>

        <ul className="flex flex-col gap-5">
          {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border bg-background">
                <Icon className="size-4" />
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="text-sm font-medium">{title}</span>
                <span className="text-sm text-muted-foreground">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <p className="relative text-xs text-muted-foreground">Made for Cafton stores.</p>
    </aside>
  );
}

/** The right-pointing triangles from the logo's background, tiled faintly
 * behind the brand panel and fading out toward the bottom. */
function TrianglePattern() {
  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute inset-0 size-full fill-foreground opacity-[0.05] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
    >
      <defs>
        <pattern id="auth-triangles" width="72" height="72" patternUnits="userSpaceOnUse">
          <polygon points="8,6 40,24 8,42" />
          <polygon points="44,42 66,54.5 44,67" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#auth-triangles)" />
    </svg>
  );
}
