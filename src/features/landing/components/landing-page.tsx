import { cn } from "@/lib/utils";
import { BusinessBenefits } from "./business-benefits";
import { CapabilitiesStrip } from "./capabilities-strip";
import { CustomizationSection } from "./customization-section";
import { CustomizePanel } from "./customize-panel";
import { FaqSection } from "./faq-section";
import { FinalCta } from "./final-cta";
import { HowItWorks } from "./how-it-works";
import { STRIPES } from "./landing-frame";
import { LandingFooter } from "./landing-footer";
import { LandingHeader } from "./landing-header";
import { LandingHero } from "./landing-hero";
import { LandingMotion } from "./landing-motion";
import { RegisterSection } from "./register-section";
import { WhoSection } from "./who-section";
import { WorkflowSection } from "./workflow-section";

/**
 * The public home page at `/` (#136, #145), laid out like tailwindcss.com: a
 * quiet header, then full-width rows framed by hairlines around one centred
 * column, with diagonal stripes in the gutters. Everyone sees it, signed in
 * or not; only the account action changes. Rendered on the server: the
 * header, the demos and the Customize panel are the client parts.
 *
 * One story, top to bottom: what it is (hero, #148), what it runs (#149),
 * try it (the Register, #150), how it works (#153), the whole flow of stock
 * (#151), make it yours (#154), who it's for (#155), the facts (#156),
 * questions (#158), then the next step (#152).
 *
 * `data-landing` turns on smooth scrolling to sections (globals.css), unless
 * motion is reduced.
 */
export function LandingPage() {
  return (
    <LandingMotion>
      <div data-landing className={cn("flex min-h-svh flex-col", STRIPES)}>
        <a
          href="#main"
          className="sr-only z-50 rounded-lg bg-background px-4 py-2 text-sm font-medium shadow-lg focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <LandingHeader />
        <main id="main" tabIndex={-1} className="flex flex-col outline-none">
          <LandingHero />
          <BusinessBenefits />
          <RegisterSection />
          <HowItWorks />
          <WorkflowSection />
          <CustomizationSection />
          <WhoSection />
          <CapabilitiesStrip />
          <FaqSection />
          <FinalCta />
        </main>
        {/* On a page shorter than the screen, the column runs on down to the footer. */}
        <div aria-hidden className="mx-auto w-full max-w-[1200px] flex-1 bg-background min-[1200px]:border-x" />
        <LandingFooter />
      </div>
      <CustomizePanel />
    </LandingMotion>
  );
}
