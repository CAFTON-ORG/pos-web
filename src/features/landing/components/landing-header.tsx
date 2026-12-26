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
} from "@/components/ui/navigation-menu";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { CaftonLogo } from "@/components/shared/cafton-logo";
import { ModeSwitch } from "@/components/shared/mode-switch";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { setCustomizeOpen } from "../lib/customize-panel";
import { prefersStill } from "../lib/motion-preview";
import { NAV_MENUS, type NavFeature, type NavLink, type NavMenu } from "../lib/nav-menus";
import { SCREENSHOTS } from "../lib/screenshots";
import { SETUP_STEPS } from "../lib/setup-steps";
import { CustomizeButton } from "./customize-panel";
import { EYEBROW, ICON_TILE } from "./landing-frame";
import { GetStartedCta, SessionCta } from "./session-cta";

const EXPO = "ease-[cubic-bezier(.16,1,.3,1)]";

/**
 * The landing page's header (the redesign): the logo, the menus, and on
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
 * - From lg: the menus inline (Product, Solutions, Resources), each opening
 *   a wide panel under the bar, then the mode switch, Customize, Sign in and
 *   Get started.
 * - Below lg: a menu button opens the same groups as an accordion, with the
 *   mode switch, Customize (and Sign in on phones), in a sheet from the top.
 *   On a phone the bar holds only the logo, Get started and the menu.
 */
export function LandingHeader() {
  const ref = useRef<HTMLElement>(null);
  const bar = useRef<HTMLDivElement>(null);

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
        ref={bar}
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
        <HeaderMenus anchor={bar} container={ref} />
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
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}


/** The width of a menu's panel: the gathered bar's, so the panel lines up under it. */
const PANEL_WIDTH = "w-[min(980px,calc(100vw-48px))]";

/** A small heading in capitals over a menu's column or panel ("PRODUCTS"), as the page's eyebrows. */
const COLUMN_TITLE = cn(EYEBROW, "px-3 pb-2");

/**
 * From lg, the header's menus (Base UI's Navigation Menu): hover or press
 * opens a trigger's panel under the bar; arrow keys move between the
 * triggers, Tab goes into the open panel, and Escape or a press outside
 * closes it, returning focus to the trigger. A link closes the panel as it
 * goes. The panel is portalled into the header, so it takes the landing
 * page's own colors.
 */
function HeaderMenus({
  anchor,
  container,
}: {
  anchor: RefObject<HTMLDivElement | null>;
  container: RefObject<HTMLElement | null>;
}) {
  const [value, setValue] = useState<string | null>(null);
  const close = () => setValue(null);

  return (
    <NavigationMenu value={value} onValueChange={setValue} aria-label="Main" className="hidden lg:flex">
      <NavigationMenuList className="gap-1.5">
        {NAV_MENUS.map((menu) => (
          <NavigationMenuItem key={menu.label} value={menu.label}>
            <NavigationMenuTrigger className="rounded-full font-normal text-muted-foreground hover:bg-foreground/5 data-popup-open:bg-foreground/5">
              {menu.label}
            </NavigationMenuTrigger>
            <NavigationMenuContent className={cn("p-0", PANEL_WIDTH)}>
              <MenuPanel menu={menu} onDone={close} />
            </NavigationMenuContent>
          </NavigationMenuItem>
        ))}
      </NavigationMenuList>
      <NavigationMenuPositioner
        anchor={anchor}
        container={container}
        align="center"
        sideOffset={10}
        collisionPadding={16}
        className="pointer-events-auto"
      />
    </NavigationMenu>
  );
}

/** A link's icon tile, title and line, as the desktop panels and the phone menu show it. */
function LinkBody({ link, compact }: { link: NavLink; compact?: boolean }) {
  const Icon = link.icon;
  return (
    <>
      <span aria-hidden className={cn(ICON_TILE, "text-landing-accent", compact && "size-9")}>
        <Icon className="size-5" strokeWidth={1.7} />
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
    <div className="grid grid-cols-[1fr_1fr_300px]">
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
            Tap the photos into a sale and charge, with a key for every step.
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
              <span aria-hidden className={cn(ICON_TILE, "size-7 rounded-lg text-xs text-landing-accent")}>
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
 * Below lg, the header's menu: a sheet from the top, with the same groups as
 * the desktop menus as an accordion. It traps focus while it's open and
 * Escape closes it. A section link closes
 * the menu first and then scrolls, so the page's scroll lock can't undo the
 * jump.
 */
function MobileMenu() {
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
      <SheetContent side="top" className="max-h-svh overflow-y-auto">
        <SheetHeader className="pb-2">
          <SheetTitle>Menu</SheetTitle>
          <SheetDescription className="sr-only">The page&apos;s sections, appearance and your account.</SheetDescription>
        </SheetHeader>
        <nav aria-label="Main" className="px-4">
          <Accordion>
            {NAV_MENUS.map((menu) => (
              <AccordionItem key={menu.label} value={menu.label}>
                <AccordionTrigger className="text-base">{menu.label}</AccordionTrigger>
                <AccordionContent className="px-2">
                  {/* Side by side on a tablet, one after the other on a phone. */}
                  <div className="grid gap-x-4 gap-y-3 pb-3 sm:grid-cols-2">
                    {menu.columns.map((column) => (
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
            ))}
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
