import { ArrowUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LandingRow } from "./landing-frame";
import { SessionCta } from "./session-cta";

/**
 * The last word before the footer (#152): one clear next step, on a band in
 * the theme's primary color so it's the strongest thing on its screen in
 * every theme and mode.
 *
 * There is no public sign-up yet (#145), so there's no "Get started": the
 * main action is trying the Register, and the account action is Sign in (or
 * Open dashboard with a session). No made-up registration.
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
          <Button
            size="lg"
            variant="secondary"
            nativeButton={false}
            render={<a href="#register" />}
            className="h-11 px-5 text-base"
          >
            Try the Register
            <ArrowUp data-icon="inline-end" />
          </Button>
          <SessionCta
            size="lg"
            variant="outline"
            // An outline that reads on the primary band, in light and dark.
            className="border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground dark:bg-transparent dark:hover:bg-primary-foreground/10"
          />
        </div>
      </div>
    </LandingRow>
  );
}
