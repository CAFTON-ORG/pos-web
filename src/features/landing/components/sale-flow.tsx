"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DEVICE_SHOTS, SCREENSHOTS } from "../lib/screenshots";
import { prefersStill } from "../lib/motion-preview";
import {
  COLUMN,
  EYEBROW,
  HALO,
  HEADER_HEIGHT,
  LEAD,
  SCROLL_MARGIN,
  SECTION_Y,
  SectionTitle,
  Shot,
} from "./landing-frame";
import { RegisterDemo } from "./register-demo";

/** How far the page scrolls through the four steps while the section is held in place, in px. */
const TRAVEL = 1800;

/** Section padding above the held part, in px (`SECTION_Y` at lg). */
const PAD = 46;

type Step = {
  name: string;
  title: string;
  text: string;
  /** The step's screen inside each step, below lg. */
  inline: ReactNode;
  /** Where the stage zooms in on the desktop screen, as a transform origin. */
  focus: string;
};

const FRAME = "mt-[18px] rounded-[14px] border-[6px] border-device";

const STEPS: Step[] = [
  {
    name: "Register",
    title: "Ring it up",
    text: "Tap the photo, or press F2 and scan a barcode.",
    inline: (
      <div className={cn(FRAME, "overflow-hidden")}>
        <RegisterDemo sizes="(min-width: 40rem) 628px, 90vw" className="h-auto w-full" />
      </div>
    ),
    focus: "100% 34%",
  },
  {
    name: "Checkout",
    title: "Take payment",
    text: "Cash with change, GCash or card. F12 charges.",
    inline: (
      <Shot
        shot={{ ...SCREENSHOTS.currentSalePhone, alt: "The current sale, total ₱480, ready to charge" }}
        sizes="(min-width: 40rem) 390px, 56vw"
        className={cn(FRAME, "mx-auto h-auto w-[62%]")}
      />
    ),
    focus: "100% 100%",
  },
  {
    name: "Inventory",
    title: "Stock goes down",
    text: "Every sale takes what was sold off the shelf.",
    inline: (
      <Shot
        shot={DEVICE_SHOTS.inventoryOverview}
        sizes="(min-width: 40rem) 628px, 90vw"
        className={cn(FRAME, "h-auto w-full")}
      />
    ),
    focus: "100% 70%",
  },
  {
    name: "Dashboard",
    title: "See it all",
    text: "Sales, profit and what to reorder, updated live.",
    inline: (
      <Shot
        shot={DEVICE_SHOTS.dashboard}
        sizes="(min-width: 40rem) 628px, 90vw"
        className={cn(FRAME, "h-auto w-full")}
      />
    ),
    focus: "100% 32%",
  },
];

/** Where the held part sits on screen, or null when the section isn't held. */
type Pin = { height: number; top: number };

/**
 * Holds the section in place while the page scrolls through its four steps,
 * from lg up, on a screen no taller than 1500 px, unless motion is reduced.
 * Returns the hold and the step the scroll has reached.
 */
function useStepScroll(section: React.RefObject<HTMLElement | null>, stage: React.RefObject<HTMLElement | null>) {
  const [pin, setPin] = useState<Pin | null>(null);
  const [step, setStep] = useState(0);
  const pinRef = useRef<Pin | null>(null);

  useEffect(() => {
    const el = section.current;
    const held = stage.current;
    if (!el || !held) return;

    const fit = () => {
      const vh = window.innerHeight;
      const ok = vh <= 1500 && el.clientWidth >= 1000 && !prefersStill();
      const height = held.offsetHeight;
      // Centred in the screen below the sticky header, or as far up as it has to go to fit.
      const room = vh - HEADER_HEIGHT;
      const top = room > height ? HEADER_HEIGHT + Math.round((room - height) / 2) : vh - height - 16;
      const next = ok ? { height, top } : null;
      const current = pinRef.current;
      if (next?.height === current?.height && next?.top === current?.top) return;
      pinRef.current = next;
      setPin(next);
    };
    const track = () => {
      const current = pinRef.current;
      if (!current) return;
      const progress = (current.top - (el.getBoundingClientRect().top + PAD)) / TRAVEL;
      setStep(Math.max(0, Math.min(STEPS.length - 1, Math.floor(progress * STEPS.length))));
    };

    fit();
    track();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    observer.observe(held);
    window.addEventListener("resize", fit);
    window.addEventListener("scroll", track, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
      window.removeEventListener("scroll", track);
    };
  }, [section, stage]);

  /** Show a step: scroll to it while held, or just switch to it. */
  function go(index: number) {
    const el = section.current;
    if (!pin || !el) {
      setStep(index);
      return;
    }
    const y =
      window.scrollY + el.getBoundingClientRect().top + PAD - pin.top + (TRAVEL * (index + 0.45)) / STEPS.length;
    window.scrollTo({ top: y, behavior: prefersStill() ? "auto" : "smooth" });
  }

  return { pin, step, go };
}

/**
 * How it works together (#153): one sale in four steps. From lg the section
 * holds still while the page scrolls, and each step lights in turn: its row
 * on the left, and on the right the app's own screen for it, zoomed in on
 * the part that matters (the Register demo, the sale with the phone beside
 * it, the stock list, the dashboard). A step's title is a button that jumps
 * to it. Below lg, or with reduced motion, it's a plain list, each step with
 * its screen in the visitor's device's layout.
 */
export function SaleFlow() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const { pin, step, go } = useStepScroll(sectionRef, stageRef);

  const shot = (index: number): CSSProperties => ({
    opacity: step === index ? 1 : 0,
    transform: step === index ? "none" : `translateY(${index > step ? 9 : -9}%)`,
    zIndex: step === index ? 2 : 1,
  });
  const zoom = (index: number): CSSProperties => ({
    transformOrigin: STEPS[index].focus,
    transform: step === index ? "scale(1.22)" : "scale(1)",
  });
  const ZOOMED =
    "block size-full object-cover transition-transform duration-[1.3s] ease-[cubic-bezier(.3,.6,.2,1)] motion-reduce:transition-none";
  const LAYER =
    "absolute inset-0 overflow-hidden transition-[opacity,transform] duration-700 ease-[cubic-bezier(.2,.7,.2,1)] motion-reduce:transition-none";

  return (
    <section
      ref={sectionRef}
      id="how"
      tabIndex={-1}
      aria-labelledby="how-title"
      style={pin ? { height: pin.height + 2 * PAD + TRAVEL } : undefined}
      className={cn(SECTION_Y, SCROLL_MARGIN, "outline-none")}
    >
      <div ref={stageRef} style={pin ? { position: "sticky", top: pin.top } : undefined} className={COLUMN}>
        <div className="landing-rise text-center">
          <p className={EYEBROW}>How it works together</p>
          <SectionTitle id="how-title" className="mt-3.5">
            One sale, from the counter to the report.
          </SectionTitle>
          <p className={cn(LEAD, "mt-3.5")}>Four steps, and every screen already knows what the last one did.</p>
        </div>

        <div className="mt-[38px] grid justify-center gap-11 max-lg:grid-cols-[minmax(0,640px)] lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
          <ol className="relative flex flex-col justify-between gap-1.5">
            {/* The line down the step numbers, filled as far as the current step. */}
            <li
              aria-hidden
              className="absolute top-[58px] bottom-[58px] left-[37px] hidden w-[3px] rounded-full bg-foreground/18 lg:block"
            >
              <div
                className="rounded-full bg-landing-accent transition-[height] duration-600 ease-out motion-reduce:transition-none"
                style={{ height: `${step * 33.34}%` }}
              />
            </li>
            {STEPS.map((item, index) => {
              const on = step === index;
              return (
                <li
                  key={item.name}
                  className={cn(
                    "relative flex gap-[18px] rounded-[18px] border border-transparent py-[18px] transition-[background-color,border-color] duration-450 motion-reduce:transition-none lg:px-[18px]",
                    on && "lg:border-landing-accent lg:bg-card",
                  )}
                >
                  <span
                    aria-hidden
                    className="relative z-1 grid size-10 flex-none place-items-center rounded-full border-2 border-landing-accent bg-card font-heading text-[17px] font-medium"
                  >
                    {index + 1}
                  </span>
                  <div
                    className={cn(
                      "min-w-0 flex-1 transition-opacity duration-450 motion-reduce:transition-none",
                      !on && "lg:opacity-70 lg:hover:opacity-100",
                    )}
                  >
                    <p className={cn(EYEBROW, "text-[11px]")}>
                      0{index + 1} · {item.name}
                    </p>
                    <h3 className="mt-0.5">
                      {/* The whole row is the button's target (after:inset-0); the ring shows on the row. */}
                      <Button
                        variant="ghost"
                        aria-pressed={on}
                        onClick={() => go(index)}
                        className="static h-auto rounded-none border-0 bg-transparent p-0 text-left font-heading text-[25px] leading-tight font-medium tracking-[-0.4px] whitespace-normal after:absolute after:inset-0 after:rounded-[18px] hover:bg-transparent focus-visible:ring-0 focus-visible:after:outline-2 focus-visible:after:outline-ring aria-pressed:bg-transparent dark:hover:bg-transparent"
                      >
                        {item.title}
                      </Button>
                    </h3>
                    <p className="mt-1 text-[15px] leading-normal text-muted-foreground">{item.text}</p>
                    <div className="lg:hidden">{item.inline}</div>
                  </div>
                </li>
              );
            })}
          </ol>

          {/* The stage: the app's screen for the current step, on a desktop screen. */}
          <div className="relative self-center max-lg:hidden">
            <div aria-hidden className={cn(HALO, "absolute -inset-x-[60px] -top-[30px] -bottom-[50px]")} />
            <div className="relative rounded-[28px] border-2 border-landing-device-edge bg-device p-3.5 shadow-[0_36px_70px_var(--landing-float-shade)]">
              <div className="relative aspect-1382/865 overflow-hidden rounded-[15px] bg-background">
                <div className={LAYER} style={shot(0)} inert={step !== 0}>
                  <RegisterDemo only="desktop" controlsInside sizes="640px" className="size-full object-cover" />
                </div>
                <div className={LAYER} style={shot(1)} inert={step !== 1}>
                  <div className={ZOOMED} style={zoom(1)}>
                    <Shot shot={SCREENSHOTS.registerDesktop} sizes="640px" className="size-full object-cover" />
                  </div>
                  <div className="absolute bottom-[22px] left-[26px] w-[186px] rounded-[27px] border-2 border-landing-device-edge bg-device p-[7px] shadow-[0_24px_50px_rgb(0_0_0/45%)]">
                    <Shot
                      shot={{ ...SCREENSHOTS.currentSalePhone, alt: "The same sale on a phone, total ₱480" }}
                      sizes="172px"
                      className="w-full rounded-[19px]"
                    />
                  </div>
                </div>
                <div className={LAYER} style={shot(2)} inert={step !== 2}>
                  <div className={ZOOMED} style={zoom(2)}>
                    <Shot shot={SCREENSHOTS.inventory} sizes="640px" className="size-full object-cover" />
                  </div>
                </div>
                <div className={LAYER} style={shot(3)} inert={step !== 3}>
                  <div className={ZOOMED} style={zoom(3)}>
                    <Shot shot={SCREENSHOTS.dashboard} sizes="640px" className="size-full object-cover" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
