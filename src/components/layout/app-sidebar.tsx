"use client";

import Link from "next/link";
import { PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { CaftonLogo } from "@/components/shared/cafton-logo";
import { ThemeToggleItem } from "@/components/shared/theme-toggle";
import { ROUTES } from "@/constants/routes";
import { useAppearance } from "@/lib/appearance-store";
import { confirmLeave } from "@/lib/leave-guard";
import { NavLinks } from "./nav-links";
import { SidebarUserMenu } from "./sidebar-user-menu";
import { useTooltipSide } from "./use-tooltip-side";

/**
 * The app's sidebar: shadcn's Sidebar on the side this device picked
 * (Settings → This device). On desktop it collapses to an icon rail, with
 * names in tooltips: the collapse button sits beside the brand, and on the
 * rail the brand logo doubles as the expand button (it swaps to the expand
 * icon on hover / keyboard focus). Below md it's a drawer opened from the
 * menu button, always expanded.
 */
export function AppSidebar() {
  const { sidebarSide } = useAppearance();
  const { state, isMobile, setOpenMobile, toggleSidebar } = useSidebar();
  const tooltipSide = useTooltipSide();
  const collapsed = state === "collapsed" && !isMobile;
  const right = sidebarSide === "right";
  const CollapseIcon = right ? PanelRightClose : PanelLeftClose;
  const ExpandIcon = right ? PanelRightOpen : PanelLeftOpen;

  return (
    <Sidebar side={sidebarSide} collapsible="icon">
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
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <nav aria-label="Main">
            <NavLinks />
          </nav>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <ThemeToggleItem />
          <SidebarUserMenu />
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
