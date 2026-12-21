import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SCREENSHOTS } from "../lib/screenshots";
import { GUTTER, Shot } from "./landing-frame";
import { RevealGroup, RevealItem } from "./reveal";
import { HeroTilt, HeroWatermark } from "./scroll-motion";
import { GetStartedCta } from "./session-cta";

/** Three facts under the terminal, each checked against the app: payment methods, the Register's keys, its layouts. */
const FACTS = [
  { label: "Ways to pay", value: "Cash · GCash · Card" },
  { label: "Shortcuts", value: "F2 · F4 · F12" },
  { label: "Screens", value: "Phone · Tablet · Desk" },
];

/**
 * The first screen (#148): what it is in one line, the two ways on, and the
 * Register itself on a terminal tilted back on its stand. A faint CAFTON
 * sits behind it all. As the page scrolls, the terminal turns up to face the
 * reader and the CAFTON drifts back.
 */
export function LandingHero() {
  return (
    <section
      id="top"
      aria-labelledby="hero-title"
      className={cn("relative flex flex-col items-center pt-[48px] pb-[24px] text-center", GUTTER)}
    >
      {/* Clipped to the hero itself: on a phone the word is wider than the screen, and a browser without
          overflow-x: clip (the page's own guard, Safari before 16) would let it scroll sideways. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <HeroWatermark className="absolute top-[10px] left-1/2 -translate-x-1/2 text-[clamp(120px,22vw,330px)] leading-none font-extrabold tracking-[-0.04em] whitespace-nowrap text-primary/5 select-none">
          CAFTON
        </HeroWatermark>
      </div>

      <p className="relative mb-6 rounded-full border border-border/60 bg-card/80 px-4 py-2 text-sm font-medium text-primary shadow-xs">
        Point of sale for cafés and shops in the Philippines
      </p>
      <h1
        id="hero-title"
        className="relative max-w-[960px] text-[clamp(44px,6.4vw,86px)] leading-[1.02] font-bold tracking-[-0.035em] text-balance"
      >
        Run your business.
        <br />
        Not your checkout.
      </h1>
      <p className="relative mt-6 max-w-[640px] text-[clamp(17px,1.6vw,20px)] leading-relaxed text-pretty text-muted-foreground">
        One point of sale for the counter, the stockroom and the back office. Ring up sales, keep stock honest and see
        the day&apos;s numbers, on any screen you already have.
      </p>
      {/* On phones the two don't fit side by side, so they stack at full width rather than as two odd-sized pills. */}
      <div className="relative mt-9 flex flex-wrap justify-center gap-3 max-sm:w-full max-sm:max-w-[400px] max-sm:flex-col">
        <GetStartedCta size="lg" arrow={false} className="h-[52px] rounded-full px-7 shadow-xl shadow-primary/30 dark:shadow-shade/40" />
        <Button
          size="lg"
          variant="outline"
          nativeButton={false}
          render={<a href="#register" />}
          className="h-[52px] rounded-full border-transparent bg-card px-7 text-base shadow-lg shadow-shade/10"
        >
          See the Register
        </Button>
      </div>

      {/* The terminal: the screen tilted back from its bottom edge, on a neck and a base. */}
      <div className="relative mt-10 flex w-full max-w-[920px] flex-col items-center perspective-[2200px]">
        {/* Tilted back at rest; it turns up to face the reader as the page scrolls (`--tilt`, 1 to 0). */}
        <HeroTilt className="w-full origin-bottom rounded-[30px] bg-device p-[14px] shadow-2xl shadow-shade/30 rotate-x-[calc(18deg*var(--tilt,1))] sm:rotate-x-[calc(26deg*var(--tilt,1))]">
          <Shot
            shot={SCREENSHOTS.registerDesktop}
            sizes="(min-width: 968px) 892px, 92vw"
            preload
            className="h-auto w-full rounded-[18px]"
          />
        </HeroTilt>
        <div
          aria-hidden
          className="-mt-1.5 h-[56px] w-[90px] rounded-b-[10px] bg-device-stand sm:h-[80px] sm:w-[130px]"
        />
        <div
          aria-hidden
          className="h-[14px] w-[220px] rounded-full bg-device-stand shadow-xl shadow-shade/20 sm:h-[18px] sm:w-[340px]"
        />
      </div>

      <RevealGroup as="dl" className="relative mt-8 flex w-full max-w-[980px] flex-wrap justify-around gap-8">
        {FACTS.map((fact) => (
          <RevealItem key={fact.label} className="flex min-w-[160px] flex-col items-center gap-2">
            <dt className="order-2 font-mono text-xs tracking-[0.16em] text-muted-foreground uppercase">
              {fact.label}
            </dt>
            <dd className="order-1 text-[26px] font-semibold tracking-tight sm:text-[34px]">{fact.value}</dd>
          </RevealItem>
        ))}
      </RevealGroup>
    </section>
  );
}
