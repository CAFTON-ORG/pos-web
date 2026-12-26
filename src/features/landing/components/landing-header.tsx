"use client";

import { useState, type MouseEvent } from "react";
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
import { COLUMN } from "./landing-frame";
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
 * The landing page's header, across the top of the hero's picture (the
 * redesign): the logo, the sections, and on the right the mode switch,
 * Customize, the account action and the page's main action, **Get started**
 * (sign-up, pos-web#177). It scrolls away with the hero; the thin progress
 * bar along the top of the screen (`ScrollProgress`) stays.
 *
 * - From lg: the sections inline, then the mode switch, Customize, Sign in
 *   and Get started.
 * - Below lg: a menu button opens the sections, the mode switch, Customize
 *   (and Sign in on phones) in a sheet from the top. On a phone the bar holds
 *   only the logo, Get started and the menu.
 */
export function LandingHeader() {
  return (
    <header className={cn("relative z-10", COLUMN)}>
      <div className="flex min-h-[72px] items-center justify-between gap-4 border-b border-foreground/8 sm:min-h-[84px]">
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
