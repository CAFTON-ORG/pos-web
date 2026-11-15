"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { CaftonLogo } from "@/components/shared/cafton-logo";
import { ThemeToggleItem } from "@/components/shared/theme-toggle";
import { ROUTES } from "@/constants/routes";
import { useAppearanceValue } from "@/lib/appearance-store";
import { confirmLeave } from "@/lib/leave-guard";
import { LocationSwitcher } from "./location-switcher";
import { NavSections } from "./nav-links";
import { NavSearch } from "./nav-search";
import { useTooltipSide } from "./use-tooltip-side";

/**
 * The app's sidebar: shadcn's Sidebar on the side this device picked
 * (Settings → This device). On desktop it collapses to an icon rail, with
 * names in tooltips: the collapse button sits beside the brand, and on the
 * rail the brand logo doubles as the expand button (it swaps to the expand
 * icon on hover / keyboard focus). Below md it's a drawer opened from the
 * top bar's menu button, always expanded.
 *
 * It sits beside the main content, never inside it (see the dashboard
 * layout): it stays put while pages scroll, and its own list scrolls when it
 * outgrows the screen. Top to bottom: brand, location switcher (several
 * locations only), page search, the pages, then the theme switch. Account
 * controls live in the header (AppTopBar), not here.
 */
export function AppSidebar() {
  const sidebarSide = useAppearanceValue("sidebarSide");
  const { state, isMobile, setOpenMobile, toggleSidebar } = useSidebar();
  const tooltipSide = useTooltipSide();
  const collapsed = state === "collapsed" && !isMobile;
  const right = sidebarSide === "right";
  const CollapseIcon = right ? PanelRightClose : PanelLeftClose;
  const ExpandIcon = right ? PanelRightOpen : PanelLeftOpen;

  // The page search; cleared once a page is opened.
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [searchedOn, setSearchedOn] = useState(pathname);
  if (pathname !== searchedOn) {
    setSearchedOn(pathname);
    setQuery("");
  }

  return (
    <Sidebar side={sidebarSide} variant="inset" collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem className="flex items-center gap-1">
            {collapsed ? (
              <SidebarMenuButton
                size="lg"
                tooltip={{ children: "Expand sidebar", side: tooltipSide }}
                aria-label="Expand sidebar"
                className="justify-center"
                onClick={toggleSidebar}
              >
                <CaftonLogo size={32} preload className="group-hover/menu-button:hidden group-focus-visible/menu-button:hidden" />
                <ExpandIcon className="hidden group-hover/menu-button:block group-focus-visible/menu-button:block" />
              </SidebarMenuButton>
            ) : (
              <>
                <SidebarMenuButton
                  size="lg"
                  className="min-w-0 flex-1"
                  render={
                    <Link
                      href={ROUTES.dashboard}
                      onClick={() => isMobile && setOpenMobile(false)}
                      onNavigate={confirmLeave}
                    />
                  }
                >
                  <CaftonLogo size={32} preload />
                  <span className="text-lg font-semibold">Cafton POS</span>
                </SidebarMenuButton>
                {/* The drawer closes itself; only the desktop sidebar collapses. */}
                {!isMobile && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Collapse sidebar"
                    title="Collapse sidebar"
                    className="shrink-0 text-muted-foreground"
                    onClick={toggleSidebar}
                  >
                    <CollapseIcon />
                  </Button>
                )}
              </>
            )}
          </SidebarMenuItem>
          <LocationSwitcher />
        </SidebarMenu>
        <NavSearch query={query} onQuery={setQuery} />
      </SidebarHeader>

      {/* Header and footer stay put; only the pages scroll when they outgrow the screen. */}
      <SidebarContent>
        <nav aria-label="Main" className="flex flex-col">
          {/* The nav reads the URL's query (tabbed pages); it only ever renders on the client. */}
          <Suspense fallback={null}>
            <NavSections query={query} />
          </Suspense>
        </nav>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <ThemeToggleItem />
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
