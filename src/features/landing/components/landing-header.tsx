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

/**
 * Marks the link of the section in view (`aria-current`), written straight
 * to the DOM so scrolling never re-renders React. A section counts as in
 * view while it crosses a band at the top of the screen, under the header.
 * The header keeps the answer in `data-active`, for the menu to read when it
 * opens.
 */
function useActiveSection(header: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = header.current;
    if (!el) return;
    const visible = new Set<string>();
    const mark = () => {
      const active = SECTIONS.find((s) => visible.has(s.id))?.id ?? "";
      if (el.dataset.active === active) return;
      el.dataset.active = active;
      el.querySelectorAll<HTMLElement>("[data-section-link]").forEach((link) => {
        if (link.dataset.sectionLink === active) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      });
    };
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) =>
          entry.isIntersecting ? visible.add(entry.target.id) : visible.delete(entry.target.id),
        );
        mark();
      },
      { rootMargin: `-${HEADER_HEIGHT}px 0px -55% 0px` },
    );
    SECTIONS.forEach((s) => {
      const section = document.getElementById(s.id);
      if (section) observer.observe(section);
    });
    return () => observer.disconnect();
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
          "pointer-events-auto flex h-[60px] w-full items-center justify-between gap-3 rounded-full border border-border/60 bg-background/75 py-2 pr-2 pl-4 shadow-xl shadow-foreground/10 backdrop-blur-md sm:pl-5",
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
