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

const EXPO = "ease-[cubic-bezier(.16,1,.3,1)]";

/**
 * The landing page's header (the redesign): the logo, the sections, and on
 * the right the mode switch, Customize, the account action and the page's
 * main action, **Get started** (sign-up, pos-web#177).
 *
 * At the top of the page it lies flat across the hero's picture, with no
 * background or line of its own. Once the page has scrolled 40 px it stays
 * at the top and gathers into a floating pill: the bar narrows to 980 px,
 * drops to 62 px and moves 12 px down, while a frosted background (the
 * page's color, blurred, with a hairline edge and a soft shadow) grows into
 * place behind it, all in one 0.8 s ease. It lays itself flat again once the
 * page is back within 12 px of the top (the gap stops it flickering at the
 * threshold). With reduced motion it changes at once. The header's own
 * height never changes, so nothing under it moves.
 *
 * - From lg: the sections inline, then the mode switch, Customize, Sign in
 *   and Get started.
 * - Below lg: a menu button opens the sections, the mode switch, Customize
 *   (and Sign in on phones) in a sheet from the top. On a phone the bar holds
 *   only the logo, Get started and the menu.
 */
export function LandingHeader() {
  const ref = useRef<HTMLElement>(null);

  // Whether the header is stuck, written straight to the DOM (data-stuck), so scrolling never re-renders React.
  useEffect(() => {
    const header = ref.current;
    if (!header) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const stuck = header.dataset.stuck === "true";
      header.dataset.stuck = String(window.scrollY > (stuck ? 12 : 40));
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
      data-stuck="false"
      className="group/header pointer-events-none sticky top-0 z-40 h-[72px] sm:h-[84px]"
    >
      <div
        className={cn(
          "pointer-events-auto relative mx-auto flex h-full w-[calc(100%-40px)] max-w-[1120px] items-center justify-between gap-4 sm:w-[calc(100%-80px)]",
          "transition-[max-width,width,height,padding,transform] duration-800 motion-reduce:transition-none",
          EXPO,
          // The frosted pill behind the bar: hidden and a little too wide and flat at rest, it grows into place.
          "before:absolute before:inset-0 before:-z-10 before:rounded-full before:border before:border-landing-bar-edge before:bg-landing-bar before:opacity-0 before:shadow-[0_14px_40px_var(--landing-bar-shade)] before:backdrop-blur-[18px] before:backdrop-saturate-150 before:[transform:scale(1.1,0.7)]",
          "before:transition-[opacity,transform] before:duration-[350ms,800ms] before:ease-[ease,cubic-bezier(.16,1,.3,1)] motion-reduce:before:transition-none",
          "group-data-[stuck=true]/header:h-[62px] group-data-[stuck=true]/header:w-[calc(100%-20px)] group-data-[stuck=true]/header:max-w-[980px] group-data-[stuck=true]/header:translate-y-3 group-data-[stuck=true]/header:pr-2 group-data-[stuck=true]/header:pl-4",
          "sm:group-data-[stuck=true]/header:w-[calc(100%-80px)] sm:group-data-[stuck=true]/header:pr-[9px] sm:group-data-[stuck=true]/header:pl-[22px]",
          "group-data-[stuck=true]/header:before:opacity-100 group-data-[stuck=true]/header:before:[transform:none]",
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
            className="h-11 rounded-full px-[18px] shadow-[0_8px_22px_var(--landing-glow)]"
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
