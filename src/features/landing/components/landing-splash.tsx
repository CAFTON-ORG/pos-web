"use client";

import { useEffect, useState } from "react";
import { SplashScreen } from "@/components/shared/splash-screen";
import { prefersStill } from "../lib/motion-preview";

/** Long enough for the mark to build and the name to come in (globals.css: about 1.4 s). */
const MIN_MS = 1400;
/** With reduced motion the finished mark only fades in (400 ms), so it needn't stay as long. */
const MIN_STILL_MS = 600;
/** Never longer than this, however slowly the rest of the page loads. */
const MAX_MS = 3000;
/** The fade out, matching `duration-300` below. */
const FADE_MS = 300;

/** Once per page load: going back to the home page from another page doesn't show it again. */
let shown = false;

/**
 * The app's own splash screen (`SplashScreen`, the one every app screen shows
 * while it starts) over the landing page as it first loads. The page is
 * server-rendered underneath, so this only covers it until the page has
 * loaded and the mark has built itself, then fades away.
 *
 * It's rendered on the server too, so it covers the first paint. If the
 * page's JavaScript never runs, a `<noscript>` style hides it, and a CSS
 * fallback (`landing-splash-fallback`, globals.css) hides it after a few
 * seconds whatever happens.
 */
export function LandingSplash() {
  const [state, setState] = useState<"showing" | "leaving" | "gone">(() => (shown ? "gone" : "showing"));

  useEffect(() => {
    if (state === "gone") return;
    const started = performance.now();
    const min = prefersStill() ? MIN_STILL_MS : MIN_MS;
    let timer = 0;
    let done = false;

    const leave = () => {
      if (done) return;
      done = true;
      shown = true;
      window.clearTimeout(timer);
      setState("leaving");
      timer = window.setTimeout(() => setState("gone"), prefersStill() ? 0 : FADE_MS);
    };
    const whenLoaded = () => {
      timer = window.setTimeout(leave, Math.max(0, min - (performance.now() - started)));
    };

    if (document.readyState === "complete") whenLoaded();
    else window.addEventListener("load", whenLoaded, { once: true });
    const cap = window.setTimeout(leave, MAX_MS);

    return () => {
      window.removeEventListener("load", whenLoaded);
      window.clearTimeout(timer);
      window.clearTimeout(cap);
    };
    // Only when it first appears; leaving doesn't start it again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (state === "gone") return null;
  return (
    <>
      <noscript>
        <style>{"[data-landing-splash]{display:none}"}</style>
      </noscript>
      {/* Above the cookie banner (z-50), which would otherwise sit on top of it. */}
      <div
        data-landing-splash
        data-leaving={state === "leaving"}
        className="landing-splash-fallback fixed inset-0 z-60 transition-opacity duration-300 data-[leaving=true]:pointer-events-none data-[leaving=true]:opacity-0 motion-reduce:transition-none"
      >
        <SplashScreen />
      </div>
    </>
  );
}
