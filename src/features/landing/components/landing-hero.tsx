import { ArrowDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CustomizeLink } from "./customize-panel";
import { LandingRow } from "./landing-frame";
import { DashboardGlance } from "./previews/dashboard-glance";
import { PreviewFrame } from "./previews/preview-frame";
import { RegisterMock } from "./register-mock";

/**
 * The first screen (#148). In a few seconds it says what Cafton POS is, what
 * it helps run, and how to try it, with the product itself in view:
 *
 * - The headline is capped at 72 px and breaks after "business." from sm up,
 *   so even the widest heading fonts in Customize keep it to two lines.
 * - Under it, the real Register (static here; the working one is the next
 *   section), with today's sales and low stock from the dashboard on its
 *   corner from lg. On a phone the Register shows its phone layout at real
 *   size, never a shrunk desktop.
 */
export function LandingHero() {
  return (
    <LandingRow
      aria-labelledby="hero-title"
      innerClassName="flex flex-col gap-12 pt-[48px] pb-[56px] sm:gap-14 sm:pt-[72px] sm:pb-[72px] lg:pt-[88px] lg:pb-[104px]"
    >
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 text-center">
        <p className="rounded-full border bg-muted/60 px-3 py-1 text-sm font-medium text-muted-foreground">
          Point of sale for cafés and shops in the Philippines
        </p>
        <h1
          id="hero-title"
          className="text-4xl font-semibold tracking-tighter text-balance sm:text-5xl lg:text-6xl xl:text-7xl"
        >
          Run your business. <br className="hidden sm:inline" />
          Not your checkout.
        </h1>
        <p className="max-w-xl text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg">
          A smarter point-of-sale system for cafés and small shops. Manage sales, inventory, and daily reports in one
          place.
        </p>
        <div className="flex flex-col items-center gap-4">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" nativeButton={false} render={<a href="#register" />} className="h-11 px-5 text-base">
              Try the Register
              <ArrowDown data-icon="inline-end" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              nativeButton={false}
              render={<a href="#features" />}
              className="h-11 px-5 text-base"
            >
              Explore features
            </Button>
          </div>
          <CustomizeLink className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            Or customize how it looks
          </CustomizeLink>
        </div>
      </div>

      <div className="relative mx-auto w-full max-w-[1040px]">
        <PreviewFrame
          title="Register"
          description="The Cafton POS Register with an example café: products by category, a cart of four items and its total with VAT, ready to charge."
          eager
          fade={false}
          className="h-[460px] sm:h-[520px] lg:h-[600px]"
        >
          <RegisterMock />
        </PreviewFrame>
        <PreviewFrame
          title="Dashboard"
          description="The dashboard: today's sales of ₱18,240, up 12% on yesterday, and two items running low."
          eager
          fade={false}
          className="absolute -right-6 -bottom-12 hidden w-[320px] shadow-2xl lg:flex"
        >
          <DashboardGlance />
        </PreviewFrame>
      </div>
    </LandingRow>
  );
}
