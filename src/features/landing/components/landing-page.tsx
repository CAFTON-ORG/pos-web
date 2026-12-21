import { CustomizePanel } from "./customize-panel";
import { FaqSection } from "./faq-section";
import { FinalCta } from "./final-cta";
import { LandingFooter } from "./landing-footer";
import { LandingHeader } from "./landing-header";
import { LandingHero } from "./landing-hero";
import { LandingMotion } from "./landing-motion";
import { LandingSplash } from "./landing-splash";
import { MadeForPh } from "./made-for-ph";
import { ProductBento } from "./product-bento";
import { ProductStory } from "./product-story";
import { SaleFlow } from "./sale-flow";

/**
 * The public home page at `/` (#136): a floating header, then cards on a
 * muted ground, with screenshots of the app itself. Everyone sees it, signed
 * in or not; only the account action changes. Rendered on the server: the
 * header, the account links and the Customize panel are the client parts.
 *
 * It's drawn with theme tokens only, so it follows the device's appearance,
 * and Customize (in the header) changes the whole page as it's used.
 *
 * One story, top to bottom: what it is (hero), what it runs (#how), one sale
 * through the app, each part on its own stage (#register, #reports), the
 * local details (#ph), questions (#faq), then the next step.
 *
 * On a page load, the app's splash screen covers it until it has loaded
 * (`LandingSplash`).
 *
 * `data-landing` turns on smooth scrolling to sections (globals.css), unless
 * motion is reduced.
 */
export function LandingPage() {
  return (
    <LandingMotion>
      <div data-landing className="flex min-h-svh flex-col overflow-x-clip bg-muted">
        <a
          href="#main"
          className="sr-only z-50 rounded-lg bg-background px-4 py-2 text-sm font-medium shadow-lg focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <LandingHeader />
        <main id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">
          <LandingHero />
          <ProductBento />
          <SaleFlow />
          <ProductStory />
          <MadeForPh />
          <FaqSection />
          <FinalCta />
        </main>
        <LandingFooter />
      </div>
      <CustomizePanel />
      <LandingSplash />
    </LandingMotion>
  );
}
