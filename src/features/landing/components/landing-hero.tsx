import Image from "next/image";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { COLUMN, EYEBROW, PILL, PILL_QUIET } from "./landing-frame";
import { RegisterDemo } from "./register-demo";
import { GetStartedCta } from "./session-cta";

/**
 * The first screen: a café counter, with the header across its top (the
 * section slides up under it, so the picture runs behind it), the
 * promise in one line, the two ways on, and the Register on a tablet that
 * lies back and straightens up as the page scrolls. The counter is a picture
 * by day in light mode (the "shop by day" look) and by night in dark mode
 * ("shop at night"). The screen plays the Register demo on a loop, recorded
 * at the visitor's kind of screen (a phone, a tablet or a desktop); with
 * reduced motion it's the still screenshot (see `RegisterDemo`).
 *
 * The lines rise in one after another on load (`landing-enter`); as the page
 * scrolls, the tablet straightens up, the text rises and the photo drifts
 * slower than the page (`LandingScroll`). All of it stays still with reduced
 * motion.
 */
export function LandingHero() {
  return (
    <section
      id="top"
      aria-labelledby="hero-title"
      className="relative -mt-[72px] overflow-clip pt-[72px] pb-[72px] text-center outline-none sm:-mt-[84px] sm:pt-[84px] sm:pb-[116px]"
    >
      {/* The counter behind it all: the same scene by day and at night, one for each mode. */}
      <div data-landing-backdrop aria-hidden className="absolute inset-0">
        <Image
          src="/landing/hero-day.jpg"
          alt=""
          fill
          preload
          sizes="100vw"
          className="object-cover object-bottom dark:hidden"
        />
        <Image
          src="/landing/hero-night.jpg"
          alt=""
          fill
          sizes="100vw"
          className="hidden object-cover object-bottom mask-b-from-84% dark:block"
        />
      </div>

      <div className={cn("relative pt-[52px] sm:pt-[84px]", COLUMN)}>
        <div data-landing-lift>
          <p className={cn(EYEBROW, "landing-enter text-balance")}>
            Point of sale for cafés and shops in the Philippines
          </p>
          <h1
            id="hero-title"
            className="landing-enter mt-[18px] font-heading text-[40px] leading-[1.06] font-medium tracking-[-2.2px] text-balance [--landing-delay:0.08s] sm:text-[56px] md:text-[72px]"
          >
            Run your business.
            <br />
            Not your checkout.
          </h1>
          <p className="landing-enter mx-auto mt-6 max-w-[640px] text-lg text-balance text-landing-lede [--landing-delay:0.18s]">
            One point of sale for the counter, the stockroom and the back office. Ring up sales, keep stock honest and
            see the day&apos;s numbers, on any screen you already have.
          </p>
          <div className="landing-enter mt-[30px] flex flex-wrap justify-center gap-3 [--landing-delay:0.28s]">
            <GetStartedCta arrow={false} className={PILL} />
            <Button variant="outline" nativeButton={false} render={<a href="#register" />} className={PILL_QUIET}>
              See the Register
            </Button>
          </div>
        </div>

        {/* The Register demo in a dark bezel, shaped like the visitor's own screen. On a phone the
            outer corners follow the screen's: 30 px inside plus the 10 px bezel makes 40 px. */}
        <div className="landing-enter relative mx-auto mt-16 max-w-[980px] max-sm:max-w-[290px] sm:max-lg:max-w-[540px] [--landing-delay:0.36s] [animation-duration:1.4s]!">
          <div
            data-landing-tilt
            className="relative rounded-[40px] border-[3px] border-landing-bezel-edge bg-landing-bezel p-[7px] shadow-[0_9px_20px_rgb(0_0_0/29%),0_37px_37px_rgb(0_0_0/24%),0_84px_50px_rgb(0_0_0/14%)] will-change-transform sm:rounded-[30px] sm:border-4 sm:p-4"
          >
            <RegisterDemo
              bare
              preload
              sizes="(min-width: 64rem) 940px, (min-width: 40rem) 500px, 270px"
              className="h-auto w-full rounded-[14px] max-sm:rounded-[30px] sm:max-lg:rounded-[18px]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
