"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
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
import { GetStartedCta, SessionCta } from "./session-cta";

/** The sections the header links to, in page order (#147). */
const SECTIONS = [
  { id: "how", label: "How it works" },
  { id: "register", label: "Register" },
  { id: "reports", label: "Reports" },
  { id: "ph", label: "Made for PH" },
  { id: "faq", label: "FAQ" },
] as const;

/**
 * The landing page's header (the redesign): the logo, the sections, and on
 * the right the mode switch, Customize, the account action and the page's
 * main action, **Get started** (sign-up, pos-web#177).
 *
 * At the top of the page it lies flat across the hero's picture, with no
 * background or line of its own. Once the page scrolls it stays at the top
 * and gathers into a floating bar: it narrows a little, rounds its ends and
 * takes a blurred background of the page's color, a hairline edge and a soft
 * shadow, all in one 300 ms ease, and lays itself flat again back at the
 * top. With reduced motion it changes at once. The header's own height never
 * changes, so nothing under it moves.
 *
 * - From lg: the sections inline, then the mode switch, Customize, Sign in
 *   and Get started.
 * - Below lg: a menu button opens the sections, the mode switch, Customize
 *   (and Sign in on phones) in a sheet from the top. On a phone the bar holds
 *   only the logo, Get started and the menu.
 */
export function LandingHeader() {
  const ref = useRef<HTMLElement>(null);

  // Whether the page has scrolled, written straight to the DOM (data-scrolled), so scrolling never re-renders React.
  useEffect(() => {
    const header = ref.current;
    if (!header) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      header.dataset.scrolled = String(window.scrollY > 8);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
    };
  }, []);

  return (
    <header
      ref={ref}
      data-scrolled="false"
      className="group/header pointer-events-none sticky top-0 z-40 flex h-[72px] justify-center px-[8px] sm:h-[84px] sm:px-[24px]"
    >
      <div
        className={cn(
          "pointer-events-auto flex h-full w-full max-w-[1152px] items-center justify-between gap-4 border border-transparent px-[12px] sm:px-[16px]",
          "transition-[max-width,height,margin,padding,border-radius,background-color,border-color,box-shadow,backdrop-filter] duration-300 ease-[cubic-bezier(.2,.7,.2,1)] motion-reduce:transition-none",
          "group-data-[scrolled=true]/header:mt-2 group-data-[scrolled=true]/header:h-[56px] group-data-[scrolled=true]/header:max-w-[1100px] group-data-[scrolled=true]/header:rounded-full group-data-[scrolled=true]/header:border-border group-data-[scrolled=true]/header:bg-background/80 group-data-[scrolled=true]/header:pr-[6px] group-data-[scrolled=true]/header:pl-[14px] group-data-[scrolled=true]/header:shadow-[0_12px_32px_var(--landing-float-shade)] group-data-[scrolled=true]/header:backdrop-blur-md group-data-[scrolled=true]/header:backdrop-saturate-150",
          "sm:group-data-[scrolled=true]/header:mt-3 sm:group-data-[scrolled=true]/header:h-[60px] sm:group-data-[scrolled=true]/header:pr-[8px] sm:group-data-[scrolled=true]/header:pl-[20px]",
        )}
      >
        <Link href={ROUTES.home} className="shrink-0 rounded-xl" aria-label="Cafton POS home">
          {/* The wordmark gives way on the narrowest phones, so the bar never wraps. */}
          <CaftonLogo size={32} withWordmark preload wordmarkClassName="text-xl font-medium max-[359px]:sr-only" />
        </Link>
        <nav aria-label="Sections" className="hidden items-center gap-[30px] text-sm lg:flex">
          {SECTIONS.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              className="rounded-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              {section.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <ModeSwitch className="hidden lg:inline-flex" />
          <CustomizeButton
            variant="ghost"
            labelClassName="sr-only"
            className="hidden size-11 rounded-full lg:inline-flex"
          />
          <SessionCta variant="ghost" arrow={false} className="hidden h-11 rounded-full px-3.5 sm:inline-flex" />
          <GetStartedCta
            arrow={false}
            className="h-11 rounded-full px-[18px] shadow-[0_8px_22px_var(--landing-glow)] transition-[height] duration-300 group-data-[scrolled=true]/header:h-10 group-data-[scrolled=true]/header:shadow-none motion-reduce:transition-none sm:group-data-[scrolled=true]/header:h-11"
          />
          <SectionsMenu />
        </div>
      </div>
    </header>
  );
}

/**
 * Below lg, the header's menu: a sheet from the top. It traps focus while
 * it's open and Escape closes it. A section link closes the menu first and
 * then scrolls, so the page's scroll lock can't undo the jump.
 */
function SectionsMenu() {
  const [open, setOpen] = useState(false);
  /** What to do once the menu has closed: go to a section, or open Customize. */
  const [then, setThen] = useState<{ section: string } | { customize: true } | null>(null);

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
    section.scrollIntoView({ behavior: prefersStill() ? "auto" : "smooth" });
    // Keyboard and screen reader users land where they asked to go.
    section.focus({ preventScroll: true });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen} onOpenChangeComplete={afterClose}>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Menu"
        onClick={() => setOpen(true)}
        className="size-11 rounded-full lg:hidden"
      >
        <Menu className="size-[22px]" />
      </Button>
      <SheetContent side="top">
        <SheetHeader className="pb-2">
          <SheetTitle>Menu</SheetTitle>
          <SheetDescription className="sr-only">
            The page&apos;s sections, appearance and your account.
          </SheetDescription>
        </SheetHeader>
        <nav aria-label="Sections" className="flex flex-col gap-1 px-4">
          {SECTIONS.map((section) => (
            <Button
              key={section.id}
              variant="ghost"
              nativeButton={false}
              render={<a href={`#${section.id}`} onClick={(event) => go(event, section.id)} />}
              className="h-11 justify-start px-3 text-base text-muted-foreground hover:text-foreground"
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
