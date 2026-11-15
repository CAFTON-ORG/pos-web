"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { CaftonLogo } from "@/components/shared/cafton-logo";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { CustomizeButton } from "./customize-panel";
import { COLUMN, GUTTER } from "./landing-frame";
import { ModeSwitch } from "./mode-switch";
import { SessionCta } from "./session-cta";

/** The page's sections, in order. */
const SECTIONS = [
  { href: "#register", label: "Register" },
  { href: "#features", label: "Features" },
  { href: "#accessibility", label: "Accessibility" },
  { href: "#who", label: "Who it's for" },
];

/**
 * The landing page's header (#137): logo on the left, the sections in the
 * middle (a menu below lg), and the mode switch, Customize and the main
 * button on the right. Sticky; once the page has
 * scrolled, its background turns translucent and blurs what passes under it.
 * The scroll state is written straight to the DOM, so scrolling never
 * re-renders React.
 */
export function LandingHeader() {
  const ref = useRef<HTMLElement>(null);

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
      className={cn(
        "sticky top-0 z-40 border-b bg-background transition-[background-color,backdrop-filter] duration-200 motion-reduce:transition-none",
        "data-[scrolled=true]:bg-background/80 data-[scrolled=true]:backdrop-blur-md",
      )}
    >
      <div className={cn("mx-auto flex h-[64px] items-center justify-between gap-3", COLUMN, GUTTER)}>
        <Link href={ROUTES.home} className="rounded-xl" aria-label="Cafton POS home">
          {/* The wordmark gives way on the narrowest phones, so "Open dashboard" still fits. */}
          <CaftonLogo size={32} withWordmark preload wordmarkClassName="max-[419px]:sr-only" />
        </Link>
        <nav aria-label="Sections" className="hidden items-center gap-1 lg:flex">
          {SECTIONS.map((section) => (
            <Button
              key={section.href}
              variant="ghost"
              size="sm"
              nativeButton={false}
              render={<a href={section.href} />}
              className="text-muted-foreground hover:text-foreground"
            >
              {section.label}
            </Button>
          ))}
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button variant="ghost" size="icon" aria-label="Sections" className="lg:hidden" />}
            >
              <Menu />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-48">
              {SECTIONS.map((section) => (
                <DropdownMenuItem key={section.href} render={<a href={section.href} />}>
                  {section.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <ModeSwitch />
          <CustomizeButton variant="ghost" className="hidden sm:inline-flex" />
          <SessionCta />
        </div>
      </div>
    </header>
  );
}
