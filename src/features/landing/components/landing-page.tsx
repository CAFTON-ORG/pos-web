import { CustomizePanel } from "./customize-panel";
import { FaqSection } from "./faq-section";
import { FinalCta } from "./final-cta";
import { LandingFooter } from "./landing-footer";
import { LandingHeader } from "./landing-header";
import { LandingHero } from "./landing-hero";
import { LandingMotion } from "./landing-motion";
import { LandingScroll } from "./landing-scroll";
import { LandingSplash } from "./landing-splash";
import { MadeForPh } from "./made-for-ph";
import { ProductBento } from "./product-bento";
import { ProductStory } from "./product-story";
import { SaleFlow } from "./sale-flow";

/**
 * The public home page at `/` (#136), in the "shop by day / shop at night"
 * redesign: light mode is the day look, dark mode the night look (the
 * header's switch), and Customize still changes the whole page (see the
 * `[data-landing]` tokens in globals.css). Everyone sees it, signed in or
 * not; only the account action changes. Rendered on the server: the header,
 * the hero's Register, How it works, the account links and the Customize
 * panel are the client parts.
 *
 * One story, top to bottom: what it is (hero), what it runs, one sale
 * through the app (#how), each part on its own stage (#register, #reports),
 * the local details (#ph), questions (#faq), then the next step (#start).
 *
 * On a page load, the app's splash screen covers it until it has loaded
 * (`LandingSplash`).
 *
 * `LandingScroll` moves the page with the scroll (the hero, the floating
 * cards, the parts that come in once). `data-landing` scopes the page's look
 * and motion, and turns on smooth
 * scrolling to sections (globals.css), unless motion is reduced.
 */
export function LandingPage() {
  return (
    <LandingMotion>
      <div data-landing className="flex min-h-svh flex-col overflow-x-clip bg-background font-sans text-foreground">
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
      <LandingScroll />
      <CustomizePanel />
      <LandingSplash />
    </LandingMotion>
  );
}
