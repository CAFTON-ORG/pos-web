"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { prefersStill, useMotionPreview } from "../lib/motion-preview";
import { FLOW_SHOTS } from "../lib/screenshots";
import { subscribeSoftScroll } from "../lib/soft-scroll";
import { COLUMN, EYEBROW, HEADER_HEIGHT, LEAD, SCROLL_MARGIN, SECTION_Y, SectionTitle, Shot } from "./landing-frame";
import { RegisterDemo } from "./register-demo";

/** How far the page scrolls through the four steps while the section is held in place, in px. */
const TRAVEL = 1800;

/** Section padding above the held part, in px (`SECTION_Y` at lg). */
const PAD = 46;

const EXPO = "ease-[cubic-bezier(.16,1,.3,1)]";

/** A step's icon, drawn on a 24 px grid (stroke paths, so it can draw itself as the step lights). */
const ICONS = {
  scan: "M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 8.5v7M12 8.5v7M16 8.5v7",
  card: "M5 6h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2ZM3 10.5h18M7 14.5h3",
  box: "M12 3l8 4.5v9L12 21l-8-4.5v-9ZM4 7.5l8 4.5 8-4.5M12 12v9",
  chart: "M4 4v15a1 1 0 0 0 1 1h15M9 16v-4M13.5 16V8M18 16v-6",
};

const FRAME = "mx-auto mt-4 block h-auto rounded-[14px] border border-foreground/12";

const STEPS: { name: string; title: string; text: string; icon: string; inline: ReactNode }[] = [
  {
    name: "Register",
    title: "Ring it up",
    text: "Tap the photo, or press F2 and scan a barcode.",
    icon: ICONS.scan,
    // Below lg, the Register demo in the visitor's device's layout.
    inline: (
      <div className={cn(FRAME, "w-full overflow-hidden")}>
        <RegisterDemo sizes="(min-width: 40rem) 570px, 90vw" controlsInside className="h-auto w-full" />
      </div>
    ),
  },
  {
    name: "Checkout",
    title: "Take payment",
    text: "Cash with change, GCash or card. F12 charges.",
    icon: ICONS.card,
    inline: (
      <Shot shot={FLOW_SHOTS.currentSale} sizes="(min-width: 40rem) 420px, 66vw" className={cn(FRAME, "w-[74%]")} />
    ),
  },
  {
    name: "Inventory",
    title: "Stock goes down",
    text: "Every sale takes what was sold off the shelf.",
    icon: ICONS.box,
    inline: <Shot shot={FLOW_SHOTS.stockList} sizes="(min-width: 40rem) 570px, 90vw" className={cn(FRAME, "w-full")} />,
  },
  {
    name: "Dashboard",
    title: "See it all",
    text: "Sales, profit and what to reorder, updated live.",
    icon: ICONS.chart,
    inline: (
      <Shot shot={FLOW_SHOTS.dashboardCards} sizes="(min-width: 40rem) 570px, 90vw" className={cn(FRAME, "w-full")} />
    ),
  },
];

/** Where the held part sits on screen, and how far it's scaled to fit, or null when the section isn't held. */
type Pin = { height: number; top: number; scale: number };

/**
 * Holds the section in place while the page scrolls through its four steps:
 * from lg up, on a screen no taller than 1500 px, unless motion is reduced.
 * A held part taller than the screen is scaled down to fit (to 70% at most).
 * Follows the softened scroll, so the steps glide with the wheel. Writes
 * each step's progress (0 to 1) straight to its row as `--p`, without
 * re-rendering, and returns the hold and the step the scroll has reached.
 */
function useStepScroll(section: React.RefObject<HTMLElement | null>, stage: React.RefObject<HTMLElement | null>) {
  const preview = useMotionPreview();
  const [pin, setPin] = useState<Pin | null>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const el = section.current;
    const held = stage.current;
    if (!el || !held) return;
    let current: Pin | null = null;

    const rows = () => el.querySelectorAll<HTMLElement>("[data-step]");
    const fit = () => {
      const vh = window.innerHeight;
      const ok = vh <= 1500 && el.clientWidth > 1000 && !prefersStill();
      const height = held.offsetHeight;
      const scale = Math.max(0.7, Math.min(1, (vh - 100) / height));
      // Centred in the screen below the header.
      const top = Math.round(HEADER_HEIGHT + Math.max(0, (vh - HEADER_HEIGHT - height * scale) / 2));
      const next = ok ? { height, top, scale } : null;
      if (next?.height === current?.height && next?.top === current?.top && next?.scale === current?.scale) return;
      current = next;
      setPin(next);
      if (!next) rows().forEach((row) => row.style.removeProperty("--p"));
    };

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    observer.observe(held);
    window.addEventListener("resize", fit);
    const unsubscribe = subscribeSoftScroll(({ lag }) => {
      if (!current) return;
      const progress = (current.top - (el.getBoundingClientRect().top + lag + PAD)) / TRAVEL;
      rows().forEach((row, index) =>
        row.style.setProperty("--p", Math.max(0, Math.min(1, progress * STEPS.length - index)).toFixed(4)),
      );
      setStep(Math.max(0, Math.min(STEPS.length - 1, Math.floor(progress * STEPS.length + 0.01))));
    });
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
      unsubscribe();
    };
  }, [section, stage, preview]);

  /** Show a step: scroll to it while held, or just open it. */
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
 * How it works together (#153): one sale in four steps.
 *
 * From lg the section holds still while the page scrolls, and the steps
 * light one after another. The step on show fills its icon tile (the icon
 * draws itself), grows its title to full size and opens its line of text; a
 * thin line under each step fills as the scroll goes through it. Beside them,
 * a stage of the page's color shows the app's own screens, which slide and
 * settle for each step: the Register with a tile being tapped, the current
 * sale rising over it, the stock list sliding in, then the dashboard's cards
 * with the sales summary. A step's title is a button that jumps to it.
 *
 * Below lg, or with reduced motion, every step is open, each with its screen
 * (the Register demo, in the visitor's device's layout, for the first).
 */
export function SaleFlow() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const { pin, step, go } = useStepScroll(sectionRef, stageRef);
  const held: CSSProperties | undefined = pin
    ? {
        position: "sticky",
        top: pin.top,
        transformOrigin: "50% 0",
        transform: pin.scale < 1 ? `scale(${pin.scale})` : undefined,
      }
    : undefined;

  return (
    <section
      ref={sectionRef}
      id="how"
      tabIndex={-1}
      aria-labelledby="how-title"
      style={pin ? { height: pin.height + 2 * PAD + TRAVEL } : undefined}
      className={cn(SECTION_Y, SCROLL_MARGIN, "outline-none")}
    >
      <div ref={stageRef} style={held} className={COLUMN}>
        <div data-reveal="text" className="text-center">
          <p className={EYEBROW}>How it works together</p>
          <SectionTitle id="how-title" className="mt-3.5">
            One sale, from the counter to the report.
          </SectionTitle>
          <p className={cn(LEAD, "mt-3.5")}>Four steps, and every screen already knows what the last one did.</p>
        </div>

        <div className="mt-[38px] grid items-center justify-center gap-12 max-lg:grid-cols-[minmax(0,640px)] lg:grid-cols-[minmax(0,350px)_minmax(0,1fr)]">
          <ol>
            {STEPS.map((item, index) => {
              const state = index === step ? "on" : index < step ? "past" : "next";
              return (
                <li
                  key={item.name}
                  data-step={state}
                  data-reveal="block"
                  className="group/step relative flex gap-[18px] overflow-clip py-5"
                >
                  {/* The icon tile: a circle of the page's color fills it as the step lights (always filled below lg). */}
                  <span
                    aria-hidden
                    className={cn(
                      "relative grid size-[52px] flex-none place-items-center overflow-hidden rounded-2xl bg-landing-step-tile text-primary-foreground transition-[color,border-radius] duration-800 motion-reduce:transition-none",
                      EXPO,
                      "before:absolute before:inset-0 before:rounded-full before:bg-primary before:[transform:scale(1.5)] before:transition-transform before:duration-800 motion-reduce:before:transition-none",
                      "lg:text-landing-step-idle lg:before:[transform:scale(0)] lg:group-data-[step=on]/step:rounded-[18px] lg:group-data-[step=on]/step:text-primary-foreground lg:group-data-[step=on]/step:before:[transform:scale(1.5)] lg:group-data-[step=past]/step:text-landing-accent",
                    )}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="landing-step-icon relative size-6 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.7]"
                    >
                      <path pathLength={1} d={item.icon} />
                    </svg>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={cn(EYEBROW, "text-[11px]")}>
                      0{index + 1} · {item.name}
                    </p>
                    <h3>
                      {/* The whole row is the button's target (after:); its focus ring sits on the title. */}
                      <Button
                        variant="ghost"
                        aria-expanded={index === step}
                        onClick={() => go(index)}
                        className={cn(
                          "static block h-auto origin-left rounded-md border-0 bg-transparent p-0 text-left font-heading text-[28px] leading-[1.2] font-medium tracking-[-0.6px] whitespace-normal text-foreground transition-[transform,color] duration-800 after:absolute after:-inset-x-[400px] after:-top-[34px] after:-bottom-[14px] after:-left-[90px] hover:bg-transparent hover:text-foreground focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-[6px] focus-visible:outline-ring aria-expanded:bg-transparent motion-reduce:transition-none dark:hover:bg-transparent",
                          EXPO,
                          "lg:scale-80 lg:text-landing-step-idle lg:group-data-[step=on]/step:scale-100 lg:group-data-[step=on]/step:text-foreground",
                        )}
                      >
                        {item.title}
                      </Button>
                    </h3>
                    {/* The line of text opens under the title (always open below lg). */}
                    <div
                      className={cn(
                        "grid grid-rows-[1fr] transition-[grid-template-rows] duration-800 motion-reduce:transition-none lg:grid-rows-[0fr] lg:group-data-[step=on]/step:grid-rows-[1fr]",
                        EXPO,
                      )}
                    >
                      <div className="min-h-0 overflow-hidden">
                        <p
                          className={cn(
                            "pt-1.5 text-base leading-normal text-muted-foreground transition-[opacity,transform] duration-[300ms,800ms] motion-reduce:transition-none lg:min-h-[54px] lg:translate-y-4 lg:opacity-0",
                            EXPO,
                            "lg:group-data-[step=on]/step:translate-y-0 lg:group-data-[step=on]/step:opacity-100 lg:group-data-[step=on]/step:delay-[150ms,80ms] lg:group-data-[step=on]/step:duration-[600ms,900ms]",
                          )}
                        >
                          {item.text}
                        </p>
                      </div>
                    </div>
                    <div className="lg:hidden">{item.inline}</div>
                  </div>
                  {/* How far the scroll has gone through this step: filled past it, fainter once passed. */}
                  <span
                    aria-hidden
                    className="absolute inset-x-0 bottom-0 hidden h-0.5 rounded-full bg-foreground/14 lg:block"
                  >
                    <span className="absolute inset-0 origin-left rounded-full bg-landing-accent transition-opacity duration-600 [transform:scaleX(var(--p,var(--d,0)))] group-data-[step=on]/step:[--d:1] group-data-[step=past]/step:[--d:1] group-data-[step=past]/step:opacity-45" />
                  </span>
                </li>
              );
            })}
          </ol>

          {/* The stage: the app's screens for the step on show (data-view), from lg. */}
          <div
            data-view={step}
            data-reveal="panel"
            className="relative aspect-740/490 overflow-hidden rounded-[28px] bg-linear-150 from-landing-stage-from via-landing-stage-via via-55% to-landing-stage-to shadow-[0_34px_70px_var(--landing-float-shade)] max-lg:hidden"
          >
            <div
              aria-hidden
              className="landing-stage-glow absolute -top-[60%] -left-[20%] aspect-square w-[90%] rounded-full bg-[radial-gradient(closest-side,var(--landing-stage-glow),transparent)]"
            />
            <Window
              shot={FLOW_SHOTS.register}
              className="landing-window-register top-[7.4%] left-[4.9%] w-[90.2%]"
              hidden={step > 1}
            />
            <div
              aria-hidden
              className="landing-window landing-window-tap absolute top-[46%] left-[19.5%] w-[21%] overflow-hidden rounded-[14px] bg-white shadow-[0_26px_50px_rgb(0_0_0/40%)]"
            >
              <Shot shot={FLOW_SHOTS.tapTile} sizes="160px" className="w-full" />
              <span className="landing-tap absolute top-[36%] left-1/2 -m-[17px] size-[34px] rounded-full border-2 border-white bg-white/35" />
            </div>
            <Window
              shot={FLOW_SHOTS.currentSale}
              className="landing-window-sale top-[5.2%] left-[42%] w-[51.5%]"
              hidden={step !== 1}
            />
            <Window
              shot={FLOW_SHOTS.stockList}
              className="landing-window-stock top-[9.5%] left-[4.9%] w-[121.6%]"
              hidden={step !== 2}
            />
            <Window
              shot={FLOW_SHOTS.dashboardCards}
              className="landing-window-dashboard top-[7.4%] left-[4.9%] w-[121.6%]"
              hidden={step !== 3}
            />
            <Window
              shot={FLOW_SHOTS.salesSummary}
              className="landing-window-summary top-[64%] left-[4.9%] w-[121.6%]"
              hidden={step !== 3}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

/** One of the stage's windows: a screen of the app on white, with a long shadow. Hidden from screen readers when off stage. */
function Window({
  shot,
  className,
  hidden,
}: {
  shot: (typeof FLOW_SHOTS)[keyof typeof FLOW_SHOTS];
  className: string;
  hidden: boolean;
}) {
  return (
    <div
      aria-hidden={hidden || undefined}
      className={cn(
        "landing-window absolute overflow-hidden rounded-2xl bg-white shadow-[0_24px_50px_rgb(0_0_0/28%)]",
        className,
      )}
    >
      <Shot shot={shot} sizes="(min-width: 75rem) 820px, 60vw" className="h-auto w-full" />
    </div>
  );
}
