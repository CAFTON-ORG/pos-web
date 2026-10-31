"use client";

import { useEffect, useRef } from "react";

/**
 * A thin reading-progress bar along the top edge of the screen: how far the
 * page has scrolled. It stands in for the page's scrollbar, which globals.css
 * hides. The fill is the theme color (blue when the theme is a gray) on a track
 * of the base color, so it follows the device's appearance. It hides on pages
 * that don't scroll (e.g. the Register, whose panels scroll on their own).
 *
 * Updated straight on the DOM, at most once a frame, so scrolling never
 * re-renders React. Sits under dialogs and menus (z-50) and lets clicks through.
 */
export function ScrollProgress() {
  const barRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bar = barRef.current;
    const fill = fillRef.current;
    if (!bar || !fill) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const root = document.documentElement;
      const scrollable = root.scrollHeight - root.clientHeight;
      // Under a pixel is rounding, not a page that scrolls.
      const scrolls = scrollable >= 1;
      bar.dataset.visible = String(scrolls);
      fill.style.transform = `scaleX(${scrolls ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0})`;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // The page grows or shrinks without a scroll: navigation, data loading in, a row expanding.
    const observer = new ResizeObserver(schedule);
    observer.observe(document.body);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      observer.disconnect();
    };
  }, []);

  return (
    <div
      ref={barRef}
      aria-hidden
      data-visible="false"
      className="pointer-events-none fixed inset-x-0 top-0 z-40 h-[5px] bg-muted transition-opacity duration-200 data-[visible=false]:opacity-0 motion-reduce:transition-none print:hidden"
    >
      {/* Starts empty. Not Tailwind's scale-x-0: that sets `scale`, which would stack with this transform. */}
      <div ref={fillRef} className="h-full origin-left bg-progress will-change-transform" style={{ transform: "scaleX(0)" }} />
    </div>
  );
}
