import { cn } from "@/lib/utils";
import { AccessibilitySection } from "./accessibility-section";
import { BusinessBenefits } from "./business-benefits";
import { CustomizePanel } from "./customize-panel";
import { FeatureBento } from "./feature-bento";
import { FinalCta } from "./final-cta";
import { STRIPES } from "./landing-frame";
import { LandingFooter } from "./landing-footer";
import { LandingHeader } from "./landing-header";
import { LandingHero } from "./landing-hero";
import { LandingMotion } from "./landing-motion";
import { RegisterSection } from "./register-section";
import { WhoSection } from "./who-section";
import { WorkflowSection } from "./workflow-section";

/**
 * The public home page at `/` (#136), laid out like tailwindcss.com: a quiet
 * header, then full-width rows framed by hairlines around one centred column,
 * with diagonal stripes in the gutters. Everyone sees it, signed in or not;
 * only the header's main button changes. Rendered on the server: the mode
 * switch, the Customize panel and the demos are the only client parts.
 *
 * Top to bottom: hero (#138), the Register in its device frame (#138, #140),
 * the feature bento (#143, with the light/dark tile from #141), the
 * accessibility try-on (#142), who it's for (#144).
 */
export function LandingPage() {
  return (
    <LandingMotion>
      <div className={cn("flex min-h-svh flex-col", STRIPES)}>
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
          <WorkflowSection />
          <FeatureBento />
          <AccessibilitySection />
          <WhoSection />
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
