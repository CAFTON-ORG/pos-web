import { ArrowUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LandingRow } from "./landing-frame";
import { GetStartedCta, SessionCta } from "./session-cta";

/**
 * The last word before the footer (#152): one clear next step, on a band in
 * the theme's primary color so it's the strongest thing on its screen in
 * every theme and mode.
 *
 * The main action is Get started (sign-up, pos-web#177); trying the Register
 * and signing in sit beside it.
 */
export function FinalCta() {
  return (
    <LandingRow aria-labelledby="cta-title" innerClassName="py-[48px] sm:py-[64px] lg:py-[72px]">
      <div className="flex flex-col items-center gap-6 rounded-3xl bg-primary px-6 py-12 text-center text-primary-foreground sm:px-10 sm:py-16">
        <h2
          id="cta-title"
          className="max-w-2xl text-3xl font-semibold tracking-tight text-balance sm:text-4xl lg:text-5xl"
        >
          Ready to simplify your daily operations?
        </h2>
        <p className="max-w-xl text-base text-pretty text-primary-foreground/80 sm:text-lg">
          Explore a smarter way to manage your sales, inventory, and business operations with Cafton POS.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <GetStartedCta size="lg" variant="secondary" />
          <Button
            size="lg"
            variant="outline"
            nativeButton={false}
            render={<a href="#register" />}
            // An outline that reads on the primary band, in light and dark.
            className="h-11 border-primary-foreground/40 bg-transparent px-5 text-base text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground dark:bg-transparent dark:hover:bg-primary-foreground/10"
          >
            Try the Register
            <ArrowUp data-icon="inline-end" />
          </Button>
          <SessionCta
            size="lg"
            variant="ghost"
            arrow={false}
            // Text on the primary band, in light and dark.
            className="text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground dark:hover:bg-primary-foreground/10"
          />
        </div>
      </div>
    </LandingRow>
  );
}
