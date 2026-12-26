"use client";

import { useEffect } from "react";
import { prefersStill, useMotionPreview } from "../lib/motion-preview";
import { subscribeSoftScroll, type SoftScroll } from "../lib/soft-scroll";

const SOFT = "cubic-bezier(.16,1,.3,1)";

/**
 * How each kind of part comes in, once, as it reaches the screen
 * (`data-reveal`): where it starts, how long it takes, its ease, how long it
 * waits, and how far apart it and the next part start when several arrive
 * together.
 *
 * - text: a headline and its lines, each in turn
 * - float: a card floating over a picture, with a little spring
 * - row: a row of a list
 * - panel: a panel, rising and growing to size
 * - block: anything else
 */
const KINDS = {
  text: { from: { opacity: 0, transform: "translateY(30px)" }, ms: 1100, ease: SOFT, wait: 0, gap: 90 },
  float: {
    from: { opacity: 0, transform: "translateY(30px) scale(.9)" },
    ms: 900,
    ease: "cubic-bezier(.3,1.35,.5,1)",
    wait: 220,
    gap: 90,
  },
  row: { from: { opacity: 0, transform: "translateY(16px)" }, ms: 800, ease: SOFT, wait: 0, gap: 45 },
  panel: { from: { opacity: 0, transform: "translateY(48px) scale(.97)" }, ms: 1200, ease: SOFT, wait: 0, gap: 80 },
  block: { from: { opacity: 0, transform: "translateY(26px)" }, ms: 1000, ease: SOFT, wait: 0, gap: 70 },
} as const;

type Waiting = { el: HTMLElement; runs: { run: Animation; delay: number }[]; gap: number };

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** Readies every part below the fold to come in: its entrance, paused at the start, until it's reached. */
function collect(root: HTMLElement): Waiting[] {
  const vh = window.innerHeight;
  const waiting: Waiting[] = [];
  root.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => {
    if (!el.animate || el.getBoundingClientRect().top < vh * 0.9) return;
    const kind = KINDS[(el.dataset.reveal as keyof typeof KINDS) ?? "block"] ?? KINDS.block;
    const targets = el.dataset.reveal === "text" ? Array.from(el.children) : [el];
    const parts: [Element, Keyframe, number, string, number][] = targets.map((target, index) => [
      target,
      kind.from,
      kind.ms,
      kind.ease,
      kind.wait + index * 90,
    ]);
    // A chart's line draws itself once its panel is in, and its last point appears after.
    el.querySelectorAll("[data-reveal-draw]").forEach((line) =>
      parts.push([line, { strokeDashoffset: 1 }, 1500, "cubic-bezier(.6,0,.2,1)", 350]),
    );
    el.querySelectorAll("[data-reveal-dot]").forEach((dot) =>
      parts.push([dot, { opacity: 0 }, 700, "ease-out", 1600]),
    );
    const runs = parts.map(([target, from, duration, easing, delay]) => {
      const run = target.animate([from, {}], { duration, easing, delay, fill: "backwards" });
      run.pause();
      return { run, delay };
    });
    waiting.push({ el, runs, gap: kind.gap });
  });
  return waiting;
}

/**
 * The landing page's scroll motion, as in the redesign. It draws nothing:
 * it moves parts of the page that ask for it, following the softened scroll
 * (`subscribeSoftScroll`), so wheel steps glide.
 *
 * - The hero (`data-landing-tilt`, `-lift`, `-backdrop`): the tablet lies
 *   back and straightens up over the first 600 px, the text over it rises,
 *   and the counter photo drifts a little slower than the page.
 * - Floating parts (`data-landing-float` "a" or "b", `-turn`, `-slide`):
 *   cards drift against the scroll, the #ph globe turns, the closing CAFTON
 *   slides, each by where its box sits on the screen.
 * - Parts below the fold (`data-reveal`, see `KINDS`) come in once as they
 *   reach the screen, one after another when several arrive together.
 *
 * With reduced motion (the device's or the page's preview) none of it runs,
 * and the page is simply the finished design.
 */
export function LandingScroll() {
  const preview = useMotionPreview();

  useEffect(() => {
    const root = document.querySelector<HTMLElement>("[data-landing]");
    if (!root || prefersStill()) return;

    let waiting = collect(root);
    let queue = 0;

    const reveal = () => {
      if (!waiting.length) return;
      const vh = window.innerHeight;
      const now = performance.now();
      const end = window.scrollY + vh > document.documentElement.scrollHeight - 60;
      waiting = waiting.filter(({ el, runs, gap }) => {
        const box = el.getBoundingClientRect();
        if (box.bottom < 0) {
          // Scrolled past before it came in (a jump to a later section): shown as it is.
          runs.forEach(({ run }) => run.cancel());
          return false;
        }
        if (box.top > vh * 0.88 && !end) return true;
        const hold = Math.min(420, Math.max(0, queue - now));
        queue = now + hold + gap;
        runs.forEach(({ run, delay }) => {
          run.effect?.updateTiming({ delay: delay + hold });
          run.play();
        });
        return false;
      });
    };

    const place = ({ soft, lag, vh }: SoftScroll) => {
      const small = window.innerWidth < 640;
      if (soft < vh * 2) {
        const e = 1 - Math.sin((clamp(soft / 600, 0, 1) * Math.PI) / 2);
        root.querySelectorAll<HTMLElement>("[data-landing-tilt]").forEach((el) => {
          el.style.transform = e
            ? `perspective(1100px) rotateX(${(20 * e).toFixed(3)}deg) scale(${(1 + (small ? -0.14 : 0.05) * e).toFixed(4)})`
            : "none";
        });
        root.querySelectorAll<HTMLElement>("[data-landing-lift]").forEach((el) => {
          el.style.transform = `translateY(${(44 * e).toFixed(2)}px)`;
        });
        root.querySelectorAll<HTMLElement>("[data-landing-backdrop]").forEach((el) => {
          el.style.transform = `translateY(${(soft * 0.1).toFixed(2)}px)`;
        });
      }
      /** Where a part's box sits on the screen: -1 just below it, 0 centred, 1 just above it. */
      const at = (el: HTMLElement) => {
        const box = (el.parentElement ?? el).getBoundingClientRect();
        return clamp((box.top + lag + box.height / 2 - vh / 2) / (vh / 2 + box.height / 2), -1, 1);
      };
      root.querySelectorAll<HTMLElement>("[data-landing-float]").forEach((el) => {
        const c = at(el);
        el.style.translate = `0 ${(el.dataset.landingFloat === "b" ? c * -24 : c * 32).toFixed(2)}px`;
      });
      root.querySelectorAll<HTMLElement>("[data-landing-turn]").forEach((el) => {
        el.style.rotate = `${(at(el) * -26).toFixed(2)}deg`;
      });
      root.querySelectorAll<HTMLElement>("[data-landing-slide]").forEach((el) => {
        el.style.transform = `translateX(${(at(el) * -7).toFixed(3)}%)`;
      });
      reveal();
    };

    const unsubscribe = subscribeSoftScroll(place);
    return () => {
      unsubscribe();
      waiting.forEach(({ runs }) => runs.forEach(({ run }) => run.cancel()));
      waiting = [];
      root
        .querySelectorAll<HTMLElement>(
          "[data-landing-tilt],[data-landing-lift],[data-landing-backdrop],[data-landing-float],[data-landing-turn],[data-landing-slide]",
        )
        .forEach((el) => {
          el.style.transform = el.style.translate = el.style.rotate = "";
        });
    };
  }, [preview]);

  return null;
}
