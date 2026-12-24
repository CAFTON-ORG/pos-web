"use client";

import { useEffect, useRef, useState, type MouseEvent, type RefObject } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { CaftonLogo } from "@/components/shared/cafton-logo";
import { ModeSwitch } from "@/components/shared/mode-switch";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { setCustomizeOpen } from "../lib/customize-panel";
import { prefersStill } from "../lib/motion-preview";
import { CustomizeButton } from "./customize-panel";
import { COLUMN, GUTTER, HEADER_HEIGHT } from "./landing-frame";
import { GetStartedCta, SessionCta } from "./session-cta";

/** The sections the header links to, in page order (#147). */
const SECTIONS = [
  { id: "how", label: "How it works" },
  { id: "register", label: "Register" },
  { id: "reports", label: "Reports" },
  { id: "ph", label: "Made for PH" },
  { id: "faq", label: "FAQ" },
] as const;

const LINK = "text-muted-foreground hover:text-foreground aria-[current=true]:bg-muted aria-[current=true]:text-foreground";

/** Asks the section indicator to show a section while the page scrolls to it (see `useActiveSection`). */
const GO_TO_SECTION = "landing:go-to-section";

/**
 * The section being read: the last one, in page order, whose top has passed
 * the reading line under the header. Page order matters for `#reports`,
 * which sits inside `#register`: once its top passes the line it takes over,
 * though its parent is still on screen. A section stays current until the
 * next one takes over, so the unnamed "How it works together" part keeps
 * How it works lit. Past the end of the last section (the closing call to
 * action, the footer) and above the first (the hero), none is.
 */
function sectionInView(): string {
  // Just under the header when a link jumps to a section (it stops there, see SCROLL_MARGIN), a third of the way down otherwise.
  const line = Math.max(HEADER_HEIGHT + 8, window.innerHeight * 0.3);
  let current = "";
  let last: HTMLElement | null = null;
  for (const { id } of SECTIONS) {
    last = document.getElementById(id);
    if (last && last.getBoundingClientRect().top <= line) current = id;
  }
  if (last && last.getBoundingClientRect().bottom <= line) return "";
  return current;
}

/**
 * Marks the link of the section in view (`aria-current`), written straight
 * to the DOM, at most once a frame, so scrolling never re-renders React. The
 * header keeps the answer in `data-active`, for the menu to read when it
 * opens.
 *
 * A link to a section (the header's, the hero's, the footer's, the menu's)
 * lights that section at once and holds it while the page scrolls there, so
 * the sections passed on the way don't flicker. The hold ends when the
 * scroll comes to rest, or as soon as the reader scrolls themselves.
 */
function useActiveSection(header: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = header.current;
    if (!el) return;

    let frame = 0;
    let held = "";
    let settle = 0;

    const mark = (active: string) => {
      if (el.dataset.active === active) return;
      el.dataset.active = active;
      el.querySelectorAll<HTMLElement>("[data-section-link]").forEach((link) => {
        if (link.dataset.sectionLink === active) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      });
    };
    const update = () => {
      frame = 0;
      mark(held || sectionInView());
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    const release = () => {
      window.clearTimeout(settle);
      if (!held) return;
      held = "";
      schedule();
    };
    /** The scroll counts as at rest once it has been quiet this long. */
    const waitForRest = () => {
      window.clearTimeout(settle);
      settle = window.setTimeout(release, 180);
    };
    const hold = (id: string) => {
      if (!SECTIONS.some((s) => s.id === id)) return;
      held = id;
      mark(id);
      waitForRest();
    };

    const onScroll = () => {
      if (held) waitForRest();
      schedule();
    };
    /** Any link on this page to one of the sections. */
    const onClick = (event: globalThis.MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href*='#']");
      if (!(link instanceof HTMLAnchorElement) || link.pathname !== window.location.pathname) return;
      hold(decodeURIComponent(link.hash.slice(1)));
    };
    const onGoTo = (event: Event) => hold((event as CustomEvent<string>).detail);

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", schedule);
    // The reader taking over the scroll ends a hold at once.
    window.addEventListener("wheel", release, { passive: true });
    window.addEventListener("touchstart", release, { passive: true });
    window.addEventListener("keydown", release);
    document.addEventListener("click", onClick);
    window.addEventListener(GO_TO_SECTION, onGoTo);
    // Screenshots loading in and text size changes move the sections without a scroll.
    const observer = new ResizeObserver(schedule);
    observer.observe(document.body);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settle);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("wheel", release);
      window.removeEventListener("touchstart", release);
      window.removeEventListener("keydown", release);
      document.removeEventListener("click", onClick);
      window.removeEventListener(GO_TO_SECTION, onGoTo);
      observer.disconnect();
    };
  }, [header]);
}

/**
 * The landing page's header (#137, #147): a floating pill with the logo, the
 * sections, and on the right the mode switch, Customize, the account action
 * and the page's main action, **Get started** (sign-up, pos-web#177).
 *
 * - From xl: the sections inline, then the mode switch, Customize, Sign in
 *   and Get started.
 * - Below xl: a menu button opens the sections, Customize, the mode switch
 *   (and Sign in on phones) in a sheet from the top. On a phone the pill
 *   holds only the logo, Get started and the menu.
 *
 * Sticky; once the page has scrolled, the pill turns more opaque and blurs
 * what passes under it. Only the pill takes the pointer, not the space
 * around it.
 */
export function LandingHeader() {
  const ref = useRef<HTMLElement>(null);
  useActiveSection(ref);

  useEffect(() => {
    const header = ref.current;
    if (!header) return;
    const update = () => {
      header.dataset.scrolled = String(window.scrollY > 0);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header
      ref={ref}
      data-landing-header
      className={cn("group/header pointer-events-none sticky top-0 z-40 flex justify-center pt-[12px] sm:pt-[24px]", GUTTER)}
    >
      <div
        className={cn(
          "pointer-events-auto flex h-[60px] w-full items-center justify-between gap-3 rounded-full border border-border/60 bg-background/75 py-2 pr-2 pl-4 shadow-xl shadow-shade/10 backdrop-blur-md sm:pl-5",
          "transition-[background-color] duration-200 group-data-[scrolled=true]/header:bg-background/90 motion-reduce:transition-none",
          COLUMN,
        )}
      >
        <Link href={ROUTES.home} className="shrink-0 rounded-xl" aria-label="Cafton POS home">
          {/* The wordmark gives way on the narrowest phones, so the bar never wraps. */}
          <CaftonLogo size={32} withWordmark preload wordmarkClassName="max-[419px]:sr-only" />
        </Link>
        <nav aria-label="Sections" className="hidden items-center gap-0.5 xl:flex">
          {SECTIONS.map((section) => (
            <Button
              key={section.id}
              variant="ghost"
              size="sm"
              nativeButton={false}
              render={<a href={`#${section.id}`} data-section-link={section.id} />}
              className={cn("rounded-full", LINK)}
            >
              {section.label}
            </Button>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <ModeSwitch className="hidden xl:inline-flex" />
          {/* Icon-only until 2xl: at xl with the largest text size, the bar needs the room. */}
          <CustomizeButton
            variant="ghost"
            labelClassName="sr-only 2xl:not-sr-only"
            className="hidden xl:inline-flex"
          />
          <SessionCta variant="ghost" arrow={false} className="hidden rounded-full sm:inline-flex" />
          <GetStartedCta arrow={false} className="rounded-full" />
          <SectionsMenu />
        </div>
      </div>
    </header>
  );
}

/**
 * Below xl, the header's menu: a sheet from the top. It traps focus while
 * it's open and Escape closes it. A section link closes the menu first and
 * then scrolls, so the page's scroll lock can't undo the jump.
 */
function SectionsMenu() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");
  /** What to do once the menu has closed: go to a section, or open Customize. */
  const [then, setThen] = useState<{ section: string } | { customize: true } | null>(null);

  function onOpenChange(next: boolean) {
    if (next) setActive(document.querySelector<HTMLElement>("[data-landing-header]")?.dataset.active ?? "");
    setOpen(next);
  }

  function go(event: MouseEvent<HTMLAnchorElement>, id: string) {
    event.preventDefault();
    setThen({ section: id });
    setOpen(false);
  }

  function afterClose(isOpen: boolean) {
    if (isOpen || !then) return;
    setThen(null);
    if ("customize" in then) {
      setCustomizeOpen(true);
      return;
    }
    const section = document.getElementById(then.section);
    if (!section) return;
    history.replaceState(null, "", `#${then.section}`);
    window.dispatchEvent(new CustomEvent(GO_TO_SECTION, { detail: then.section }));
    section.scrollIntoView({ behavior: prefersStill() ? "auto" : "smooth" });
    // Keyboard and screen reader users land where they asked to go.
    section.focus({ preventScroll: true });
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange} onOpenChangeComplete={afterClose}>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Menu"
        onClick={() => onOpenChange(true)}
        className="rounded-full xl:hidden"
      >
        <Menu />
      </Button>
      <SheetContent side="top">
        <SheetHeader className="pb-2">
          <SheetTitle>Menu</SheetTitle>
          <SheetDescription className="sr-only">The page&apos;s sections, appearance and your account.</SheetDescription>
        </SheetHeader>
        <nav aria-label="Sections" className="flex flex-col gap-1 px-4">
          {SECTIONS.map((section) => (
            <Button
              key={section.id}
              variant="ghost"
              nativeButton={false}
              render={
                <a
                  href={`#${section.id}`}
                  aria-current={active === section.id || undefined}
                  onClick={(event) => go(event, section.id)}
                />
              }
              className={cn("h-11 justify-start px-3 text-base", LINK)}
            >
              {section.label}
            </Button>
          ))}
        </nav>
        <Separator className="mx-4 my-3 w-auto" />
        <div className="flex flex-wrap items-center gap-3 px-4 pb-6">
          <ModeSwitch />
          <Button
            variant="outline"
            onClick={() => {
              setThen({ customize: true });
              setOpen(false);
            }}
          >
            Customize
          </Button>
          <SessionCta variant="outline" className="sm:hidden" onClick={() => setOpen(false)} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
