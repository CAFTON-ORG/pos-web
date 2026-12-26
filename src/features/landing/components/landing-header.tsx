"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode, type RefObject } from "react";
import Image from "next/image";
import Link from "next/link";
import { Menu, Palette, Play } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuPositioner,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { CaftonLogo } from "@/components/shared/cafton-logo";
import { ModeSwitch } from "@/components/shared/mode-switch";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { setCustomizeOpen } from "../lib/customize-panel";
import { prefersStill } from "../lib/motion-preview";
import { HOW_IT_WORKS, NAV_MENUS, SECTION_IDS, type NavFeature, type NavLink, type NavMenu } from "../lib/nav-menus";
import { SCREENSHOTS } from "../lib/screenshots";
import { SETUP_STEPS } from "../lib/setup-steps";
import { CustomizeButton } from "./customize-panel";
import { COLUMN, GUTTER, HEADER_HEIGHT } from "./landing-frame";
import { GetStartedCta, SessionCta } from "./session-cta";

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
  for (const id of SECTION_IDS) {
    last = document.getElementById(id);
    if (last && last.getBoundingClientRect().top <= line) current = id;
  }
  if (last && last.getBoundingClientRect().bottom <= line) return "";
  return current;
}

/**
 * Marks the link of the section in view (`aria-current`), and the menu
 * trigger whose group holds it (`data-current`), written straight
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
      // A menu's trigger lights while one of its sections is read.
      el.querySelectorAll<HTMLElement>("[data-section-group]").forEach((trigger) => {
        trigger.dataset.current = String(!!active && trigger.dataset.sectionGroup!.split(" ").includes(active));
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
      if (!(SECTION_IDS as readonly string[]).includes(id)) return;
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
 * page's menus, and on the right the mode switch, Customize, the account
 * action and the page's main action, **Get started** (sign-up, pos-web#177).
 *
 * - From xl: the menus inline (Product, Solutions, How it works,
 *   Resources), each opening a wide panel under the pill, then the mode
 *   switch, Customize, Sign in and Get started.
 * - Below xl: a menu button opens the same groups as an accordion, with
 *   Customize, the mode switch (and Sign in on phones), in a sheet from the
 *   top. On a phone the pill holds only the logo, Get started and the menu.
 *
 * Sticky; once the page has scrolled, the pill turns more opaque and blurs
 * what passes under it. Only the pill takes the pointer, not the space
 * around it.
 */
export function LandingHeader() {
  const ref = useRef<HTMLElement>(null);
  const pill = useRef<HTMLDivElement>(null);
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
        ref={pill}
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
        <HeaderMenus anchor={pill} />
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
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}

/** The header's items in order: Product, Solutions, the plain How it works link, Resources. */
const ORDER: (NavMenu | typeof HOW_IT_WORKS)[] = [NAV_MENUS[0], NAV_MENUS[1], HOW_IT_WORKS, NAV_MENUS[2]];

/** The width of a menu's panel: the pill's, so the panel lines up under it. */
const PANEL_WIDTH = "w-[min(1200px,calc(100vw-48px))]";

/** A small heading in capitals over a menu's column or panel ("PRODUCTS"). */
const COLUMN_TITLE = "px-3 pb-2 font-mono text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase";

/**
 * From xl, the header's menus (Base UI's Navigation Menu): hover or press
 * opens a trigger's panel under the pill; arrow keys move between the
 * triggers, Tab goes into the open panel, and Escape or a press outside
 * closes it, returning focus to the trigger. A link closes the panel as it
 * goes.
 */
function HeaderMenus({ anchor }: { anchor: RefObject<HTMLDivElement | null> }) {
  const [value, setValue] = useState<string | null>(null);
  const close = () => setValue(null);

  return (
    <NavigationMenu value={value} onValueChange={setValue} aria-label="Main" className="hidden xl:flex">
      <NavigationMenuList>
        {ORDER.map((item) =>
          "section" in item ? (
            <NavigationMenuItem key={item.label}>
              <NavigationMenuLink
                closeOnClick
                render={<a href={`#${item.section}`} data-section-link={item.section} />}
                className={cn(navigationMenuTriggerStyle(), "rounded-full", LINK)}
              >
                {item.label}
              </NavigationMenuLink>
            </NavigationMenuItem>
          ) : (
            <NavigationMenuItem key={item.label} value={item.label}>
              <NavigationMenuTrigger
                data-section-group={item.sections.join(" ")}
                className="rounded-full text-muted-foreground data-[current=true]:bg-muted data-[current=true]:text-foreground"
              >
                {item.label}
              </NavigationMenuTrigger>
              <NavigationMenuContent className={cn("p-0", PANEL_WIDTH)}>
                <MenuPanel menu={item} onDone={close} />
              </NavigationMenuContent>
            </NavigationMenuItem>
          ),
        )}
      </NavigationMenuList>
      <NavigationMenuPositioner anchor={anchor} align="center" sideOffset={10} collisionPadding={16} />
    </NavigationMenu>
  );
}

/** A link's icon tile, title and line, as the desktop panels and the phone menu show it. */
function LinkBody({ link, compact }: { link: NavLink; compact?: boolean }) {
  const Icon = link.icon;
  return (
    <>
      <span
        aria-hidden
        className={cn(
          "flex shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15",
          compact ? "size-9" : "size-10",
        )}
      >
        <Icon className="size-5" />
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="font-medium text-foreground">{link.title}</span>
        <span className="text-[13px] leading-snug text-pretty text-muted-foreground">{link.text}</span>
      </span>
    </>
  );
}

/** One open menu: two labelled columns of links, then its panel on a muted ground. */
function MenuPanel({ menu, onDone }: { menu: NavMenu; onDone: () => void }) {
  return (
    <div className="grid grid-cols-[1fr_1fr_minmax(0,360px)]">
      {menu.columns.map((column) => (
        <div key={column.title} className="min-w-0 px-4 pt-7 pb-6">
          <p className={COLUMN_TITLE}>{column.title}</p>
          <ul className="flex flex-col gap-0.5">
            {column.links.map((link) => (
              <li key={link.title}>
                <NavigationMenuLink
                  closeOnClick
                  render={link.href ? <Link href={link.href} /> : <a href={`#${link.section}`} />}
                  className="items-start gap-3.5 p-3"
                >
                  <LinkBody link={link} />
                </NavigationMenuLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <div className="flex min-w-0 flex-col bg-muted/60 p-7">
        <MenuFeature feature={menu.feature} onDone={onDone} />
      </div>
    </div>
  );
}

/** A panel's side card: the Register demo, the way to get started, or Customize. */
function MenuFeature({ feature, onDone }: { feature: NavFeature; onDone: () => void }) {
  if (feature === "register-demo") {
    return (
      <>
        <p className={cn(COLUMN_TITLE, "px-0 pb-4")}>See it in action</p>
        <NavigationMenuLink
          closeOnClick
          render={<a href="#register" />}
          className="group/demo -m-2 flex-col gap-0 hover:bg-transparent focus-visible:bg-transparent"
        >
          <span className="relative block overflow-hidden rounded-2xl border bg-background shadow-sm">
            <Image
              src={SCREENSHOTS.registerDesktop.src}
              width={SCREENSHOTS.registerDesktop.width}
              height={SCREENSHOTS.registerDesktop.height}
              alt=""
              sizes="320px"
              className="aspect-[16/10] w-full object-cover object-left-top transition-transform duration-300 group-hover/demo:scale-[1.03] motion-reduce:transition-none"
            />
            <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-background/90 px-2.5 py-1 text-xs font-semibold text-foreground shadow-sm backdrop-blur-sm">
              <Play aria-hidden className="size-3 fill-current text-primary" />
              Live demo
            </span>
          </span>
          <span className="mt-4 text-base font-semibold text-foreground">The Register in action</span>
          <span className="mt-1 text-[13px] leading-snug text-pretty text-muted-foreground">
            A real sale on loop: tap the photos and watch the total grow.
          </span>
        </NavigationMenuLink>
      </>
    );
  }

  if (feature === "get-started") {
    return (
      <>
        <p className={cn(COLUMN_TITLE, "px-0 pb-4")}>Get started</p>
        <p className="text-base font-semibold">Open your counter on Cafton POS.</p>
        <ol className="mt-4 flex flex-col gap-3 text-[13px] text-muted-foreground">
          {SETUP_STEPS.map((step, index) => (
            <li key={step} className="flex items-center gap-3">
              <span
                aria-hidden
                className="flex size-6 flex-none items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary"
              >
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
        <GetStartedCta arrow={false} onClick={onDone} className="mt-6 self-start rounded-full" />
      </>
    );
  }

  return (
    <>
      <p className={cn(COLUMN_TITLE, "px-0 pb-4")}>Make it yours</p>
      <p className="text-base font-semibold">See the page in your colors.</p>
      <p className="mt-1.5 text-[13px] leading-snug text-pretty text-muted-foreground">
        Customize changes the theme, fonts and text size, and the whole page follows as you pick, the same settings
        the app has.
      </p>
      <Button
        variant="outline"
        onClick={() => {
          onDone();
          setCustomizeOpen(true);
        }}
        className="mt-6 self-start rounded-full"
      >
        <Palette data-icon="inline-start" />
        Open Customize
      </Button>
    </>
  );
}

/**
 * Below xl, the header's menu: a sheet from the top, with the same groups as
 * the desktop menus as an accordion (the group being read starts open). It
 * traps focus while it's open and Escape closes it. A section link closes
 * the menu first and then scrolls, so the page's scroll lock can't undo the
 * jump.
 */
function MobileMenu() {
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

  const openGroup = NAV_MENUS.find((menu) => (menu.sections as string[]).includes(active))?.label;
  const ROW = "flex items-start gap-3 rounded-2xl p-2.5 text-sm transition-colors outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50";

  function row(link: NavLink): ReactNode {
    if (link.href) {
      return (
        <Link href={link.href} onClick={() => setOpen(false)} className={ROW}>
          <LinkBody link={link} compact />
        </Link>
      );
    }
    return (
      <a href={`#${link.section}`} onClick={(event) => go(event, link.section!)} className={ROW}>
        <LinkBody link={link} compact />
      </a>
    );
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
      <SheetContent side="top" className="max-h-svh overflow-y-auto">
        <SheetHeader className="pb-2">
          <SheetTitle>Menu</SheetTitle>
          <SheetDescription className="sr-only">The page&apos;s sections, appearance and your account.</SheetDescription>
        </SheetHeader>
        <nav aria-label="Main" className="px-4">
          <Accordion key={openGroup ?? "none"} defaultValue={openGroup ? [openGroup] : []}>
            {ORDER.map((item) =>
              "section" in item ? (
                <a
                  key={item.label}
                  href={`#${item.section}`}
                  aria-current={active === item.section || undefined}
                  onClick={(event) => go(event, item.section)}
                  className="flex p-4 text-base font-medium outline-none not-last:border-b hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[current=true]:bg-muted/50"
                >
                  {item.label}
                </a>
              ) : (
                <AccordionItem key={item.label} value={item.label}>
                  <AccordionTrigger className="text-base">{item.label}</AccordionTrigger>
                  <AccordionContent className="px-2">
                    {/* Side by side on a tablet, one after the other on a phone. */}
                    <div className="grid gap-x-4 gap-y-3 pb-3 sm:grid-cols-2">
                      {item.columns.map((column) => (
                        <div key={column.title}>
                          <p className={cn(COLUMN_TITLE, "px-2.5 pt-1")}>{column.title}</p>
                          <ul className="flex flex-col">
                            {column.links.map((link) => (
                              <li key={link.title}>{row(link)}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ),
            )}
          </Accordion>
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
