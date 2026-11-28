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
  { id: "features", label: "Features" },
  { id: "register", label: "Product" },
  { id: "how", label: "How it works" },
  { id: "who", label: "Who it's for" },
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
 * The landing page's header (#137, #147): the logo, the sections, and on the
 * right the account action, Try the Register, and the page's main action,
 * **Get started** (sign-up, pos-web#177).
 *
 * - From xl: the sections inline, then the mode switch, Customize, Sign in,
 *   Try the Register and Get started.
 * - Below xl: a menu button opens the sections, Customize, the mode switch
 *   (and Sign in on phones) in a sheet from the top. On a phone the bar
 *   holds only the logo, Get started and the menu.
 *
 * Sticky; once the page has scrolled, its background turns translucent and
 * blurs what passes under it.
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
      className={cn(
        "sticky top-0 z-40 border-b bg-background transition-[background-color,backdrop-filter] duration-200 motion-reduce:transition-none",
        "data-[scrolled=true]:bg-background/80 data-[scrolled=true]:backdrop-blur-md",
      )}
    >
      <div className={cn("mx-auto flex h-[64px] items-center justify-between gap-3", COLUMN, GUTTER)}>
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
              className={LINK}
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
          <SessionCta variant="ghost" arrow={false} className="hidden sm:inline-flex" />
          <Button variant="outline" nativeButton={false} render={<a href="#register" />} className="hidden md:inline-flex">
            Try the Register
          </Button>
          <GetStartedCta arrow={false} />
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
      <Button variant="ghost" size="icon" aria-label="Menu" onClick={() => onOpenChange(true)} className="xl:hidden">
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
