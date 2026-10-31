"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, PanelLeftClose, PanelLeftOpen, Store } from "lucide-react";
import { NavLinks } from "./nav-links";
import { SidebarUserMenu } from "./sidebar-user-menu";
import { SidebarNav } from "./sidebar-nav";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ThemeToggleItem } from "@/components/shared/theme-toggle";
import { ROUTES } from "@/constants/routes";
import { confirmLeave } from "@/lib/leave-guard";
import { cn } from "@/lib/utils";

/** The desktop sidebar plus the mobile nav drawer. On desktop it collapses to
 * an icon-only rail — labels and the user name hide, but every icon (nav,
 * theme, avatar) stays visible and clickable. Below md a floating button opens
 * the same nav in a drawer, so there's no top header. */
export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetTrigger
          render={
            <Button
              variant="outline"
              size="icon"
              aria-label="Open navigation"
              className="fixed left-3 top-3 z-30 md:hidden"
            >
              <Menu className="size-5" />
            </Button>
          }
        />
        <SheetContent side="left" className="w-64 p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarNav onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <aside
        className={cn(
          // Sticky + full viewport height so it stays put while the page scrolls.
          "sticky top-0 hidden h-svh shrink-0 flex-col self-start border-r bg-background transition-[width] duration-200 md:flex",
          collapsed ? "w-[76px]" : "w-64",
        )}
      >
        <div className="flex flex-col gap-6 p-4">
          {collapsed ? (
            // Collapsed: the brand icon doubles as the expand button — it
            // swaps to the expand icon on hover / keyboard focus.
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="group mx-auto flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent/50 hover:text-foreground focus-visible:bg-accent/50"
            >
              <Store className="size-6 text-foreground group-hover:hidden group-focus-visible:hidden" />
              <PanelLeftOpen className="hidden size-5 group-hover:block group-focus-visible:block" />
            </button>
          ) : (
            <div className="flex h-9 items-center justify-between gap-2 pl-2">
              <Link href={ROUTES.dashboard} onNavigate={confirmLeave} className="flex min-w-0 items-center gap-2">
                <Store className="size-6 shrink-0" />
                <span className="truncate text-lg font-semibold">Cafton POS</span>
              </Link>
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
                className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent/50 hover:text-foreground"
              >
                <PanelLeftClose className="size-4" />
              </button>
            </div>
          )}

          <NavLinks collapsed={collapsed} />
        </div>

        <div className="mt-auto flex flex-col gap-1 p-4">
          <ThemeToggleItem collapsed={collapsed} />
          <SidebarUserMenu collapsed={collapsed} />
        </div>
      </aside>
    </>
  );
}
