"use client";

import { createContext, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from "react";

/**
 * The shared frame behind dialogs and sheets (#123): a header, a body and a
 * footer. Only the body scrolls, so its scrollbar is part of the body; the
 * header and footer are full-width bars outside it. The body still reaches
 * under both (pulled up and down by their heights), so content passes under
 * them, and each turns translucent with a blur and a border only while there's
 * content under it.
 *
 * A modal is "framed" once it renders a `DialogBody` / `SheetBody`. Until then
 * it keeps the older stacked layout.
 */

/** Inside this, modals open, close and change instantly: the Register has no motion (#47). */
const StaticContext = createContext(false);

export function StaticModals({ children }: { children: ReactNode }) {
  return <StaticContext.Provider value>{children}</StaticContext.Provider>;
}

/** Whether modals here should skip every animation and transition. */
export const useStaticModals = () => useContext(StaticContext);

export type ModalFrame = {
  /** A body slot is rendered, so the modal uses the frame. */
  framed: boolean;
  /** Content has scrolled up under the header. */
  scrolled: boolean;
  /** More content waits under the footer. */
  more: boolean;
  /** No transitions (the Register). */
  still: boolean;
  /** The body slot's ref: registers the element that scrolls. */
  setBody: (body: HTMLDivElement | null) => void;
};

const FrameContext = createContext<ModalFrame | null>(null);

export const ModalFrameProvider = FrameContext.Provider;

/** The frame a header, body or footer belongs to; null outside a dialog or sheet. */
export const useModalFrame = () => useContext(FrameContext);

const HEADERS = '[data-slot="dialog-header"], [data-slot="sheet-header"]';
const FOOTERS = '[data-slot="dialog-footer"], [data-slot="sheet-footer"]';
const POPUPS = '[data-slot="dialog-content"], [data-slot="sheet-content"]';

/**
 * The frame's state, for `DialogContent` / `SheetContent`. Once a body
 * registers, the header's and footer's heights go on the modal as
 * `--modal-head` / `--modal-foot` (the body's offsets and its scrollbar's
 * insets read them), and the body's scroll position says which edge has
 * content under it. Re-measured when either edge resizes or is swapped for
 * another (a dialog changing steps), or the content changes.
 */
export function useModalFrameState(): ModalFrame {
  const still = useStaticModals();
  const [body, setBody] = useState<HTMLDivElement | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [more, setMore] = useState(false);

  // Before paint, so the body never shows at the wrong offset for a frame.
  useLayoutEffect(() => {
    if (!body) return;
    const popup = body.closest<HTMLElement>(POPUPS) ?? body.parentElement;
    if (!popup) return;

    const update = () => {
      setScrolled(body.scrollTop > 0);
      setMore(body.scrollTop + body.clientHeight < body.scrollHeight - 1);
    };

    let watched: HTMLElement[] = [];
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => measure());
    function measure() {
      const header = popup!.querySelector<HTMLElement>(HEADERS);
      const footers = popup!.querySelectorAll<HTMLElement>(FOOTERS);
      const footer = footers[footers.length - 1];
      popup!.style.setProperty("--modal-head", `${header?.offsetHeight ?? 0}px`);
      popup!.style.setProperty("--modal-foot", `${footer?.offsetHeight ?? 0}px`);
      const next = [body!, header, footer].filter((el): el is HTMLElement => !!el);
      if (resize && (next.length !== watched.length || next.some((el, i) => el !== watched[i]))) {
        resize.disconnect();
        next.forEach((el) => resize.observe(el));
        watched = next;
      }
      update();
    }

    const changes = new MutationObserver(measure);
    changes.observe(popup, { childList: true, subtree: true });
    body.addEventListener("scroll", update, { passive: true });
    measure();
    return () => {
      resize?.disconnect();
      changes.disconnect();
      body.removeEventListener("scroll", update);
    };
  }, [body]);

  return useMemo(() => ({ framed: !!body, scrolled, more, still, setBody }), [body, scrolled, more, still]);
}

/**
 * The body slot's classes when framed: the only part that scrolls. It reaches
 * under the header and footer (negative margins of their heights) with
 * padding to match, so at rest nothing is hidden, and its scrollbar's track
 * stops short of both.
 */
export const FRAMED_BODY =
  "scrollbar-slim relative min-h-0 flex-1 overflow-y-auto overscroll-contain " +
  "mt-[calc(var(--modal-head,0px)*-1)] mb-[calc(var(--modal-foot,0px)*-1)] " +
  "pt-[max(1.5rem,calc(var(--modal-head,0px)+0.25rem))] pb-[max(1.5rem,calc(var(--modal-foot,0px)+0.5rem))] " +
  "[--scrollbar-inset-top:max(12px,var(--modal-head,0px))] [--scrollbar-inset-bottom:max(12px,var(--modal-foot,0px))]";

/** A header or footer bar: plain at rest; translucent, blurred and bordered while content is under it (`data-covered`). */
export const FRAMED_EDGE =
  "relative z-10 shrink-0 border-transparent bg-popover transition-[background-color,border-color,backdrop-filter] duration-200 ease-out motion-reduce:transition-none data-covered:border-border data-covered:bg-popover/80 data-covered:backdrop-blur-md";
